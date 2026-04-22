import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../shared/infrastructure/prisma.service';
import { Notification } from '../domain/notification.entity';
import { NotificationRepository } from '../domain/notification.repository';

@Injectable()
export class PrismaNotificationRepository implements NotificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(n: Notification): Promise<void> {
    await this.prisma.notification.upsert({
      where: { id: n.id },
      update: {
        status: n.status,
        sentAt: n.sentAt,
        failedReason: n.failedReason,
      },
      create: {
        id: n.id,
        channel: n.channel,
        recipient: n.recipient,
        templateId: n.templateId,
        payload: n.payload as Prisma.InputJsonValue,
        status: n.status,
        queuedAt: n.queuedAt,
      },
    });
  }
}
