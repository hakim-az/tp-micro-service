export interface UserRegisteredPayload {
  userId: string;
  email: string;
  role: 'CLIENT' | 'ADMIN';
  occurredAt: string;
}

export interface OrderPlacedLinePayload {
  productId: string;
  productName: string;
  unitPriceAmount: number;
  quantity: number;
}

export interface OrderPlacedPayload {
  orderId: string;
  userId: string;
  lines: OrderPlacedLinePayload[];
  totalAmount: number;
  currency: string;
  occurredAt: string;
}

export interface OrderConfirmedPayload {
  orderId: string;
  userId: string;
  occurredAt: string;
}

export interface OrderCancelledPayload {
  orderId: string;
  userId: string;
  reason: string;
  occurredAt: string;
}

export interface PaymentProcessedPayload {
  paymentId: string;
  orderId: string;
  amount: number;
  currency: string;
  transactionId: string;
  occurredAt: string;
}

export interface PaymentFailedPayload {
  paymentId: string;
  orderId: string;
  reason: string;
  occurredAt: string;
}

export interface StockDepletedPayload {
  productId: string;
  sku: string;
  occurredAt: string;
}
