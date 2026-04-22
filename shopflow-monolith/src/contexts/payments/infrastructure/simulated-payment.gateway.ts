import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { Money } from '../../../shared/domain/money.vo';
import { GatewayResult, PaymentGateway } from '../domain/payment-gateway.port';
import { PaymentMethod } from '../domain/payment-method.vo';

@Injectable()
export class SimulatedPaymentGateway implements PaymentGateway {
  private readonly successRate: number;

  constructor(config: ConfigService) {
    const raw = config.get<string>('PAYMENT_SUCCESS_RATE') ?? '0.8';
    this.successRate = Math.min(1, Math.max(0, Number(raw)));
  }

  async charge(_amount: Money, _method: PaymentMethod): Promise<GatewayResult> {
    if (Math.random() < this.successRate) {
      return { ok: true, transactionId: `tx_${randomUUID()}` };
    }
    return { ok: false, reason: 'Simulated gateway decline' };
  }

  async refund(_transactionId: string): Promise<GatewayResult> {
    return { ok: true, transactionId: _transactionId };
  }
}
