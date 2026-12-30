import { useState } from "react";
import {
  effectiveDeadline,
  emptyPlanning,
  stageNames,
  type OrderListItem,
} from "../shared/types";
import { rankOrders, type Ranking } from "./ranking";
import { selectWork } from "./selection";

export function Priority({
  orders,
  loading,
  error,
  open,
}: {
  orders: OrderListItem[];
  loading: boolean;
  error: string;
  open: (reference: string) => void;
}) {
  const [limit, setLimit] = useState("10");
  const [ranking, setRanking] = useState<Ranking>("deadline");
  const [includeHeld, setIncludeHeld] = useState(false);
  const [includeUnknown, setIncludeUnknown] = useState(false);
  const number = Number(limit);
  const valid =
    /^\d+$/.test(limit) &&
    Number.isSafeInteger(number) &&
    number >= 1 &&
    number <= 1000;
  const openOrders = orders.filter((o) => o.stage !== "DELIVERED");
  const held = openOrders.filter((o) => o.stage === "ON_HOLD");
  const missing = openOrders.filter((o) => !effectiveDeadline(o));
  const unconfirmed = openOrders.filter(
    (o) => (o.planning?.actionability ?? "unknown") === "unknown",
  );
  const ranked = rankOrders(orders, ranking, includeHeld).filter((o) => {
    const actionability = o.planning?.actionability ?? "unknown";
    return (
      actionability !== "waiting" &&
      (includeUnknown || actionability === "actionable")
    );
  });
  ranked.sort(
    (a, b) =>
      Number(b.planning?.actionability === "actionable") -
      Number(a.planning?.actionability === "actionable"),
  );
  const { shown, counted } = selectWork(valid ? ranked : [], number, null);
  const review = (title: string, list: OrderListItem[]) => (
    <details>
      <summary>
        {title} ({list.length})
      </summary>
      {list.length ? (
        <ul>
          {list.map((o) => (
            <li key={o.reference}>
              <button
                type="button"
                className="secondary"
                onClick={() => open(o.reference)}
              >
                {o.reference}
              </button>{" "}
              {o.customerName} · {stageNames[o.stage]} · {o.deadlineStatus}
            </li>
          ))}
        </ul>
      ) : (
        <p>None.</p>
      )}
    </details>
  );
  return (
    <section className="panel priority-panel" aria-labelledby="priority-title">
      <h2 id="priority-title">Priority work list</h2>
      <p>
        Confirmed actionable orders appear first. Overrides can change their
        order; open an order to see its planning details.
      </p>
      <div className="priority-controls">
        <label>
          Number of orders
          <input
            type="number"
            min="1"
            max="1000"
            step="1"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
          />
        </label>
        <label>
          Rank by
          <select
            value={ranking}
            onChange={(e) => setRanking(e.target.value as Ranking)}
          >
            <option value="deadline">Earliest priority deadline</option>
            <option value="received">Oldest received</option>
            <option value="stage-wait">Longest in current status</option>
            <option value="completion">Closest to completion</option>
          </select>
        </label>
        <label className="check-label">
          <input
            type="checkbox"
            checked={includeHeld}
            onChange={(e) => setIncludeHeld(e.target.checked)}
          />{" "}
          Include actionable holds
        </label>
        <label className="check-label">
          <input
            type="checkbox"
            checked={includeUnknown}
            onChange={(e) => setIncludeUnknown(e.target.checked)}
          />{" "}
          Include unconfirmed work
        </label>
      </div>
      <p className="muted">
        The needed-by column shows the customer date. Deadline ranking and
        status use the earlier of that date and any service target; open an
        order for both dates. Waiting orders are excluded. Held follow-ups
        marked as not counting do not use an order slot.
      </p>
      {!valid ? (
        <p className="error" role="status">
          Enter 1–1000 orders.
        </p>
      ) : error ? (
        <p className="error">
          Could not load orders. Use Refresh to try again.
        </p>
      ) : loading ? (
        <p>Loading orders…</p>
      ) : (
        <>
          <p role="status">
            Showing {shown.length} orders ({counted} count toward the limit).{" "}
            {ranked.length} eligible before limits.
          </p>
          {shown.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Order</th>
                    <th>Stage / action</th>
                    <th>Needed by</th>
                    <th>Deadline status</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((o, i) => {
                    const p = { ...emptyPlanning, ...o.planning };
                    return (
                      <tr key={o.reference}>
                        <td>{i + 1}</td>
                        <td>
                          <strong>{o.reference}</strong>
                          <br />
                          {o.customerName}
                        </td>
                        <td>
                          {stageNames[o.stage]}
                          <br />
                          {p.actionability === "unknown"
                            ? "Action not confirmed"
                            : o.stage === "ON_HOLD"
                              ? "Follow up on hold"
                              : "Action confirmed"}
                        </td>
                        <td>{o.neededBy || "Unknown"}</td>
                        <td>
                          <span
                            className={`badge ${o.deadlineStatus.replaceAll(" ", "-")}`}
                          >
                            {o.deadlineStatus}
                          </span>
                        </td>
                        <td>
                          <button
                            className="secondary"
                            onClick={() => open(o.reference)}
                            aria-label={`Open ${o.reference} from priority list`}
                          >
                            Open
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p>
              No eligible orders for these settings. Open an order below to
              confirm whether it is actionable.
            </p>
          )}
          {review("On hold", held)}
          {review("Missing both deadlines", missing)}
          {review("Actionability not confirmed", unconfirmed)}
        </>
      )}
    </section>
  );
}
