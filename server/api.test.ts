import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";

test("SQLite API seeds once, persists updates and rejects stale actions", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "papertrail-test-"));
  process.env.PAPERTRAIL_DB = join(dir, "orders.sqlite");
  const { initializeDatabase, db } = await import("./db");
  initializeDatabase();
  const { app } = await import("./app");
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
    db.close();
    await rm(dir, { recursive: true, force: true });
  });
  const address = server.address();
  if (!address || typeof address === "string") throw Error("No server address");
  const base = `http://127.0.0.1:${address.port}`;
  const get = async (path: string) => {
    const response = await fetch(base + path);
    return { status: response.status, body: await response.json() };
  };
  const post = async (path: string, body: unknown) => {
    const response = await fetch(base + path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  };
  const list = await get("/api/orders");
  assert.equal(list.body.length, 12);
  const customer = await post("/api/lookup", {
    reference: " pt-1003 ",
    email: "mei.tanaka@example.com",
  });
  assert.equal(customer.status, 200);
  assert.deepEqual(Object.keys(customer.body).sort(), [
    "reference",
    "service",
    "stage",
    "stageSince",
  ]);
  const action = "/api/orders/PT-1001/action";
  assert.equal(
    (
      await post(action, {
        type: "hold",
        actor: "Sam",
        reason: "Waiting for documents",
        version: 0,
      })
    ).status,
    200,
  );
  assert.equal(
    (await post(action, { type: "advance", actor: "Sam", version: 0 })).status,
    409,
  );
  assert.equal(
    (await post(action, { type: "advance", actor: "Sam", version: 1 })).status,
    400,
  );
  assert.equal(
    (await post(action, { type: "resume", actor: "Sam", version: 1 })).status,
    200,
  );
  const history = await get("/api/orders/PT-1001/history");
  assert.equal(history.body.length, 2);
  const updated = (await get("/api/orders")).body.find(
    (o: { reference: string }) => o.reference === "PT-1001",
  );
  assert.equal(updated.stage, "SUBMITTED");
  assert.equal(updated.version, 2);
});
