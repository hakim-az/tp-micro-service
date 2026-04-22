import { Inject, Injectable } from '@nestjs/common';
import { PRODUCT_REPOSITORY, ProductRepository } from '../domain/product.repository';

@Injectable()
export class ListProductsUseCase {
  constructor(@Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository) {}

  async execute(q: { page?: number; limit?: number; category?: string }) {
    const page = Math.max(1, q.page ?? 1);
    const limit = Math.min(100, Math.max(1, q.limit ?? 20));
    const r = await this.products.findPaginated({ page, limit, category: q.category });
    return {
      data: r.data.map((p) => ({
        id: p.id, sku: p.sku, name: p.name, description: p.description,
        price: p.price.amount, currency: p.price.currency,
        category: p.category, stock: p.stock,
      })),
      total: r.total, page: r.page, limit: r.limit,
    };
  }
}
