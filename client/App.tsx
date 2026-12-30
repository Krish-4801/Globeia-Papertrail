import { useCallback, useEffect, useState } from "react";
import {
  effectiveDeadline,
  stageNames,
  serviceNames,
  type OrderListItem,
} from "../shared/types";
import { api } from "./api";
import { Details } from "./Details";
import { Customer } from "./Customer";
import { Priority } from "./Priority";

const priority: Record<string, number> = {
  late: 0,
  "at risk": 1,
  "needs review": 2,
  "on track": 3,
  delivered: 4,
};

export function App() {
  const [view, setView] = useState<"ops" | "customer" | "priority">("ops");
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [deadline, setDeadline] = useState("");
  const [stage, setStage] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api<OrderListItem[]>("/api/orders");
      setOrders(list);
      setLoadError("");
      return list;
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Could not load orders.",
      );
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load().catch(() => {});
  }, [load]);
  const rows = orders
    .filter(
      (o) =>
        `${o.reference} ${o.customerName}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()) &&
        (!deadline || o.deadlineStatus === deadline) &&
        (!stage || o.stage === stage),
    )
    .sort(
      (a, b) =>
        priority[a.deadlineStatus] - priority[b.deadlineStatus] ||
        (effectiveDeadline(a) || "9999").localeCompare(
          effectiveDeadline(b) || "9999",
        ) ||
        a.reference.localeCompare(b.reference),
    );
  const counts: [string, number][] = [
    ["Late", orders.filter((o) => o.deadlineStatus === "late").length],
    ["At risk", orders.filter((o) => o.deadlineStatus === "at risk").length],
    ["On hold", orders.filter((o) => o.stage === "ON_HOLD").length],
    [
      "Needs deadline review",
      orders.filter((o) => o.deadlineStatus === "needs review").length,
    ],
  ];
  return (
    <>
      <header>
        <div className="wrap">
          <span className="brand">PaperTrail</span>
          <span className="subbrand">Order tracking demo</span>
        </div>
      </header>
      <main className="wrap">
        <nav className="tabs" aria-label="Views">
          <button aria-pressed={view === "ops"} onClick={() => setView("ops")}>
            Operations
          </button>
          <button
            aria-pressed={view === "priority"}
            onClick={() => setView("priority")}
          >
            Priority
          </button>
          <button
            aria-pressed={view === "customer"}
            onClick={() => setView("customer")}
          >
            Customer lookup
          </button>
        </nav>
        {view === "ops" ? (
          <>
            <div className="heading">
              <div>
                <h1>Orders</h1>
                <p>Find orders, track deadlines and update their progress.</p>
              </div>
              <button
                className="secondary"
                disabled={loading}
                onClick={() => void load().catch(() => {})}
              >
                Refresh
              </button>
            </div>
            <div className="notice">
              Deadline comparison date: <strong>11 Jan 2027</strong>. The
              earlier of the customer needed-by date and service target is used
              where available; missing deadlines need review. Holds do not pause
              deadlines.
            </div>
            <div className="counts" aria-label="Order counts">
              {counts.map(([label, n]) => (
                <div className="count" key={label}>
                  {label}
                  <strong>{n}</strong>
                </div>
              ))}
            </div>
            <section className="panel">
              <div className="controls">
                <label>
                  Search
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Reference or customer name"
                  />
                </label>
                <label>
                  Deadline
                  <select
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                  >
                    <option value="">All deadlines</option>
                    {[
                      "late",
                      "at risk",
                      "needs review",
                      "on track",
                      "delivered",
                    ].map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Stage
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value)}
                  >
                    <option value="">All stages</option>
                    {Object.entries(stageNames).map(([key, name]) => (
                      <option key={key} value={key}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="secondary"
                  onClick={() => {
                    setQuery("");
                    setDeadline("");
                    setStage("");
                  }}
                >
                  Clear filters
                </button>
              </div>
              <p className="muted" role="status">
                {loadError ? (
                  <span className="error">{loadError}</span>
                ) : loading ? (
                  "Loading orders…"
                ) : (
                  `${rows.length} of ${orders.length} orders`
                )}
              </p>
              {!loadError && (
                <div className="table-wrap">
                  {rows.length ? (
                    <table>
                      <thead>
                        <tr>
                          <th>Reference</th>
                          <th>Customer</th>
                          <th>Service</th>
                          <th>Stage</th>
                          <th>Needed by</th>
                          <th>Deadline</th>
                          <th>Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((o) => (
                          <tr key={o.reference}>
                            <td>
                              <strong>{o.reference}</strong>
                            </td>
                            <td>{o.customerName}</td>
                            <td>{serviceNames[o.service]}</td>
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
                                aria-label={`Open ${o.reference}`}
                                onClick={() => setSelected(o.reference)}
                              >
                                Open
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    !loading && (
                      <p>
                        No orders match these filters. Clear filters to see all
                        orders.
                      </p>
                    )
                  )}
                </div>
              )}
            </section>
          </>
        ) : view === "priority" ? (
          <>
            <div className="heading">
              <div>
                <h1>Priority</h1>
                <p>Choose which orders to review next.</p>
              </div>
              <button
                className="secondary"
                disabled={loading}
                onClick={() => void load().catch(() => {})}
              >
                Refresh
              </button>
            </div>
            <div className="notice">
              Deadline comparison date: <strong>11 Jan 2027</strong>. The
              earlier of the customer needed-by date and service target is used
              where available.
            </div>
            <Priority
              orders={orders}
              loading={loading}
              error={loadError}
              open={(reference) => {
                setSelected(reference);
                requestAnimationFrame(() =>
                  document
                    .getElementById("order-detail")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" }),
                );
              }}
            />
          </>
        ) : (
          <Customer />
        )}
        {view !== "customer" &&
          selected &&
          orders.find((o) => o.reference === selected) && (
            <div id="order-detail">
              <Details
                key={selected}
                order={orders.find((o) => o.reference === selected)!}
                close={() => setSelected(null)}
                refresh={load}
              />
            </div>
          )}
      </main>
    </>
  );
}
