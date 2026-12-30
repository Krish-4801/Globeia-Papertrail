import { useEffect, useRef, useState } from "react";
import {
  stageNames,
  serviceNames,
  stages,
  type Stage,
  type OrderListItem,
  type HistoryEntry,
  type ActionType,
} from "../shared/types";
import { ApiError, api, post } from "./api";
import { PlanningForm } from "./Planning";
import { effectiveDeadline } from "../shared/types";

const nextAction: Record<Stage, string> = {
  RECEIVED: "Check the documents.",
  DOCS_CHECKED: "Submit the checked documents.",
  SUBMITTED: "Wait for an update.",
  ISSUED: "Arrange delivery.",
  DELIVERED: "No further action.",
  ON_HOLD: "Resolve the hold and resume the order.",
};

export function Details({
  order,
  close,
  refresh,
}: {
  order: OrderListItem;
  close: () => void;
  refresh: () => Promise<OrderListItem[]>;
}) {
  const [history, setHistory] = useState<HistoryEntry[] | null>(null);
  const [historyError, setHistoryError] = useState(false);
  const [actor, setActor] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const seq = useRef(0);
  // Ignore history responses for a previously selected order or version.
  useEffect(() => {
    const current = ++seq.current;
    setHistory(null);
    setHistoryError(false);
    api<HistoryEntry[]>(
      `/api/orders/${encodeURIComponent(order.reference)}/history`,
    )
      .then((value) => {
        if (seq.current === current) setHistory(value);
      })
      .catch(() => {
        if (seq.current === current) setHistoryError(true);
      });
    return () => {
      seq.current++;
    };
  }, [order.reference, order.version]);
  const held = order.stage === "ON_HOLD";
  const delivered = order.stage === "DELIVERED";
  const next =
    !held && !delivered
      ? stages[stages.indexOf(order.stage as (typeof stages)[number]) + 1]
      : null;
  async function act(type: ActionType) {
    if (!actor.trim()) {
      setError(true);
      setMessage("Enter your name.");
      return;
    }
    if (type === "hold" && !reason.trim()) {
      setError(true);
      setMessage("Enter a hold reason.");
      return;
    }
    if (
      type === "advance" &&
      next &&
      !window.confirm(`Move ${order.reference} to ${stageNames[next]}?`)
    )
      return;
    setBusy(true);
    setMessage("");
    try {
      await api(
        `/api/orders/${encodeURIComponent(order.reference)}/action`,
        post({ type, actor, reason, version: order.version }),
      );
      try {
        await refresh();
        setError(false);
        setMessage("Order updated.");
        setReason("");
      } catch {
        setError(true);
        setMessage(
          "Order saved, but refresh failed. Use Refresh to load the latest state.",
        );
      }
    } catch (err) {
      setError(true);
      if (err instanceof ApiError && err.status === 409) {
        try {
          await refresh();
          setMessage(err.message);
        } catch {
          setMessage(
            "The order changed, but refresh failed. Use Refresh to try again.",
          );
        }
      } else
        setMessage(
          err instanceof Error ? err.message : "Could not update order.",
        );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel" aria-label="Order details">
      <div className="detail-top">
        <div>
          <h2>
            {order.reference} · {order.customerName}
          </h2>
          <p className="muted">{serviceNames[order.service]}</p>
        </div>
        <button className="secondary" onClick={close}>
          Close
        </button>
      </div>
      <div className="facts">
        <div>
          <span>Received</span>
          {order.receivedOn}
        </div>
        <div>
          <span>Needed by</span>
          {order.neededBy || "Unknown"}
        </div>
        <div>
          <span>Current stage</span>
          {stageNames[order.stage]}
          {held &&
            order.heldFrom &&
            ` · Previously ${stageNames[order.heldFrom]}`}
        </div>
        <div>
          <span>Status since</span>
          {order.stageSince}
        </div>
      </div>
      <p>
        <strong>Service target:</strong>{" "}
        {order.planning?.serviceTargetDate || "Unknown"} ·{" "}
        <strong>Priority deadline:</strong>{" "}
        {effectiveDeadline(order) || "Unknown"}
      </p>
      {!delivered && (
        <PlanningForm key={order.reference} order={order} refresh={refresh} />
      )}
      {held && (
        <p>
          <strong>Hold reason:</strong>{" "}
          {order.holdReason || "Missing — needs review"}
        </p>
      )}
      <p>
        <strong>Next action:</strong> {nextAction[order.stage]}
      </p>
      {!delivered && (
        <div className="action-box">
          <div className="controls">
            <label>
              Your name
              <input
                value={actor}
                maxLength={100}
                onChange={(e) => setActor(e.target.value)}
                autoComplete="name"
              />
            </label>
            {!held && (
              <label>
                Hold reason
                <input
                  value={reason}
                  maxLength={500}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Why is this on hold?"
                />
              </label>
            )}
          </div>
          <div className="actions">
            {held ? (
              <button disabled={busy} onClick={() => void act("resume")}>
                Resume at {order.heldFrom && stageNames[order.heldFrom]}
              </button>
            ) : (
              <>
                <button disabled={busy} onClick={() => void act("advance")}>
                  Move to {next && stageNames[next]}
                </button>
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() => void act("hold")}
                >
                  Put on hold
                </button>
              </>
            )}
          </div>
        </div>
      )}
      <p role="status" className={error ? "error" : "success"}>
        {message}
      </p>
      <h3>History</h3>
      <p>
        <small>
          The initial stage was imported; earlier history is unknown. Updates
          use the actual date and time.
        </small>
      </p>
      {historyError ? (
        <p>Could not load history. Refresh to try again.</p>
      ) : history === null ? (
        <p>Loading history…</p>
      ) : history.length ? (
        <ul>
          {history.map((h, i) => (
            <li key={i}>
              <time dateTime={h.at}>{new Date(h.at).toLocaleString()}</time> —{" "}
              {h.actor}: {h.detail}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">No changes recorded in this app.</p>
      )}
    </section>
  );
}
