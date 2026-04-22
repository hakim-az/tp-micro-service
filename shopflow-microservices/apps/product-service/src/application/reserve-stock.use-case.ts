import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EVENT_NAMES, RedisEventBus, StockDepletedPayload } from '@shopflow/shared-events';
import { PRODUCT_REPOSITORY, ProductRepository } from '../domain/product.repository';

@Injectable()
export class ReserveStockUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    private readonly bus: RedisEventBus,
  ) {}

  async reserve(productId: string, qty: number) {
    const product = await this.products.findById(productId);
    if (!product) throw new NotFoundException(`Product not found: ${productId}`);
    try {
      product.decreaseStock(qty);
    } catch (e) {
      throw new BadRequestException((e as Error).message);
    }
    await this.products.save(product);
    if (product.isDepleted()) {
      const payload: StockDepletedPayload = {
        productId: product.id, sku: product.sku, occurredAt: new Date().toISOString(),
      };
      await this.bus.publish(EVENT_NAMES.STOCK_DEPLETED, payload);
    }
    return { productId: product.id, remainingStock: product.stock };
  }

  async release(productId: string, qty: number) {
    const product = await this.products.findById(productId);
    if (!product) return { productId, remainingStock: 0 };
    product.increaseStock(qty);
    await this.products.save(product);
    return { productId: product.id, remainingStock: product.stock };
  }
}
