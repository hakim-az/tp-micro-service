import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ORDER_REPOSITORY, OrderRepository } from '../domain/order.repository';

@Injectable()
export class GetOrderUseCase {
  constructor(@Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository) {}

  async execute(orderId: string, currentUserId: string, role: 'CLIENT' | 'ADMIN') {
    const order = await this.orders.findById(orderId);
    if (!order) throw new NotFoundException(`Order not found: ${orderId}`);
    if (order.userId !== currentUserId && role !== 'ADMIN') {
      throw new ForbiddenException('Cannot read this order');
    }

    const total = order.totalAmount();
    return {
      id: order.id,
      userId: order.userId,
      status: order.status,
      totalAmount: total.amount,
      currency: total.currency,
      shippingAddress: {
        street: order.shippingAddress.street,
        city: order.shippingAddress.city,
        zipCode: order.shippingAddress.zipCode,
        country: order.shippingAddress.country,
      },
      lines: order.lines.map((l) => ({
        productId: l.productId,
        productName: l.productName,
        unitPrice: l.unitPrice.amount,
        quantity: l.quantity,
      })),
      placedAt: order.placedAt,
      paidAt: order.paidAt,
      paymentId: order.paymentId,
    };
  }
}
