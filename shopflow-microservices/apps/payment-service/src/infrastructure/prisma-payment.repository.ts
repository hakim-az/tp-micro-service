import { Injectable } from '@nestjs/common';
import { Money } from '@shopflow/shared-domain';
import { PaymentMethod } from '../domain/payment-method.vo';
import { PaymentStatus } from '../domain/payment-status.vo';
import { Payment } from '../domain/payment.entity';
import { PaymentRepository } from '../domain/payment.repository';
import { PaymentPrismaService } from './prisma.service';

@Injectable()
export class PrismaPaymentRepository implements PaymentRepository {
  constructor(private readonly prisma: PaymentPrismaService) {}

  async findById(id: string) {
    const r = await this.prisma.payment.findUnique({ where: { id } });
    return r ? this.toDomain(r) : null;
  }
  async findByOrderId(orderId: string) {
    const rows = await this.prisma.payment.findMany({ where: { orderId }, orderBy: { createdAt: 'desc' } });
    return rows.map(r => this.toDomain(r));
  }
  async save(p: Payment): Promise<void> {
    await this.prisma.payment.upsert({
      where: { id: p.id },
      update: {
        status: p.status as PaymentStatus, transactionId: p.transactionId,
        processedAt: p.processedAt, refundedAt: p.refundedAt, failedReason: p.failedReason,
      },
      create: {
        id: p.id, orderId: p.orderId,
        amount: p.amount.amount, currency: p.amount.currency,
        method: p.method as PaymentMethod, status: p.status as PaymentStatus,
        transactionId: p.transactionId, processedAt: p.processedAt,
        refundedAt: p.refundedAt, failedReason: p.failedReason, createdAt: p.createdAt,
      },
    });
  }
  private toDomain(r: {
    id: string; orderId: string; amount: number; currency: string;
    method: string; status: string; transactionId: string | null;
    processedAt: Date | null; refundedAt: Date | null; failedReason: string | null; createdAt: Date;
  }): Payment {
    return Payment.rehydrate({
      id: r.id, orderId: r.orderId,
      amount: Money.of(r.amount, r.currency),
      method: r.method as PaymentMethod,
      status: r.status as PaymentStatus,
      transactionId: r.transactionId,
      processedAt: r.processedAt, refundedAt: r.refundedAt,
      failedReason: r.failedReason, createdAt: r.createdAt,
    });
  }
}
