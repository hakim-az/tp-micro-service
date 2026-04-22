import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RedisEventSubscriberModule } from '@shopflow/shared-events';
import { NotificationsHandler } from './application/handlers/notifications.handler';
import { NotificationPrismaService } from './infrastructure/prisma.service';
import { PrismaNotificationRepository } from './infrastructure/prisma-notification.repository';
import { HealthController } from './interfaces/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    RedisEventSubscriberModule.forRoot(),
  ],
  controllers: [HealthController],
  providers: [NotificationsHandler, NotificationPrismaService, PrismaNotificationRepository],
})
export class NotificationAppModule {}
