import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RedisEventBusModule } from '@shopflow/shared-events';
import { SharedAuthModule } from '@shopflow/shared-auth';
import { CreateProductUseCase } from './application/create-product.use-case';
import { ListProductsUseCase } from './application/list-products.use-case';
import { ReserveStockUseCase } from './application/reserve-stock.use-case';
import { PRODUCT_REPOSITORY } from './domain/product.repository';
import { PrismaProductRepository } from './infrastructure/prisma-product.repository';
import { ProductPrismaService } from './infrastructure/prisma.service';
import { InternalStockController, ProductsController } from './interfaces/products.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    SharedAuthModule,
    RedisEventBusModule.forRoot(),
  ],
  controllers: [ProductsController, InternalStockController],
  providers: [
    CreateProductUseCase,
    ListProductsUseCase,
    ReserveStockUseCase,
    ProductPrismaService,
    { provide: PRODUCT_REPOSITORY, useClass: PrismaProductRepository },
  ],
})
export class ProductAppModule {}
