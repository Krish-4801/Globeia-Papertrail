import { useState } from "react";
import {
  emptyPlanning,
  type Actionability,
  type OrderListItem,
} from "../shared/types";
import { api, post, ApiError } from "./api";
export function PlanningForm({
  order,
  refresh,
}: {
  order: OrderListItem;
  refresh: () => Promise<OrderListItem[]>;
}) {
  const [values, setValues] = useState({ ...emptyPlanning, ...order.planning });
  const [actor, setActor] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await api(
        `/api/orders/${encodeURIComponent(order.reference)}/planning`,
        post({ actor, version: order.version, planning: values }),
      );
      try {
        await refresh();
        setMessage("Planning details saved.");
      } catch {
        setMessage("Saved, but refresh failed. Use Refresh.");
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        try {
          await refresh();
          setMessage(
            "This order changed. Latest details loaded; review your entries before saving again.",
          );
        } catch {
          setMessage("The order changed, but refresh failed.");
        }
      } else
        setMessage(error instanceof Error ? error.message : "Unable to save.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="action-box">
      <summary>Priority planning</summary>
      <p className="muted">
        Unknown means not yet confirmed. Update these details when you have
        reliable information.
      </p>
      <form onSubmit={save} className="planning-form">
        <label>
          Your name
          <input
            required
            maxLength={100}
            value={actor}
            onChange={(e) => setActor(e.target.value)}
          />
        </label>
        <label>
          Service target date
          <input
            type="date"
            value={values.serviceTargetDate ?? ""}
            onChange={(e) =>
              setValues({
                ...values,
                serviceTargetDate: e.target.value || null,
              })
            }
          />
        </label>
        <label>
          Can someone act today?
          <select
            value={values.actionability}
            onChange={(e) =>
              setValues({
                ...values,
                actionability: e.target.value as Actionability,
              })
            }
          >
            <option value="unknown">Not confirmed</option>
            <option value="actionable">Yes — action possible</option>
            <option value="waiting">No — waiting</option>
          </select>
        </label>
        <label>
          Estimated minutes
          <input
            type="number"
            min="1"
            max="10000"
            step="1"
            value={values.estimatedMinutes ?? ""}
            onChange={(e) =>
              setValues({
                ...values,
                estimatedMinutes:
                  e.target.value === "" ? null : Number(e.target.value),
              })
            }
          />
        </label>
        <label>
          Owner
          <input
            maxLength={100}
            value={values.owner}
            onChange={(e) => setValues({ ...values, owner: e.target.value })}
            placeholder="Unassigned"
          />
        </label>
        <label>
          Required skill
          <input
            maxLength={100}
            value={values.skill}
            onChange={(e) => setValues({ ...values, skill: e.target.value })}
            placeholder="Not specified"
          />
        </label>
        <label>
          Priority override reason
          <input
            maxLength={500}
            value={values.overrideReason}
            onChange={(e) =>
              setValues({ ...values, overrideReason: e.target.value })
            }
            placeholder="Escalation or special commitment"
          />
        </label>
        <label className="check-label">
          <input
            type="checkbox"
            checked={values.followUpCounts}
            onChange={(e) =>
              setValues({ ...values, followUpCounts: e.target.checked })
            }
          />{" "}
          Follow-up counts toward order limit
        </label>
        <button disabled={busy}>
          {busy ? "Saving…" : "Save planning details"}
        </button>
        <p role="status">{message}</p>
      </form>
    </details>
  );
}
