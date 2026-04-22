import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { Money } from '@shopflow/shared-domain';
import { Product } from '../domain/product.entity';
import { PRODUCT_REPOSITORY, ProductRepository } from '../domain/product.repository';

export interface CreateProductCommand {
  sku: string; name: string; description?: string;
  priceAmount: number; priceCurrency?: string;
  category: string; initialStock: number;
}

@Injectable()
export class CreateProductUseCase {
  constructor(@Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository) {}
  async execute(c: CreateProductCommand) {
    if (await this.products.findBySku(c.sku)) throw new ConflictException(`SKU ${c.sku} exists`);
    const p = Product.create({
      sku: c.sku, name: c.name, description: c.description,
      price: Money.of(c.priceAmount, c.priceCurrency ?? 'EUR'),
      category: c.category, initialStock: c.initialStock,
    });
    await this.products.save(p);
    return this.toView(p);
  }
  private toView(p: Product) {
    return {
      id: p.id, sku: p.sku, name: p.name, description: p.description,
      price: p.price.amount, currency: p.price.currency,
      category: p.category, stock: p.stock,
    };
  }
}
