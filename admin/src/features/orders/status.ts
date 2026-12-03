import type { OrderStatus } from "./types";

type Tone = "neutral" | "success" | "warning" | "danger" | "brand" | "gold";

export const STATUS_META: Record<OrderStatus, { label: string; tone: Tone }> = {
  PENDING: { label: "جديد — في الانتظار", tone: "warning" },
  NO_ANSWER: { label: "ما جاوبش", tone: "warning" },
  CALL_BACK: { label: "عاود الاتصال", tone: "gold" },
  POSTPONED: { label: "مؤجل", tone: "gold" },
  CONFIRMED: { label: "مؤكد", tone: "brand" },
  PREPARING: { label: "قيد التحضير", tone: "gold" },
  READY_TO_SHIP: { label: "جاهز للشحن", tone: "gold" },
  SHIPPED: { label: "تم الشحن", tone: "brand" },
  IN_TRANSIT: { label: "في الطريق", tone: "brand" },
  DELIVERED: { label: "تم التوصيل", tone: "success" },
  RETURNED: { label: "مُرتجع", tone: "danger" },
  CANCELLED: { label: "ملغى", tone: "danger" },
  REJECTED: { label: "مرفوض", tone: "danger" },
  WRONG_NUMBER: { label: "رقم غالط", tone: "danger" },
  DUPLICATE: { label: "طلب مكرر", tone: "neutral" },
};

export const STATUS_OPTIONS = (Object.keys(STATUS_META) as OrderStatus[]).map((value) => ({
  value,
  label: STATUS_META[value].label,
}));

/** Not confirmed yet: new, or still being worked on by the call centre. */
export const AWAITING_CONFIRMATION: OrderStatus[] = ["PENDING", "NO_ANSWER", "CALL_BACK", "POSTPONED"];

/** Stages that carry a follow-up date. */
export const FOLLOW_UP_STATUSES: OrderStatus[] = ["CALL_BACK", "POSTPONED"];

/** Stages that may be set again (one more attempt / a new follow-up date). */
export const REPEATABLE_STATUSES: OrderStatus[] = ["NO_ANSWER", "CALL_BACK", "POSTPONED"];

const CONFIRMATION_OUTCOMES: OrderStatus[] = [
  "CONFIRMED",
  "NO_ANSWER",
  "CALL_BACK",
  "POSTPONED",
  "WRONG_NUMBER",
  "DUPLICATE",
  "CANCELLED",
  "REJECTED",
];

/** Fulfillment state machine (mirrors functions/api/admin/_lib/orderWorkflow.ts).
 *  The server is authoritative; this lets the UI offer only valid actions. */
export const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: CONFIRMATION_OUTCOMES,
  NO_ANSWER: CONFIRMATION_OUTCOMES,
  CALL_BACK: CONFIRMATION_OUTCOMES,
  POSTPONED: CONFIRMATION_OUTCOMES,
  CONFIRMED: ["PREPARING", "CANCELLED", "REJECTED"],
  PREPARING: ["READY_TO_SHIP", "CANCELLED"],
  READY_TO_SHIP: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["IN_TRANSIT", "DELIVERED", "RETURNED"],
  IN_TRANSIT: ["DELIVERED", "RETURNED"],
  DELIVERED: ["RETURNED"],
  RETURNED: [],
  CANCELLED: [],
  REJECTED: [],
  WRONG_NUMBER: [],
  DUPLICATE: [],
};

export function nextStatuses(current: OrderStatus): OrderStatus[] {
  return (TRANSITIONS[current] ?? []).filter((s) => s !== current);
}

/**
 * The stage tabs on the Orders page. Each groups one or more statuses; `value`
 * is what goes into the `status` query parameter (comma-separated).
 */
export const STAGE_TABS: { key: string; label: string; statuses: OrderStatus[] }[] = [
  { key: "all", label: "الكل", statuses: [] },
  { key: "new", label: "جداد", statuses: ["PENDING"] },
  { key: "confirming", label: "قيد التأكيد", statuses: ["NO_ANSWER", "CALL_BACK", "POSTPONED"] },
  { key: "confirmed", label: "مؤكدة", statuses: ["CONFIRMED"] },
  { key: "fulfilment", label: "التحضير والشحن", statuses: ["PREPARING", "READY_TO_SHIP", "SHIPPED", "IN_TRANSIT"] },
  { key: "delivered", label: "تم التوصيل", statuses: ["DELIVERED"] },
  { key: "returned", label: "مرتجعة", statuses: ["RETURNED"] },
  { key: "lost", label: "ملغاة", statuses: ["CANCELLED", "REJECTED", "WRONG_NUMBER", "DUPLICATE"] },
];
