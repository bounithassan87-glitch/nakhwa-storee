// Order fulfillment state machine — the single source of truth for valid
// transitions. Shared by the order PATCH endpoint. The frontend mirrors this map
// so it only offers valid actions; the server is authoritative.

export const ORDER_STATUSES = [
  "PENDING",
  // Call-centre confirmation stages: the shop tried to reach the customer.
  "NO_ANSWER",
  "CALL_BACK",
  "POSTPONED",
  "CONFIRMED",
  "PREPARING",
  "READY_TO_SHIP",
  "SHIPPED",
  "IN_TRANSIT",
  "DELIVERED",
  "RETURNED",
  "CANCELLED",
  "REJECTED",
  "WRONG_NUMBER",
  "DUPLICATE",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Not confirmed yet: a new order, or one the call centre is still working on. */
export const AWAITING_CONFIRMATION: readonly OrderStatus[] = ["PENDING", "NO_ANSWER", "CALL_BACK", "POSTPONED"];

/** Stages that carry a follow-up date (when to call again). */
export const FOLLOW_UP_STATUSES: readonly OrderStatus[] = ["CALL_BACK", "POSTPONED"];

/**
 * Stages that may be set again on an order already in them: each repeat is one
 * more call attempt (NO_ANSWER) or a new follow-up date (CALL_BACK/POSTPONED),
 * and is recorded on the timeline.
 */
export const REPEATABLE_STATUSES: readonly OrderStatus[] = ["NO_ANSWER", "CALL_BACK", "POSTPONED"];

/**
 * Orders that will never become a sale and are not worth anything: left out of
 * revenue. REJECTED keeps its historic treatment so existing reports do not move.
 */
export const LOST_STATUSES: readonly string[] = ["CANCELLED", "WRONG_NUMBER", "DUPLICATE"];

export function isLostStatus(s: string): boolean {
  return LOST_STATUSES.includes(s);
}

/** Everything the call centre can do with an order that is not confirmed yet. */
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

/** Allowed next states from each status. Terminal states map to []. */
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

export function isOrderStatus(v: unknown): v is OrderStatus {
  return typeof v === "string" && (ORDER_STATUSES as readonly string[]).includes(v);
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from]?.includes(to) ?? false;
}
