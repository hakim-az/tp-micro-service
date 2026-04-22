import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { EventBus } from '../../../../shared/infrastructure/event-bus';
import { PaymentFailedEvent } from '../../../payments/domain/events/payment-failed.event';
import { PaymentProcessedEvent } from '../../../payments/domain/events/payment-processed.event';
import { ORDER_REPOSITORY, OrderRepository } from '../../domain/order.repository';
import { PRODUCT_CATALOG_PORT, ProductCatalogPort } from '../product-catalog.port';

@Injectable()
export class OrderingPaymentEventsHandler {
  private readonly logger = new Logger(OrderingPaymentEventsHandler.name);

  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
    @Inject(PRODUCT_CATALOG_PORT) private readonly catalog: ProductCatalogPort,
    private readonly eventBus: EventBus,
  ) {}

  @OnEvent(PaymentProcessedEvent.NAME)
  async onPaymentProcessed(event: PaymentProcessedEvent) {
    const order = await this.orders.findById(event.orderId);
    if (!order) {
      this.logger.warn(`Order ${event.orderId} not found for PaymentProcessed`);
      return;
    }
    order.markAsPaid(event.paymentId);
    await this.orders.save(order);
    this.eventBus.publishAll(order.pullDomainEvents());
  }

  @OnEvent(PaymentFailedEvent.NAME)
  async onPaymentFailed(event: PaymentFailedEvent) {
    const order = await this.orders.findById(event.orderId);
    if (!order) return;
    try {
      order.cancel(`payment_failed: ${event.reason}`);
      await this.orders.save(order);
      for (const line of order.lines) {
        await this.catalog.releaseStock(line.productId, line.quantity).catch(() => undefined);
      }
      this.eventBus.publishAll(order.pullDomainEvents());
    } catch (e) {
      this.logger.warn(`Could not cancel order ${event.orderId}: ${(e as Error).message}`);
    }
  }
}
