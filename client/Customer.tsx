import { useState, type FormEvent } from "react";
import {
  stageNames,
  serviceNames,
  type Stage,
  type CustomerOrder,
} from "../shared/types";
import { api, post } from "./api";

const customerText: Record<Stage, string> = {
  RECEIVED: "We have received your order and will check your documents.",
  DOCS_CHECKED:
    "Your documents have been checked. The next step is submission.",
  SUBMITTED:
    "Your documents have been submitted. We are waiting for an update.",
  ISSUED: "Your documents have been issued. We will arrange delivery.",
  DELIVERED: "Your order has been marked as delivered.",
  ON_HOLD:
    "Your order is on hold. Please contact support for more information.",
};

export function Customer() {
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function lookup(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setOrder(null);
    setMessage("");
    try {
      setOrder(
        await api<CustomerOrder>("/api/lookup", post({ reference, email })),
      );
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Lookup failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel lookup">
      <h1>Find your order</h1>
      <p>Enter the reference and email used for your order.</p>
      <form onSubmit={lookup}>
        <label>
          Order reference
          <input
            required
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="PT-1001"
          />
        </label>
        <label>
          Email address
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </label>
        <button disabled={busy}>{busy ? "Looking up…" : "Find order"}</button>
      </form>
      <div role="status" aria-live="polite">
        {message && <p className="error">{message}</p>}
        {order && (
          <>
            <h2>{order.reference}</h2>
            <p>
              <strong>{stageNames[order.stage]}</strong> ·{" "}
              {serviceNames[order.service]}
            </p>
            <p>{customerText[order.stage]}</p>
            <p className="muted">Last status update: {order.stageSince}</p>
          </>
        )}
      </div>
    </section>
  );
}
