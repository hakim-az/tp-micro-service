import { Module } from '@nestjs/common';
import { OrderingModule } from '../ordering/ordering.module';
import { ProcessPaymentUseCase } from './application/process-payment.use-case';
import { PAYMENT_GATEWAY } from './domain/payment-gateway.port';
import { PAYMENT_REPOSITORY } from './domain/payment.repository';
import { PrismaPaymentRepository } from './infrastructure/prisma-payment.repository';
import { SimulatedPaymentGateway } from './infrastructure/simulated-payment.gateway';
import { PaymentsController } from './interfaces/payments.controller';

@Module({
  imports: [OrderingModule],
  controllers: [PaymentsController],
  providers: [
    ProcessPaymentUseCase,
    { provide: PAYMENT_REPOSITORY, useClass: PrismaPaymentRepository },
    { provide: PAYMENT_GATEWAY, useClass: SimulatedPaymentGateway },
  ],
  exports: [PAYMENT_REPOSITORY],
})
export class PaymentsModule {}
