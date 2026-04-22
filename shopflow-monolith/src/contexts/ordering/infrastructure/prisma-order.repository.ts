import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Address } from '../../../shared/domain/address.vo';
import { Money } from '../../../shared/domain/money.vo';
import { PrismaService } from '../../../shared/infrastructure/prisma.service';
import { OrderLine } from '../domain/order-line.vo';
import { OrderStatus } from '../domain/order-status.vo';
import { Order } from '../domain/order.entity';
import { OrderRepository } from '../domain/order.repository';

type OrderRow = Prisma.OrderGetPayload<{ include: { lines: true } }>;

@Injectable()
export class PrismaOrderRepository implements OrderRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Order | null> {
    const row = await this.prisma.order.findUnique({ where: { id }, include: { lines: true } });
    return row ? this.toDomain(row) : null;
  }

  async findByUserId(userId: string): Promise<Order[]> {
    const rows = await this.prisma.order.findMany({
      where: { userId },
      include: { lines: true },
      orderBy: { placedAt: 'desc' },
    });
    return rows.map((r) => this.toDomain(r));
  }

  async save(order: Order): Promise<void> {
    const total = order.totalAmount();
    await this.prisma.order.upsert({
      where: { id: order.id },
      update: {
        status: order.status as OrderStatus,
        totalAmount: total.amount,
        totalCurrency: total.currency,
        paidAt: order.paidAt,
        paymentId: order.paymentId,
      },
      create: {
        id: order.id,
        userId: order.userId,
        status: order.status as OrderStatus,
        totalAmount: total.amount,
        totalCurrency: total.currency,
        shippingStreet: order.shippingAddress.street,
        shippingCity: order.shippingAddress.city,
        shippingZipCode: order.shippingAddress.zipCode,
        shippingCountry: order.shippingAddress.country,
        placedAt: order.placedAt,
        paidAt: order.paidAt,
        paymentId: order.paymentId,
        lines: {
          create: order.lines.map((l) => ({
            productId: l.productId,
            productName: l.productName,
            unitPriceAmount: l.unitPrice.amount,
            unitPriceCurrency: l.unitPrice.currency,
            quantity: l.quantity,
          })),
        },
      },
    });
  }

  private toDomain(row: OrderRow): Order {
    return Order.rehydrate({
      id: row.id,
      userId: row.userId,
      lines: row.lines.map(
        (l) =>
          new OrderLine(
            l.productId,
            l.productName,
            Money.of(l.unitPriceAmount, l.unitPriceCurrency),
            l.quantity,
          ),
      ),
      shippingAddress: new Address(row.shippingStreet, row.shippingCity, row.shippingZipCode, row.shippingCountry),
      status: row.status as OrderStatus,
      placedAt: row.placedAt,
      paidAt: row.paidAt,
      paymentId: row.paymentId,
    });
  }
}
