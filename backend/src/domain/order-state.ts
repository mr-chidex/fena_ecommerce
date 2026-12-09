import { type OrderStatus, type PaymentStatus, OrderStatus as OrderStatuses, PaymentStatus as PaymentStatuses } from "./types.js";

export const PAYMENT_WINDOW_MS = 10 * 60 * 1000;

export type OrderState = {
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  expiresAt: Date;
  paidAt: Date | null;
  refundedAt: Date | null;
};

export type TransitionError = "order_not_payable" | "order_not_expirable" | "order_not_refundable";

export type TransitionResult = { ok: true; state: OrderState } | { ok: false; code: TransitionError };

export function createOrderState(createdAt: Date): OrderState {
  return {
    orderStatus: OrderStatuses.pending,
    paymentStatus: PaymentStatuses.unpaid,
    expiresAt: new Date(createdAt.getTime() + PAYMENT_WINDOW_MS),
    paidAt: null,
    refundedAt: null,
  };
}

export function failPayment(state: OrderState, now: Date): TransitionResult {
  if (!isPayable(state, now)) {
    return { ok: false, code: "order_not_payable" };
  }

  return { ok: true, state: { ...state, paymentStatus: PaymentStatuses.failed } };
}

export function succeedPayment(state: OrderState, now: Date): TransitionResult {
  if (!isPayable(state, now)) {
    return { ok: false, code: "order_not_payable" };
  }

  return {
    ok: true,
    state: {
      ...state,
      orderStatus: OrderStatuses.confirmed,
      paymentStatus: PaymentStatuses.paid,
      paidAt: now,
    },
  };
}

export function expirePayment(state: OrderState, now: Date): TransitionResult {
  if (state.orderStatus === OrderStatuses.pending && state.paymentStatus === PaymentStatuses.expired) {
    return { ok: true, state };
  }

  const awaitingPayment = state.paymentStatus === PaymentStatuses.unpaid || state.paymentStatus === PaymentStatuses.failed;
  const windowClosed = now.getTime() >= state.expiresAt.getTime();

  if (state.orderStatus === OrderStatuses.pending && awaitingPayment && windowClosed) {
    return { ok: true, state: { ...state, paymentStatus: PaymentStatuses.expired } };
  }

  return { ok: false, code: "order_not_expirable" };
}

export function refundOrder(state: OrderState, now: Date): TransitionResult {
  if (state.orderStatus !== OrderStatuses.confirmed || state.paymentStatus !== PaymentStatuses.paid) {
    return { ok: false, code: "order_not_refundable" };
  }

  return {
    ok: true,
    state: {
      ...state,
      orderStatus: OrderStatuses.refunded,
      paymentStatus: PaymentStatuses.refunded,
      refundedAt: now,
    },
  };
}

function isPayable(state: OrderState, now: Date): boolean {
  const awaitingPayment = state.paymentStatus === PaymentStatuses.unpaid || state.paymentStatus === PaymentStatuses.failed;

  return state.orderStatus === OrderStatuses.pending && awaitingPayment && now.getTime() < state.expiresAt.getTime();
}
