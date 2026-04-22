import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { UserRegisteredEvent } from '../../../users/domain/events/user-registered.event';
import { OrderPlacedEvent } from '../../../ordering/domain/events/order-placed.event';
import { OrderConfirmedEvent } from '../../../ordering/domain/events/order-confirmed.event';
import { OrderCancelledEvent } from '../../../ordering/domain/events/order-cancelled.event';
import { PaymentProcessedEvent } from '../../../payments/domain/events/payment-processed.event';
import { PaymentFailedEvent } from '../../../payments/domain/events/payment-failed.event';
import { Notification } from '../../domain/notification.entity';
import { NOTIFICATION_REPOSITORY, NotificationRepository } from '../../domain/notification.repository';
import { NOTIFICATION_SENDER, NotificationSender } from '../../domain/notification-sender.port';

@Injectable()
export class NotificationsHandler {
  private readonly logger = new Logger(NotificationsHandler.name);

  constructor(
    @Inject(NOTIFICATION_REPOSITORY) private readonly repo: NotificationRepository,
    @Inject(NOTIFICATION_SENDER) private readonly sender: NotificationSender,
  ) {}

  @OnEvent(UserRegisteredEvent.NAME)
  async onUserRegistered(e: UserRegisteredEvent) {
    await this.dispatch({
      channel: 'EMAIL',
      recipient: e.email,
      templateId: 'welcome',
      payload: { userId: e.userId, role: e.role },
    });
  }

  @OnEvent(OrderPlacedEvent.NAME)
  async onOrderPlaced(e: OrderPlacedEvent) {
    await this.dispatch({
      channel: 'EMAIL',
      recipient: `user:${e.userId}`,
      templateId: 'order-placed',
      payload: { orderId: e.orderId, total: e.totalAmount, currency: e.currency },
    });
  }

  @OnEvent(OrderConfirmedEvent.NAME)
  async onOrderConfirmed(e: OrderConfirmedEvent) {
    await this.dispatch({
      channel: 'EMAIL',
      recipient: `user:${e.userId}`,
      templateId: 'order-confirmed',
      payload: { orderId: e.orderId },
    });
  }

  @OnEvent(OrderCancelledEvent.NAME)
  async onOrderCancelled(e: OrderCancelledEvent) {
    await this.dispatch({
      channel: 'EMAIL',
      recipient: `user:${e.userId}`,
      templateId: 'order-cancelled',
      payload: { orderId: e.orderId, reason: e.reason },
    });
  }

  @OnEvent(PaymentProcessedEvent.NAME)
  async onPaymentProcessed(e: PaymentProcessedEvent) {
    await this.dispatch({
      channel: 'EMAIL',
      recipient: `order:${e.orderId}`,
      templateId: 'payment-processed',
      payload: { paymentId: e.paymentId, amount: e.amount, currency: e.currency },
    });
  }

  @OnEvent(PaymentFailedEvent.NAME)
  async onPaymentFailed(e: PaymentFailedEvent) {
    await this.dispatch({
      channel: 'EMAIL',
      recipient: `order:${e.orderId}`,
      templateId: 'payment-failed',
      payload: { paymentId: e.paymentId, reason: e.reason },
    });
  }

  private async dispatch(input: {
    channel: 'EMAIL' | 'SMS';
    recipient: string;
    templateId: string;
    payload: Record<string, unknown>;
  }) {
    const n = Notification.queue(input);
    await this.repo.save(n);
    const res = await this.sender.send(n);
    if (res.ok) n.markSent();
    else n.markFailed(res.reason);
    await this.repo.save(n);
  }
}
