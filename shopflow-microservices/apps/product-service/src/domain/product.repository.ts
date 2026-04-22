import { Product } from './product.entity';

export const PRODUCT_REPOSITORY = Symbol('ProductRepository');

export interface Paginated<T> { data: T[]; total: number; page: number; limit: number; }

export interface ProductRepository {
  findById(id: string): Promise<Product | null>;
  findBySku(sku: string): Promise<Product | null>;
  findPaginated(p: { page: number; limit: number; category?: string }): Promise<Paginated<Product>>;
  save(product: Product): Promise<void>;
}
