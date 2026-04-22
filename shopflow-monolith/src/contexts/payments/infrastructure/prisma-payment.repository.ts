import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/infrastructure/prisma.service';
import { Money } from '../../../shared/domain/money.vo';
import { PaymentMethod } from '../domain/payment-method.vo';
import { PaymentStatus } from '../domain/payment-status.vo';
import { Payment } from '../domain/payment.entity';
import { PaymentRepository } from '../domain/payment.repository';

@Injectable()
export class PrismaPaymentRepository implements PaymentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Payment | null> {
    const row = await this.prisma.payment.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async findByOrderId(orderId: string): Promise<Payment[]> {
    const rows = await this.prisma.payment.findMany({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => this.toDomain(r));
  }

  async save(payment: Payment): Promise<void> {
    await this.prisma.payment.upsert({
      where: { id: payment.id },
      update: {
        status: payment.status as PaymentStatus,
        transactionId: payment.transactionId,
        processedAt: payment.processedAt,
        refundedAt: payment.refundedAt,
        failedReason: payment.failedReason,
      },
      create: {
        id: payment.id,
        orderId: payment.orderId,
        amount: payment.amount.amount,
        currency: payment.amount.currency,
        method: payment.method as PaymentMethod,
        status: payment.status as PaymentStatus,
        transactionId: payment.transactionId,
        processedAt: payment.processedAt,
        refundedAt: payment.refundedAt,
        failedReason: payment.failedReason,
        createdAt: payment.createdAt,
      },
    });
  }

  private toDomain(row: {
    id: string; orderId: string; amount: number; currency: string;
    method: string; status: string; transactionId: string | null;
    processedAt: Date | null; refundedAt: Date | null; failedReason: string | null;
    createdAt: Date;
  }): Payment {
    return Payment.rehydrate({
      id: row.id,
      orderId: row.orderId,
      amount: Money.of(row.amount, row.currency),
      method: row.method as PaymentMethod,
      status: row.status as PaymentStatus,
      transactionId: row.transactionId,
      processedAt: row.processedAt,
      refundedAt: row.refundedAt,
      failedReason: row.failedReason,
      createdAt: row.createdAt,
    });
  }
}
