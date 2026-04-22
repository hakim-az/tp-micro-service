import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  EVENT_NAMES, OrderCancelledPayload, OrderConfirmedPayload, OrderPlacedPayload,
  PaymentFailedPayload, PaymentProcessedPayload, RedisEventSubscriber,
  StockDepletedPayload, UserRegisteredPayload,
} from '@shopflow/shared-events';
import { Notification, NotificationChannel } from '../../domain/notification.entity';
import { PrismaNotificationRepository } from '../../infrastructure/prisma-notification.repository';

@Injectable()
export class NotificationsHandler implements OnModuleInit {
  private readonly logger = new Logger('Notifications');

  constructor(
    private readonly subs: RedisEventSubscriber,
    private readonly repo: PrismaNotificationRepository,
  ) {}

  onModuleInit() {
    this.subs.on<UserRegisteredPayload>(EVENT_NAMES.USER_REGISTERED, (p) =>
      this.dispatch({ channel: 'EMAIL', recipient: p.email, templateId: 'welcome',
        payload: { userId: p.userId, role: p.role } }));

    this.subs.on<OrderPlacedPayload>(EVENT_NAMES.ORDER_PLACED, (p) =>
      this.dispatch({ channel: 'EMAIL', recipient: `user:${p.userId}`, templateId: 'order-placed',
        payload: { orderId: p.orderId, total: p.totalAmount, currency: p.currency } }));

    this.subs.on<OrderConfirmedPayload>(EVENT_NAMES.ORDER_CONFIRMED, (p) =>
      this.dispatch({ channel: 'EMAIL', recipient: `user:${p.userId}`, templateId: 'order-confirmed',
        payload: { orderId: p.orderId } }));

    this.subs.on<OrderCancelledPayload>(EVENT_NAMES.ORDER_CANCELLED, (p) =>
      this.dispatch({ channel: 'EMAIL', recipient: `user:${p.userId}`, templateId: 'order-cancelled',
        payload: { orderId: p.orderId, reason: p.reason } }));

    this.subs.on<PaymentProcessedPayload>(EVENT_NAMES.PAYMENT_PROCESSED, (p) =>
      this.dispatch({ channel: 'EMAIL', recipient: `order:${p.orderId}`, templateId: 'payment-processed',
        payload: { paymentId: p.paymentId, amount: p.amount, currency: p.currency } }));

    this.subs.on<PaymentFailedPayload>(EVENT_NAMES.PAYMENT_FAILED, (p) =>
      this.dispatch({ channel: 'EMAIL', recipient: `order:${p.orderId}`, templateId: 'payment-failed',
        payload: { paymentId: p.paymentId, reason: p.reason } }));

    this.subs.on<StockDepletedPayload>(EVENT_NAMES.STOCK_DEPLETED, (p) =>
      this.dispatch({ channel: 'EMAIL', recipient: 'admin@shopflow', templateId: 'stock-depleted',
        payload: { productId: p.productId, sku: p.sku } }));
  }

  private async dispatch(i: { channel: NotificationChannel; recipient: string; templateId: string; payload: Record<string, unknown> }) {
    const n = Notification.queue(i);
    await this.repo.save(n);
    this.logger.log(`[${n.channel}] -> ${n.recipient}  template=${n.templateId}  payload=${JSON.stringify(n.payload)}`);
    n.markSent();
    await this.repo.save(n);
  }
}
