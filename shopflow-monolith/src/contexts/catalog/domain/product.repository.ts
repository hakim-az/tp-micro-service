import { Category } from './category.vo';
import { Product } from './product.entity';
import { Sku } from './sku.vo';

export const PRODUCT_REPOSITORY = Symbol('ProductRepository');

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface ProductRepository {
  findById(id: string): Promise<Product | null>;
  findBySku(sku: Sku): Promise<Product | null>;
  findPaginated(params: { page: number; limit: number; category?: Category }): Promise<Paginated<Product>>;
  save(product: Product): Promise<void>;
}
