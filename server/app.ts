import express from "express";
import { fileURLToPath } from "node:url";
import { listOrders, getOrder, saveOrder } from "./db";
import { deadlineStatus, transition } from "./domain";
import type { ActionType, Order } from "../shared/types";

export const app = express();
app.use(express.json({ limit: "10kb" }));
app.get("/api/orders", async (_req, res) => {
  const orders = listOrders();
  res.json(
    orders.map(({ history, ...o }) => ({
      ...o,
      deadlineStatus: deadlineStatus(o),
    })),
  );
});
app.post("/api/lookup", async (req, res) => {
  const reference =
    typeof req.body?.reference === "string"
      ? req.body.reference.trim().toUpperCase()
      : "";
  const email =
    typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  const o = getOrder(reference);
  if (!o || o.email.trim().toLowerCase() !== email)
    return void res
      .status(404)
      .json({ error: "We couldn’t find an order matching those details." });
  res.json({
    reference: o.reference,
    service: o.service,
    stage: o.stage,
    stageSince: o.stageSince,
  });
});
app.get("/api/orders/:reference/history", async (req, res) => {
  const o = getOrder(req.params.reference);
  if (!o) return void res.status(404).json({ error: "Order not found." });
  res.json([...o.history].reverse());
});
app.post("/api/orders/:reference/action", async (req, res) => {
  const o = getOrder(req.params.reference);
  if (!o) return void res.status(404).json({ error: "Order not found." });
  const { version, actor, type, reason } = req.body ?? {};
  if (!Number.isInteger(version) || version !== o.version)
    return void res.status(409).json({
      error: "This order changed. The latest details have been loaded.",
    });
  if (typeof actor !== "string" || !actor.trim() || actor.trim().length > 100)
    return void res
      .status(400)
      .json({ error: "Enter your name (up to 100 characters)." });
  let result: ReturnType<typeof transition>;
  const now = new Date();
  try {
    result = transition(o as Order, type as ActionType, reason, now);
  } catch (error) {
    return void res.status(400).json({
      error: error instanceof Error ? error.message : "Invalid action",
    });
  }
  const updated = saveOrder(o, result.changes, {
    at: now.toISOString(),
    actor: actor.trim(),
    detail: result.detail,
  });
  if (!updated)
    return void res.status(409).json({
      error: "This order changed. The latest details have been loaded.",
    });
  res.json({ ok: true });
});
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found." });
});
app.use(express.static(fileURLToPath(new URL("../dist", import.meta.url))));
app.get("/", (_req, res) => {
  res.sendFile(
    fileURLToPath(new URL("../dist/index.html", import.meta.url)),
    (err) => {
      if (err && !res.headersSent)
        res.status(404).send("Run npm run build, or use npm run dev.");
    },
  );
});
app.use(
  (
    error: Error & { status?: number },
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    if (error.status === 400 || error.status === 413)
      return void res.status(error.status).json({ error: "Invalid request." });
    console.error("Request failed:", error);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  },
);
