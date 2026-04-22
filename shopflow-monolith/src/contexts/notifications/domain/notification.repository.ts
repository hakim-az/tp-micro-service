import { Notification } from './notification.entity';

export const NOTIFICATION_REPOSITORY = Symbol('NotificationRepository');

export interface NotificationRepository {
  save(notification: Notification): Promise<void>;
}
