import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ORDER_REPOSITORY, OrderRepository } from '../domain/order.repository';

@Injectable()
export class GetOrderUseCase {
  constructor(@Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository) {}

  async execute(id: string, currentUserId: string, role: 'CLIENT' | 'ADMIN') {
    const o = await this.orders.findById(id);
    if (!o) throw new NotFoundException();
    if (o.userId !== currentUserId && role !== 'ADMIN') throw new ForbiddenException();
    const t = o.totalAmount();
    return {
      id: o.id, userId: o.userId, status: o.status,
      totalAmount: t.amount, currency: t.currency,
      shippingAddress: {
        street: o.shippingAddress.street, city: o.shippingAddress.city,
        zipCode: o.shippingAddress.zipCode, country: o.shippingAddress.country,
      },
      lines: o.lines.map(l => ({
        productId: l.productId, productName: l.productName,
        unitPrice: l.unitPrice.amount, quantity: l.quantity,
      })),
      placedAt: o.placedAt, paidAt: o.paidAt, paymentId: o.paymentId,
    };
  }

  async byUser(userId: string) {
    const rows = await this.orders.findByUserId(userId);
    return rows.map(o => ({
      id: o.id, status: o.status,
      totalAmount: o.totalAmount().amount,
      currency: o.totalAmount().currency,
      placedAt: o.placedAt,
      lines: o.lines.map(l => ({
        productId: l.productId, productName: l.productName,
        unitPrice: l.unitPrice.amount, quantity: l.quantity,
      })),
    }));
  }
}
