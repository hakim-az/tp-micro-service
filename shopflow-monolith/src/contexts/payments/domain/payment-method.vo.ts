export type PaymentMethod = 'CARD' | 'PAYPAL' | 'BANK_TRANSFER';

export const PaymentMethod = {
  CARD: 'CARD' as const,
  PAYPAL: 'PAYPAL' as const,
  BANK_TRANSFER: 'BANK_TRANSFER' as const,
};
