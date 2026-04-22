import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventBus } from '../../../shared/infrastructure/event-bus';
import { ORDER_REPOSITORY, OrderRepository } from '../../ordering/domain/order.repository';
import { PAYMENT_GATEWAY, PaymentGateway } from '../domain/payment-gateway.port';
import { PaymentMethod } from '../domain/payment-method.vo';
import { Payment } from '../domain/payment.entity';
import { PAYMENT_REPOSITORY, PaymentRepository } from '../domain/payment.repository';

export interface ProcessPaymentCommand {
  orderId: string;
  method: PaymentMethod;
  userId: string;
}

@Injectable()
export class ProcessPaymentUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY) private readonly payments: PaymentRepository,
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
    private readonly eventBus: EventBus,
  ) {}

  async execute(cmd: ProcessPaymentCommand) {
    const order = await this.orders.findById(cmd.orderId);
    if (!order) throw new NotFoundException(`Order not found: ${cmd.orderId}`);
    if (order.userId !== cmd.userId) {
      throw new BadRequestException('Order does not belong to user');
    }
    if (order.status !== 'PENDING') {
      throw new BadRequestException(`Order ${order.id} is not payable (status=${order.status})`);
    }

    const payment = Payment.attempt({
      orderId: order.id,
      amount: order.totalAmount(),
      method: cmd.method,
    });

    const result = await this.gateway.charge(payment.amount, payment.method);

    if (result.ok) {
      payment.markProcessed(result.transactionId);
      await this.payments.save(payment);
      this.eventBus.publishAll(payment.pullDomainEvents());
      return {
        id: payment.id,
        orderId: payment.orderId,
        status: payment.status,
        transactionId: payment.transactionId,
        amount: payment.amount.amount,
        currency: payment.amount.currency,
      };
    }

    payment.markFailed(result.reason);
    await this.payments.save(payment);
    this.eventBus.publishAll(payment.pullDomainEvents());
    throw new HttpException(
      { paymentId: payment.id, orderId: payment.orderId, reason: result.reason },
      HttpStatus.PAYMENT_REQUIRED,
    );
  }
}
