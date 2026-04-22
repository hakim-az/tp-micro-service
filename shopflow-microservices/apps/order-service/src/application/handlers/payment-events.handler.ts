import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  EVENT_NAMES, PaymentFailedPayload, PaymentProcessedPayload,
  RedisEventSubscriber,
} from '@shopflow/shared-events';
import { ORDER_REPOSITORY, OrderRepository } from '../../domain/order.repository';
import { PRODUCT_CATALOG_PORT, ProductCatalogPort } from '../product-catalog.port';

@Injectable()
export class PaymentEventsHandler implements OnModuleInit {
  private readonly logger = new Logger(PaymentEventsHandler.name);

  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
    @Inject(PRODUCT_CATALOG_PORT) private readonly catalog: ProductCatalogPort,
    private readonly subs: RedisEventSubscriber,
  ) {}

  onModuleInit() {
    this.subs.on<PaymentProcessedPayload>(EVENT_NAMES.PAYMENT_PROCESSED, async (p) => {
      const o = await this.orders.findById(p.orderId);
      if (!o) return this.logger.warn(`Order ${p.orderId} not found for PaymentProcessed`);
      o.markAsPaid(p.paymentId);
      await this.orders.save(o);
    });

    this.subs.on<PaymentFailedPayload>(EVENT_NAMES.PAYMENT_FAILED, async (p) => {
      const o = await this.orders.findById(p.orderId);
      if (!o) return;
      try {
        o.cancel(`payment_failed: ${p.reason}`);
        await this.orders.save(o);
        for (const line of o.lines) {
          await this.catalog.releaseStock(line.productId, line.quantity).catch(() => undefined);
        }
      } catch (e) {
        this.logger.warn(`cannot cancel ${p.orderId}: ${(e as Error).message}`);
      }
    });
  }
}
