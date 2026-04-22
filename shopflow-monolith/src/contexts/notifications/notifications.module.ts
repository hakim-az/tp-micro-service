import { Module } from '@nestjs/common';
import { NotificationsHandler } from './application/handlers/notifications.handler';
import { NOTIFICATION_REPOSITORY } from './domain/notification.repository';
import { NOTIFICATION_SENDER } from './domain/notification-sender.port';
import { ConsoleNotificationSender } from './infrastructure/console-notification-sender';
import { PrismaNotificationRepository } from './infrastructure/prisma-notification.repository';

@Module({
  providers: [
    NotificationsHandler,
    { provide: NOTIFICATION_REPOSITORY, useClass: PrismaNotificationRepository },
    { provide: NOTIFICATION_SENDER, useClass: ConsoleNotificationSender },
  ],
})
export class NotificationsModule {}
