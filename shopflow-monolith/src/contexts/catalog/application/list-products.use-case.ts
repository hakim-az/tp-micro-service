import { Inject, Injectable } from '@nestjs/common';
import { Category } from '../domain/category.vo';
import { PRODUCT_REPOSITORY, ProductRepository } from '../domain/product.repository';

export interface ListProductsQuery {
  page?: number;
  limit?: number;
  category?: string;
}

@Injectable()
export class ListProductsUseCase {
  constructor(@Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository) {}

  async execute(query: ListProductsQuery) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 20));
    const category = query.category ? new Category(query.category) : undefined;

    const result = await this.products.findPaginated({ page, limit, category });

    return {
      data: result.data.map((p) => ({
        id: p.id,
        sku: p.sku.value,
        name: p.name,
        description: p.description,
        price: p.price.amount,
        currency: p.price.currency,
        category: p.category.name,
        stock: p.stock,
      })),
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}
