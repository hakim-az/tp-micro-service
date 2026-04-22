export const ORDER_LOOKUP_PORT = Symbol('OrderLookupPort');

export interface OrderSnapshot {
  id: string;
  userId: string;
  status: string;
  totalAmount: number;
  currency: string;
}

export interface OrderLookupPort {
  getOrder(orderId: string): Promise<OrderSnapshot | null>;
}
