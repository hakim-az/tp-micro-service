import { Injectable } from '@nestjs/common';
import { Prisma } from '.prisma/order-client';
import { Address, Money } from '@shopflow/shared-domain';
import { OrderLine } from '../domain/order-line.vo';
import { OrderStatus } from '../domain/order-status.vo';
import { Order } from '../domain/order.entity';
import { OrderRepository } from '../domain/order.repository';
import { OrderPrismaService } from './prisma.service';

type OrderRow = Prisma.OrderGetPayload<{ include: { lines: true } }>;

@Injectable()
export class PrismaOrderRepository implements OrderRepository {
  constructor(private readonly prisma: OrderPrismaService) {}

  async findById(id: string): Promise<Order | null> {
    const r = await this.prisma.order.findUnique({ where: { id }, include: { lines: true } });
    return r ? this.toDomain(r) : null;
  }

  async findByUserId(userId: string): Promise<Order[]> {
    const rows = await this.prisma.order.findMany({
      where: { userId }, include: { lines: true }, orderBy: { placedAt: 'desc' },
    });
    return rows.map(r => this.toDomain(r));
  }

  async save(o: Order): Promise<void> {
    const t = o.totalAmount();
    await this.prisma.order.upsert({
      where: { id: o.id },
      update: {
        status: o.status as OrderStatus,
        totalAmount: t.amount, totalCurrency: t.currency,
        paidAt: o.paidAt, paymentId: o.paymentId,
      },
      create: {
        id: o.id, userId: o.userId, status: o.status as OrderStatus,
        totalAmount: t.amount, totalCurrency: t.currency,
        shippingStreet: o.shippingAddress.street,
        shippingCity: o.shippingAddress.city,
        shippingZipCode: o.shippingAddress.zipCode,
        shippingCountry: o.shippingAddress.country,
        placedAt: o.placedAt, paidAt: o.paidAt, paymentId: o.paymentId,
        lines: {
          create: o.lines.map(l => ({
            productId: l.productId, productName: l.productName,
            unitPriceAmount: l.unitPrice.amount, unitPriceCurrency: l.unitPrice.currency,
            quantity: l.quantity,
          })),
        },
      },
    });
  }

  private toDomain(r: OrderRow): Order {
    return Order.rehydrate({
      id: r.id, userId: r.userId,
      lines: r.lines.map(l => new OrderLine(
        l.productId, l.productName,
        Money.of(l.unitPriceAmount, l.unitPriceCurrency),
        l.quantity,
      )),
      shippingAddress: new Address(r.shippingStreet, r.shippingCity, r.shippingZipCode, r.shippingCountry),
      status: r.status as OrderStatus,
      placedAt: r.placedAt, paidAt: r.paidAt, paymentId: r.paymentId,
    });
  }
}
