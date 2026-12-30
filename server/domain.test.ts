import test from "node:test";
import assert from "node:assert/strict";
import { addWorkingDays, deadlineStatus, transition } from "./domain";
import type { Order } from "../shared/types";
const order: Order = {
  reference: "PT-1",
  customerName: "Example",
  email: "a@example.com",
  service: "FINGERPRINT",
  receivedOn: "2027-01-08",
  stage: "RECEIVED",
  stageSince: "2027-01-08",
  neededBy: "2027-01-12",
  heldFrom: null,
  holdReason: null,
  version: 0,
  history: [],
};
const now = new Date("2027-01-11T12:00:00Z");
test("working days and deadline boundaries", () => {
  assert.equal(addWorkingDays("2027-01-08", 1), "2027-01-11");
  assert.equal(addWorkingDays("2026-12-31", 2), "2027-01-04");
  assert.throws(() => addWorkingDays("2027-02-30", 1));
  assert.equal(deadlineStatus(order), "at risk");
  assert.equal(deadlineStatus({ ...order, neededBy: "2027-01-10" }), "late");
  assert.equal(
    deadlineStatus({ ...order, neededBy: "2027-01-14" }),
    "on track",
  );
  assert.equal(deadlineStatus({ ...order, neededBy: null }), "needs review");
  assert.equal(
    deadlineStatus({ ...order, stage: "DELIVERED", neededBy: null }),
    "delivered",
  );
});
test("holds preserve stage, prevent advancement and resume correctly", () => {
  assert.throws(() => transition(order, "hold", " ", now));
  const held = {
    ...order,
    ...transition(order, "hold", " Missing document ", now).changes,
  };
  assert.equal(held.heldFrom, "RECEIVED");
  assert.equal(held.holdReason, "Missing document");
  assert.throws(() => transition(held, "advance", "", now));
  const resumed = { ...held, ...transition(held, "resume", "", now).changes };
  assert.equal(resumed.stage, "RECEIVED");
  assert.equal(resumed.holdReason, null);
  assert.equal(
    transition(resumed, "advance", "", now).changes.stage,
    "DOCS_CHECKED",
  );
  assert.throws(() =>
    transition({ ...order, stage: "DELIVERED" }, "advance", "", now),
  );
});
