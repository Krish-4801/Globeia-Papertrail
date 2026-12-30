import test from "node:test";
import assert from "node:assert/strict";
import { rankOrders } from "../client/ranking";
import type { OrderListItem } from "../shared/types";

const base: OrderListItem = {
  reference: "PT-1",
  customerName: "A",
  email: "a@example.com",
  service: "FINGERPRINT",
  receivedOn: "2027-01-05",
  stage: "RECEIVED",
  stageSince: "2027-01-05",
  neededBy: null,
  heldFrom: null,
  holdReason: null,
  version: 0,
  deadlineStatus: "needs review",
};
const orders: OrderListItem[] = [
  base,
  {
    ...base,
    reference: "PT-2",
    receivedOn: "2027-01-06",
    stage: "ISSUED",
    stageSince: "2027-01-10",
    neededBy: "2027-01-12",
    deadlineStatus: "at risk",
  },
  {
    ...base,
    reference: "PT-3",
    receivedOn: "2027-01-04",
    stage: "ON_HOLD",
    heldFrom: "DOCS_CHECKED",
    stageSince: "2027-01-04",
    neededBy: "2027-01-11",
    deadlineStatus: "at risk",
  },
  {
    ...base,
    reference: "PT-4",
    stage: "DELIVERED",
    neededBy: "2027-01-01",
    deadlineStatus: "delivered",
  },
];
const refs = (ranking: Parameters<typeof rankOrders>[1], includeHeld = false) =>
  rankOrders(orders, ranking, includeHeld).map((o) => o.reference);
test("rankings exclude delivered and optionally include held orders", () => {
  assert.deepEqual(refs("deadline"), ["PT-2", "PT-1"]);
  assert.deepEqual(refs("deadline", true), ["PT-3", "PT-2", "PT-1"]);
  assert.deepEqual(refs("received", true), ["PT-3", "PT-1", "PT-2"]);
  assert.deepEqual(refs("stage-wait", true), ["PT-3", "PT-1", "PT-2"]);
  assert.deepEqual(refs("completion", true), ["PT-2", "PT-3", "PT-1"]);
  assert.equal(orders[0].reference, "PT-1");
});
