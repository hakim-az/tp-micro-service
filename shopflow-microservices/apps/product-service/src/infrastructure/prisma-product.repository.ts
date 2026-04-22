import { Injectable } from '@nestjs/common';
import { Money } from '@shopflow/shared-domain';
import { Product } from '../domain/product.entity';
import { Paginated, ProductRepository } from '../domain/product.repository';
import { ProductPrismaService } from './prisma.service';

@Injectable()
export class PrismaProductRepository implements ProductRepository {
  constructor(private readonly prisma: ProductPrismaService) {}

  async findById(id: string) {
    const r = await this.prisma.product.findUnique({ where: { id } });
    return r ? this.toDomain(r) : null;
  }
  async findBySku(sku: string) {
    const r = await this.prisma.product.findUnique({ where: { sku: sku.toUpperCase() } });
    return r ? this.toDomain(r) : null;
  }

  async findPaginated(p: { page: number; limit: number; category?: string }): Promise<Paginated<Product>> {
    const where = p.category ? { category: p.category.toLowerCase() } : {};
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where, skip: (p.page - 1) * p.limit, take: p.limit, orderBy: { createdAt: 'desc' },
      }),
      this.prisma.product.count({ where }),
    ]);
    return { data: rows.map(r => this.toDomain(r)), total, page: p.page, limit: p.limit };
  }

  async save(pr: Product): Promise<void> {
    await this.prisma.product.upsert({
      where: { id: pr.id },
      update: {
        priceAmount: pr.price.amount,
        priceCurrency: pr.price.currency,
        stock: pr.stock,
        name: pr.name,
        description: pr.description,
        category: pr.category,
      },
      create: {
        id: pr.id, sku: pr.sku, name: pr.name, description: pr.description,
        priceAmount: pr.price.amount, priceCurrency: pr.price.currency,
        category: pr.category, stock: pr.stock, createdAt: pr.createdAt,
      },
    });
  }

  private toDomain(r: {
    id: string; sku: string; name: string; description: string;
    priceAmount: number; priceCurrency: string; category: string; stock: number; createdAt: Date;
  }): Product {
    return Product.rehydrate({
      id: r.id, sku: r.sku, name: r.name, description: r.description,
      price: Money.of(r.priceAmount, r.priceCurrency),
      category: r.category, stock: r.stock, createdAt: r.createdAt,
    });
  }
}
