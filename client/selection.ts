import { emptyPlanning, type OrderListItem } from "../shared/types";
// Preserve rank order while skipping work that cannot fit the remaining time.
export function selectWork(
  ranked: OrderListItem[],
  limit: number,
  budget: number | null,
) {
  let used = 0,
    counted = 0;
  const shown: OrderListItem[] = [],
    missingEstimates: OrderListItem[] = [],
    overBudget: OrderListItem[] = [];
  for (const order of ranked) {
    const planning = { ...emptyPlanning, ...order.planning };
    const counts = order.stage !== "ON_HOLD" || planning.followUpCounts;
    if (counts && counted >= limit) continue;
    if (budget !== null && planning.estimatedMinutes === null) {
      missingEstimates.push(order);
      continue;
    }
    if (budget !== null && used + (planning.estimatedMinutes ?? 0) > budget) {
      overBudget.push(order);
      continue;
    }
    if (counts) counted++;
    used += planning.estimatedMinutes ?? 0;
    shown.push(order);
  }
  return { shown, counted, used, missingEstimates, overBudget };
}
