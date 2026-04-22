import {
  BadRequestException, HttpException, HttpStatus, Inject, Injectable, NotFoundException,
} from '@nestjs/common';
import { Money } from '@shopflow/shared-domain';
import {
  EVENT_NAMES, PaymentFailedPayload, PaymentProcessedPayload, RedisEventBus,
} from '@shopflow/shared-events';
import { PAYMENT_GATEWAY, PaymentGateway } from '../domain/payment-gateway.port';
import { PaymentMethod } from '../domain/payment-method.vo';
import { Payment } from '../domain/payment.entity';
import { PAYMENT_REPOSITORY, PaymentRepository } from '../domain/payment.repository';
import { ORDER_LOOKUP_PORT, OrderLookupPort } from './order-lookup.port';

export interface ProcessPaymentCommand {
  orderId: string;
  method: PaymentMethod;
  userId: string;
}

@Injectable()
export class ProcessPaymentUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY) private readonly payments: PaymentRepository,
    @Inject(ORDER_LOOKUP_PORT) private readonly orders: OrderLookupPort,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
    private readonly bus: RedisEventBus,
  ) {}

  async execute(cmd: ProcessPaymentCommand) {
    const order = await this.orders.getOrder(cmd.orderId);
    if (!order) throw new NotFoundException(`Order not found: ${cmd.orderId}`);
    if (order.userId !== cmd.userId) throw new BadRequestException('Order does not belong to user');
    if (order.status !== 'PENDING') {
      throw new BadRequestException(`Order ${order.id} is not payable (status=${order.status})`);
    }

    const payment = Payment.attempt({
      orderId: order.id,
      amount: Money.of(order.totalAmount, order.currency),
      method: cmd.method,
    });

    const result = await this.gateway.charge(payment.amount, payment.method);

    if (result.ok) {
      payment.markProcessed(result.transactionId);
      await this.payments.save(payment);
      const payload: PaymentProcessedPayload = {
        paymentId: payment.id, orderId: payment.orderId,
        amount: payment.amount.amount, currency: payment.amount.currency,
        transactionId: result.transactionId, occurredAt: new Date().toISOString(),
      };
      await this.bus.publish(EVENT_NAMES.PAYMENT_PROCESSED, payload);
      return {
        id: payment.id, orderId: payment.orderId, status: payment.status,
        transactionId: payment.transactionId,
        amount: payment.amount.amount, currency: payment.amount.currency,
      };
    }

    payment.markFailed(result.reason);
    await this.payments.save(payment);
    const failed: PaymentFailedPayload = {
      paymentId: payment.id, orderId: payment.orderId,
      reason: result.reason, occurredAt: new Date().toISOString(),
    };
    await this.bus.publish(EVENT_NAMES.PAYMENT_FAILED, failed);
    throw new HttpException(
      { paymentId: payment.id, orderId: payment.orderId, reason: result.reason },
      HttpStatus.PAYMENT_REQUIRED,
    );
  }
}
