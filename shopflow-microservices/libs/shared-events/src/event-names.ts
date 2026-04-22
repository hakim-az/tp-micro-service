export const EVENT_NAMES = {
  USER_REGISTERED: 'users.user-registered',
  ORDER_PLACED: 'ordering.order-placed',
  ORDER_CONFIRMED: 'ordering.order-confirmed',
  ORDER_CANCELLED: 'ordering.order-cancelled',
  PAYMENT_PROCESSED: 'payments.payment-processed',
  PAYMENT_FAILED: 'payments.payment-failed',
  STOCK_DEPLETED: 'catalog.stock-depleted',
} as const;

export type EventName = (typeof EVENT_NAMES)[keyof typeof EVENT_NAMES];
