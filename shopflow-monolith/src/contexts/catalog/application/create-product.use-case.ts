import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { Money } from '../../../shared/domain/money.vo';
import { Category } from '../domain/category.vo';
import { Product } from '../domain/product.entity';
import { PRODUCT_REPOSITORY, ProductRepository } from '../domain/product.repository';
import { Sku } from '../domain/sku.vo';

export interface CreateProductCommand {
  sku: string;
  name: string;
  description?: string;
  priceAmount: number;
  priceCurrency?: string;
  category: string;
  initialStock: number;
}

@Injectable()
export class CreateProductUseCase {
  constructor(@Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository) {}

  async execute(cmd: CreateProductCommand) {
    const sku = new Sku(cmd.sku);
    const existing = await this.products.findBySku(sku);
    if (existing) throw new ConflictException(`SKU ${sku.value} already exists`);

    const product = Product.create({
      sku,
      name: cmd.name,
      description: cmd.description,
      price: Money.of(cmd.priceAmount, cmd.priceCurrency ?? 'EUR'),
      category: new Category(cmd.category),
      initialStock: cmd.initialStock,
    });
    await this.products.save(product);

    return {
      id: product.id,
      sku: product.sku.value,
      name: product.name,
      price: product.price.amount,
      currency: product.price.currency,
      category: product.category.name,
      stock: product.stock,
    };
  }
}
