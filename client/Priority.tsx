import { useState } from "react";
import { stageNames, type OrderListItem } from "../shared/types";
import { rankOrders, type Ranking } from "./ranking";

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
  const number = Number(limit);
  const valid =
    /^\d+$/.test(limit) &&
    Number.isSafeInteger(number) &&
    number >= 1 &&
    number <= 1000;
  const ranked = rankOrders(orders, ranking, includeHeld);
  const shown = valid ? ranked.slice(0, number) : [];
  const held = orders.filter((o) => o.stage === "ON_HOLD");
  const urgentHeld = held.filter(
    (o) => o.deadlineStatus === "late" || o.deadlineStatus === "at risk",
  ).length;
  return (
    <section className="panel priority-panel" aria-labelledby="priority-title">
      <h2 id="priority-title">Priority work list</h2>
      <p>Choose how many open orders to show and how to rank them.</p>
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
            <option value="deadline">Earliest needed-by date</option>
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
          Include held orders
        </label>
      </div>
      <p className="muted">
        {held.length} orders on hold; {urgentHeld} late or at risk. Held orders{" "}
        {includeHeld ? "are included" : "are excluded"}. Orders without a
        needed-by date are ranked last when sorting by deadline.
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
            Showing {shown.length} of {ranked.length} eligible orders.
          </p>
          {shown.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Order</th>
                    <th>Stage</th>
                    <th>Needed by</th>
                    <th>Deadline status</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((o, i) => (
                    <tr key={o.reference}>
                      <td>{i + 1}</td>
                      <td>
                        <strong>{o.reference}</strong>
                        <br />
                        {o.customerName}
                      </td>
                      <td>{stageNames[o.stage]}</td>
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
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>No eligible orders for these settings.</p>
          )}
        </>
      )}
    </section>
  );
}
