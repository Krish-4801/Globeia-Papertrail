export const stages = [
  "RECEIVED",
  "DOCS_CHECKED",
  "SUBMITTED",
  "ISSUED",
  "DELIVERED",
] as const;
export type NormalStage = (typeof stages)[number];
export type Stage = NormalStage | "ON_HOLD";
export type DeadlineStatus =
  "late" | "at risk" | "on track" | "delivered" | "needs review";
export type Service = "POLICE_CERT" | "APOSTILLE" | "FINGERPRINT";
export interface HistoryEntry {
  at: string;
  actor: string;
  detail: string;
}
export interface Order {
  reference: string;
  customerName: string;
  email: string;
  service: Service;
  receivedOn: string;
  stage: Stage;
  stageSince: string;
  neededBy: string | null;
  heldFrom: NormalStage | null;
  holdReason: string | null;
  version: number;
  history: HistoryEntry[];
}
export type OrderListItem = Omit<Order, "history"> & {
  deadlineStatus: DeadlineStatus;
};
export type ActionType = "advance" | "hold" | "resume";
export interface CustomerOrder {
  reference: string;
  service: Service;
  stage: Stage;
  stageSince: string;
}
export const stageNames: Record<Stage, string> = {
  RECEIVED: "Received",
  DOCS_CHECKED: "Documents checked",
  SUBMITTED: "Submitted",
  ISSUED: "Issued",
  DELIVERED: "Delivered",
  ON_HOLD: "On hold",
};
export const serviceNames: Record<Service, string> = {
  POLICE_CERT: "Police certificate",
  APOSTILLE: "Apostille",
  FINGERPRINT: "Fingerprint",
};
