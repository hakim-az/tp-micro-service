import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Address, Money } from '@shopflow/shared-domain';
import { EVENT_NAMES, OrderPlacedPayload, RedisEventBus } from '@shopflow/shared-events';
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
    private readonly bus: RedisEventBus,
  ) {}

  async execute(cmd: PlaceOrderCommand) {
    if (!cmd.lines?.length) throw new BadRequestException('lines required');
    const reserved: Array<{ productId: string; qty: number }> = [];
    try {
      const lines: OrderLine[] = [];
      for (const req of cmd.lines) {
        const snap = await this.catalog.getSnapshot(req.productId);
        if (!snap) throw new NotFoundException(`Product not found: ${req.productId}`);
        if (snap.availableStock < req.quantity) {
          throw new BadRequestException(
            `Insufficient stock for ${snap.name}: want ${req.quantity}, have ${snap.availableStock}`,
          );
        }
        await this.catalog.reserveStock(req.productId, req.quantity);
        reserved.push({ productId: req.productId, qty: req.quantity });
        lines.push(new OrderLine(
          snap.id, snap.name,
          Money.of(snap.unitPriceAmount, snap.unitPriceCurrency),
          req.quantity,
        ));
      }

      const shipping = new Address(
        cmd.shippingAddress.street, cmd.shippingAddress.city,
        cmd.shippingAddress.zipCode, cmd.shippingAddress.country,
      );

      const order = Order.place({ userId: cmd.userId, lines, shippingAddress: shipping });
      await this.orders.save(order);

      const total = order.totalAmount();
      const payload: OrderPlacedPayload = {
        orderId: order.id, userId: order.userId,
        lines: order.lines.map(l => ({
          productId: l.productId, productName: l.productName,
          unitPriceAmount: l.unitPrice.amount, quantity: l.quantity,
        })),
        totalAmount: total.amount, currency: total.currency,
        occurredAt: new Date().toISOString(),
      };
      await this.bus.publish(EVENT_NAMES.ORDER_PLACED, payload);

      return { id: order.id, status: order.status, totalAmount: total.amount, currency: total.currency, placedAt: order.placedAt };
    } catch (err) {
      for (const r of reserved) await this.catalog.releaseStock(r.productId, r.qty).catch(() => undefined);
      throw err;
    }
  }
}
