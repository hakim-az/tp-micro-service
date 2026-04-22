import { Notification } from './notification.entity';

export const NOTIFICATION_SENDER = Symbol('NotificationSender');

export interface NotificationSender {
  send(notification: Notification): Promise<{ ok: true } | { ok: false; reason: string }>;
}
