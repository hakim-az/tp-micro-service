import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SharedAuthModule } from '@shopflow/shared-auth';
import { RedisEventBusModule, RedisEventSubscriberModule } from '@shopflow/shared-events';
import { GetOrderUseCase } from './application/get-order.use-case';
import { PaymentEventsHandler } from './application/handlers/payment-events.handler';
import { PlaceOrderUseCase } from './application/place-order.use-case';
import { PRODUCT_CATALOG_PORT } from './application/product-catalog.port';
import { ORDER_REPOSITORY } from './domain/order.repository';
import { HttpCatalogAdapter } from './infrastructure/http-catalog.adapter';
import { OrderPrismaService } from './infrastructure/prisma.service';
import { PrismaOrderRepository } from './infrastructure/prisma-order.repository';
import {
  InternalOrdersController,
  OrdersController,
  UsersOrdersController,
} from './interfaces/orders.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    HttpModule,
    SharedAuthModule,
    RedisEventBusModule.forRoot(),
    RedisEventSubscriberModule.forRoot(),
  ],
  controllers: [OrdersController, UsersOrdersController, InternalOrdersController],
  providers: [
    PlaceOrderUseCase,
    GetOrderUseCase,
    PaymentEventsHandler,
    OrderPrismaService,
    { provide: ORDER_REPOSITORY, useClass: PrismaOrderRepository },
    { provide: PRODUCT_CATALOG_PORT, useClass: HttpCatalogAdapter },
  ],
})
export class OrderAppModule {}
