import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SharedAuthModule } from '@shopflow/shared-auth';
import { RedisEventBusModule } from '@shopflow/shared-events';
import { ORDER_LOOKUP_PORT } from './application/order-lookup.port';
import { ProcessPaymentUseCase } from './application/process-payment.use-case';
import { PAYMENT_GATEWAY } from './domain/payment-gateway.port';
import { PAYMENT_REPOSITORY } from './domain/payment.repository';
import { HttpOrderLookupAdapter } from './infrastructure/http-order-lookup.adapter';
import { PaymentPrismaService } from './infrastructure/prisma.service';
import { PrismaPaymentRepository } from './infrastructure/prisma-payment.repository';
import { SimulatedPaymentGateway } from './infrastructure/simulated-payment.gateway';
import { PaymentsController } from './interfaces/payments.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    HttpModule,
    SharedAuthModule,
    RedisEventBusModule.forRoot(),
  ],
  controllers: [PaymentsController],
  providers: [
    ProcessPaymentUseCase,
    PaymentPrismaService,
    { provide: PAYMENT_REPOSITORY, useClass: PrismaPaymentRepository },
    { provide: PAYMENT_GATEWAY, useClass: SimulatedPaymentGateway },
    { provide: ORDER_LOOKUP_PORT, useClass: HttpOrderLookupAdapter },
  ],
})
export class PaymentAppModule {}
