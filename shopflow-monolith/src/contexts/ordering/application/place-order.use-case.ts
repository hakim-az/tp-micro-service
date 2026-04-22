import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Address } from '../../../shared/domain/address.vo';
import { Money } from '../../../shared/domain/money.vo';
import { EventBus } from '../../../shared/infrastructure/event-bus';
import { OrderLine } from '../domain/order-line.vo';
import { Order } from '../domain/order.entity';
import { ORDER_REPOSITORY, OrderRepository } from '../domain/order.repository';
import { PRODUCT_CATALOG_PORT, ProductCatalogPort } from './product-catalog.port';

export interface PlaceOrderCommand {
  userId: string;
  lines: Array<{ productId: string; quantity: number }>;
  shippingAddress: { street: string; city: string; zipCode: string; country: string };
}

@Injectable()
export class PlaceOrderUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
    @Inject(PRODUCT_CATALOG_PORT) private readonly catalog: ProductCatalogPort,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: PlaceOrderCommand) {
    if (!command.lines?.length) {
      throw new BadRequestException('Order must have at least one line');
    }

    const reservedForRollback: Array<{ productId: string; qty: number }> = [];

    try {
      const orderLines: OrderLine[] = [];
      for (const req of command.lines) {
        const snapshot = await this.catalog.getSnapshot(req.productId);
        if (!snapshot) throw new NotFoundException(`Product not found: ${req.productId}`);
        if (snapshot.availableStock < req.quantity) {
          throw new BadRequestException(
            `Insufficient stock for ${snapshot.name}: want ${req.quantity}, have ${snapshot.availableStock}`,
          );
        }
        await this.catalog.reserveStock(req.productId, req.quantity);
        reservedForRollback.push({ productId: req.productId, qty: req.quantity });

        orderLines.push(
          new OrderLine(
            snapshot.id,
            snapshot.name,
            Money.of(snapshot.unitPriceAmount, snapshot.unitPriceCurrency),
            req.quantity,
          ),
        );
      }

      const shipping = new Address(
        command.shippingAddress.street,
        command.shippingAddress.city,
        command.shippingAddress.zipCode,
        command.shippingAddress.country,
      );

      const order = Order.place({ userId: command.userId, lines: orderLines, shippingAddress: shipping });
      await this.orders.save(order);
      this.eventBus.publishAll(order.pullDomainEvents());

      const total = order.totalAmount();
      return {
        id: order.id,
        status: order.status,
        totalAmount: total.amount,
        currency: total.currency,
        placedAt: order.placedAt,
      };
    } catch (err) {
      for (const r of reservedForRollback) {
        await this.catalog.releaseStock(r.productId, r.qty).catch(() => undefined);
      }
      throw err;
    }
  }
}
