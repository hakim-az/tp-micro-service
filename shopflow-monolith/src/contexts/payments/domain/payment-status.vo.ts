export type PaymentStatus = 'PENDING' | 'PROCESSED' | 'FAILED' | 'REFUNDED';

export const PaymentStatus = {
  PENDING: 'PENDING' as const,
  PROCESSED: 'PROCESSED' as const,
  FAILED: 'FAILED' as const,
  REFUNDED: 'REFUNDED' as const,
};
