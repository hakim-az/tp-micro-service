import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { Money } from '@shopflow/shared-domain';
import { GatewayResult, PaymentGateway } from '../domain/payment-gateway.port';
import { PaymentMethod } from '../domain/payment-method.vo';

@Injectable()
export class SimulatedPaymentGateway implements PaymentGateway {
  private readonly rate: number;
  constructor(c: ConfigService) {
    const raw = c.get<string>('PAYMENT_SUCCESS_RATE') ?? '0.8';
    this.rate = Math.min(1, Math.max(0, Number(raw)));
  }
  async charge(_: Money, __: PaymentMethod): Promise<GatewayResult> {
    if (Math.random() < this.rate) return { ok: true, transactionId: `tx_${randomUUID()}` };
    return { ok: false, reason: 'Simulated gateway decline' };
  }
  async refund(tx: string): Promise<GatewayResult> { return { ok: true, transactionId: tx }; }
}
