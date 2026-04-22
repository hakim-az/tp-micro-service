import { Money } from '../../../shared/domain/money.vo';
import { PaymentMethod } from './payment-method.vo';

export const PAYMENT_GATEWAY = Symbol('PaymentGateway');

export type GatewayResult =
  | { ok: true; transactionId: string }
  | { ok: false; reason: string };

export interface PaymentGateway {
  charge(amount: Money, method: PaymentMethod): Promise<GatewayResult>;
  refund(transactionId: string): Promise<GatewayResult>;
}
