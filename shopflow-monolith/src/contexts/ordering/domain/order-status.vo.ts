export type OrderStatus = 'PENDING' | 'PAID' | 'CONFIRMED' | 'CANCELLED';

export const OrderStatus = {
  PENDING: 'PENDING' as const,
  PAID: 'PAID' as const,
  CONFIRMED: 'CONFIRMED' as const,
  CANCELLED: 'CANCELLED' as const,
};
