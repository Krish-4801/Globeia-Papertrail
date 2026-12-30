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

test("service targets, overrides and time estimates influence the plan", async () => {
  const { selectWork } = await import("../client/selection");
  const { emptyPlanning } = await import("../shared/types");
  const first = {
    ...orders[0],
    planning: {
      ...emptyPlanning,
      serviceTargetDate: "2027-01-10",
      estimatedMinutes: 90,
    },
  };
  const second = {
    ...orders[1],
    planning: {
      ...emptyPlanning,
      estimatedMinutes: 30,
      overrideReason: "Escalated",
    },
  };
  const held = {
    ...orders[2],
    planning: { ...emptyPlanning, estimatedMinutes: 10, followUpCounts: false },
  };
  const ranked = rankOrders([first, second, held], "deadline", true);
  assert.equal(ranked[0].reference, "PT-2");
  const plan = selectWork(ranked, 1, 40);
  assert.deepEqual(
    plan.shown.map((o) => o.reference),
    ["PT-2", "PT-3"],
  );
  assert.equal(plan.counted, 1);
  assert.equal(plan.used, 40);
  const noEstimate = selectWork([orders[0]], 2, 60);
  assert.equal(noEstimate.missingEstimates.length, 1);
});
