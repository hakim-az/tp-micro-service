import { Inject, Injectable } from '@nestjs/common';
import {
  PRODUCT_REPOSITORY,
  ProductRepository,
} from '../../catalog/domain/product.repository';
import { ProductCatalogPort, ProductSnapshot } from '../application/product-catalog.port';

@Injectable()
export class CatalogAclAdapter implements ProductCatalogPort {
  constructor(@Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository) {}

  async getSnapshot(productId: string): Promise<ProductSnapshot | null> {
    const product = await this.products.findById(productId);
    if (!product) return null;
    return {
      id: product.id,
      name: product.name,
      unitPriceAmount: product.price.amount,
      unitPriceCurrency: product.price.currency,
      availableStock: product.stock,
    };
  }

  async reserveStock(productId: string, quantity: number): Promise<void> {
    const product = await this.products.findById(productId);
    if (!product) throw new Error(`Product not found: ${productId}`);
    product.decreaseStock(quantity);
    await this.products.save(product);
  }

  async releaseStock(productId: string, quantity: number): Promise<void> {
    const product = await this.products.findById(productId);
    if (!product) return;
    product.increaseStock(quantity);
    await this.products.save(product);
  }
}
