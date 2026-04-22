import { Injectable, Logger } from '@nestjs/common';
import { Notification } from '../domain/notification.entity';
import { NotificationSender } from '../domain/notification-sender.port';

@Injectable()
export class ConsoleNotificationSender implements NotificationSender {
  private readonly logger = new Logger('Notifications');

  async send(n: Notification) {
    this.logger.log(
      `[${n.channel}] -> ${n.recipient}  template=${n.templateId}  payload=${JSON.stringify(n.payload)}`,
    );
    return { ok: true as const };
  }
}
