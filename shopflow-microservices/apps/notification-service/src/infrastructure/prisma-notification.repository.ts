import { Injectable } from '@nestjs/common';
import { Prisma } from '.prisma/notification-client';
import { Notification } from '../domain/notification.entity';
import { NotificationPrismaService } from './prisma.service';

@Injectable()
export class PrismaNotificationRepository {
  constructor(private readonly prisma: NotificationPrismaService) {}

  async save(n: Notification): Promise<void> {
    await this.prisma.notification.upsert({
      where: { id: n.id },
      update: { status: n.status, sentAt: n.sentAt, failedReason: n.failedReason },
      create: {
        id: n.id, channel: n.channel, recipient: n.recipient,
        templateId: n.templateId, payload: n.payload as Prisma.InputJsonValue,
        status: n.status, queuedAt: n.queuedAt,
      },
    });
  }
}
