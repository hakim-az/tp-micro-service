import { Module, forwardRef } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { GetOrderUseCase } from './application/get-order.use-case';
import { OrderingPaymentEventsHandler } from './application/handlers/payment-events.handler';
import { PlaceOrderUseCase } from './application/place-order.use-case';
import { PRODUCT_CATALOG_PORT } from './application/product-catalog.port';
import { ORDER_REPOSITORY } from './domain/order.repository';
import { CatalogAclAdapter } from './infrastructure/catalog-acl.adapter';
import { PrismaOrderRepository } from './infrastructure/prisma-order.repository';
import { OrdersController } from './interfaces/orders.controller';

@Module({
  imports: [forwardRef(() => CatalogModule)],
  controllers: [OrdersController],
  providers: [
    PlaceOrderUseCase,
    GetOrderUseCase,
    OrderingPaymentEventsHandler,
    { provide: ORDER_REPOSITORY, useClass: PrismaOrderRepository },
    { provide: PRODUCT_CATALOG_PORT, useClass: CatalogAclAdapter },
  ],
  exports: [ORDER_REPOSITORY],
})
export class OrderingModule {}
