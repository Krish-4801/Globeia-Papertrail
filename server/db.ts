import { existsSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import type { HistoryEntry, Order } from "../shared/types";

const databasePath =
  process.env.PAPERTRAIL_DB ||
  fileURLToPath(new URL("../papertrail.sqlite", import.meta.url));
const existed = existsSync(databasePath);
export const db = new DatabaseSync(databasePath);

type OrderRow = { reference: string; data: string; version: number };
function orderFromRow(row: OrderRow): Order {
  const history = db
    .prepare(
      "SELECT at, actor, detail FROM history WHERE reference = ? ORDER BY id ASC",
    )
    .all(row.reference) as unknown as HistoryEntry[];
  return { ...JSON.parse(row.data), version: row.version, history };
}
export function initializeDatabase() {
  // Only seed a new database: an existing database may contain the user's updates.
  if (existed) return;
  const rows = JSON.parse(
    readFileSync(new URL("../data/orders.json", import.meta.url), "utf8"),
  ) as Order[];
  if (new Set(rows.map((row) => row.reference)).size !== rows.length)
    throw new Error("Duplicate references in sample data");
  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(
      "CREATE TABLE orders (reference TEXT PRIMARY KEY, data TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 0); CREATE TABLE history (id INTEGER PRIMARY KEY, reference TEXT NOT NULL, at TEXT NOT NULL, actor TEXT NOT NULL, detail TEXT NOT NULL)",
    );
    const insert = db.prepare(
      "INSERT INTO orders(reference, data) VALUES (?, ?)",
    );
    for (const row of rows) insert.run(row.reference, JSON.stringify(row));
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
export function listOrders(): Order[] {
  return (
    db
      .prepare("SELECT reference, data, version FROM orders")
      .all() as unknown as OrderRow[]
  ).map(orderFromRow);
}
export function getOrder(reference: string): Order | undefined {
  const row = db
    .prepare("SELECT reference, data, version FROM orders WHERE reference = ?")
    .get(reference) as unknown as OrderRow | undefined;
  return row ? orderFromRow(row) : undefined;
}
export function saveOrder(
  order: Order,
  changes: Partial<
    Pick<Order, "stage" | "heldFrom" | "holdReason" | "stageSince" | "planning">
  >,
  history: HistoryEntry,
): boolean {
  // A conditional update and its history entry succeed or fail together.
  db.exec("BEGIN IMMEDIATE");
  try {
    const { version, history: _history, ...data } = order;
    const result = db
      .prepare(
        "UPDATE orders SET data = ?, version = version + 1 WHERE reference = ? AND version = ?",
      )
      .run(JSON.stringify({ ...data, ...changes }), order.reference, version);
    if (!result.changes) {
      db.exec("ROLLBACK");
      return false;
    }
    db.prepare(
      "INSERT INTO history (reference, at, actor, detail) VALUES (?, ?, ?, ?)",
    ).run(order.reference, history.at, history.actor, history.detail);
    db.exec("COMMIT");
    return true;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
