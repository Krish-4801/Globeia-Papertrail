import {
  effectiveDeadline,
  stages,
  stageNames,
  type ActionType,
  type DeadlineStatus,
  type Order,
} from "../shared/types";
// The assignment uses a fixed business date; history records the actual time.
export const TODAY = "2027-01-11";
function parseDate(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value))
    throw Error("Date must be YYYY-MM-DD");
  const d = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value)
    throw Error("Invalid date");
  return d;
}
export function addWorkingDays(date: string, days: number): string {
  if (!Number.isInteger(days) || days < 0)
    throw Error("Working days must be a non-negative integer");
  const d = parseDate(date);
  while (days > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) days--;
  }
  return d.toISOString().slice(0, 10);
}
// Missing service targets are unknown, rather than assumed to be on track.
export function deadlineStatus(
  o: Pick<Order, "stage" | "neededBy" | "planning">,
  today = TODAY,
): DeadlineStatus {
  parseDate(today);
  if (o.stage === "DELIVERED") return "delivered";
  const due = effectiveDeadline(o);
  if (!due) return "needs review";
  parseDate(due);
  if (due < today) return "late";
  return due <= addWorkingDays(today, 2) ? "at risk" : "on track";
}
export function transition(
  order: Order,
  type: ActionType,
  reason: unknown,
  now: Date,
): {
  changes: Pick<Order, "stage" | "heldFrom" | "holdReason" | "stageSince">;
  detail: string;
} {
  // A hold stores the underlying stage so resuming returns to the same step.
  const stage = order.stage === "ON_HOLD" ? order.heldFrom : order.stage;
  if (!stage || !stages.includes(stage)) throw Error("Invalid order stage");
  const stageSince = now.toISOString().slice(0, 10);
  if (type === "advance") {
    if (order.stage === "ON_HOLD")
      throw Error("Resume the order before advancing");
    const next = stages[stages.indexOf(stage) + 1];
    if (!next) throw Error("Delivered orders cannot advance");
    return {
      changes: { stage: next, heldFrom: null, holdReason: null, stageSince },
      detail: `Moved from ${stageNames[stage]} to ${stageNames[next]}`,
    };
  }
  if (type === "hold") {
    if (order.stage === "ON_HOLD" || stage === "DELIVERED")
      throw Error("Order cannot be placed on hold");
    if (typeof reason !== "string" || !reason.trim())
      throw Error("A hold reason is required");
    if (reason.length > 500)
      throw Error("Hold reason must be 500 characters or fewer");
    return {
      changes: {
        stage: "ON_HOLD",
        heldFrom: stage,
        holdReason: reason.trim(),
        stageSince,
      },
      detail: `Placed on hold at ${stageNames[stage]}: ${reason.trim()}`,
    };
  }
  if (type === "resume") {
    if (order.stage !== "ON_HOLD" || stage === "DELIVERED")
      throw Error("Order is not on hold");
    return {
      changes: { stage, heldFrom: null, holdReason: null, stageSince },
      detail: `Resumed at ${stageNames[stage]}`,
    };
  }
  throw Error("Invalid action");
}
