import { effectiveDeadline, stages, type OrderListItem } from "../shared/types";

export type Ranking = "deadline" | "received" | "stage-wait" | "completion";

// Missing deadlines sort last; equal ranks use receipt date and reference.
export function rankOrders(
  orders: OrderListItem[],
  ranking: Ranking,
  includeHeld: boolean,
): OrderListItem[] {
  const deadline = (a: OrderListItem, b: OrderListItem) =>
    (effectiveDeadline(a) ?? "9999").localeCompare(
      effectiveDeadline(b) ?? "9999",
    );
  const received = (a: OrderListItem, b: OrderListItem) =>
    a.receivedOn.localeCompare(b.receivedOn);
  const stageIndex = (o: OrderListItem) =>
    stages.indexOf(
      o.stage === "ON_HOLD" ? (o.heldFrom ?? "RECEIVED") : o.stage,
    );
  return orders
    .filter(
      (o) => o.stage !== "DELIVERED" && (includeHeld || o.stage !== "ON_HOLD"),
    )
    .sort((a, b) => {
      let comparison: number;
      switch (ranking) {
        case "deadline":
          comparison = deadline(a, b);
          break;
        case "received":
          comparison = received(a, b);
          break;
        case "stage-wait":
          comparison = a.stageSince.localeCompare(b.stageSince);
          break;
        case "completion":
          comparison = stageIndex(b) - stageIndex(a);
          break;
      }
      return (
        Number(Boolean(b.planning?.overrideReason)) -
          Number(Boolean(a.planning?.overrideReason)) ||
        comparison ||
        received(a, b) ||
        a.reference.localeCompare(b.reference)
      );
    });
}
