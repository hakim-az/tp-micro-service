import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/infrastructure/prisma.service';
import { Money } from '../../../shared/domain/money.vo';
import { Category } from '../domain/category.vo';
import { Product } from '../domain/product.entity';
import { Paginated, ProductRepository } from '../domain/product.repository';
import { Sku } from '../domain/sku.vo';

@Injectable()
export class PrismaProductRepository implements ProductRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Product | null> {
    const row = await this.prisma.product.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async findBySku(sku: Sku): Promise<Product | null> {
    const row = await this.prisma.product.findUnique({ where: { sku: sku.value } });
    return row ? this.toDomain(row) : null;
  }

  async findPaginated(params: {
    page: number;
    limit: number;
    category?: Category;
  }): Promise<Paginated<Product>> {
    const where = params.category ? { category: params.category.name } : {};
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        skip: (params.page - 1) * params.limit,
        take: params.limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.product.count({ where }),
    ]);
    return {
      data: rows.map((r) => this.toDomain(r)),
      total,
      page: params.page,
      limit: params.limit,
    };
  }

  async save(product: Product): Promise<void> {
    await this.prisma.product.upsert({
      where: { id: product.id },
      update: {
        priceAmount: product.price.amount,
        priceCurrency: product.price.currency,
        stock: product.stock,
        name: product.name,
        description: product.description,
        category: product.category.name,
      },
      create: {
        id: product.id,
        sku: product.sku.value,
        name: product.name,
        description: product.description,
        priceAmount: product.price.amount,
        priceCurrency: product.price.currency,
        category: product.category.name,
        stock: product.stock,
        createdAt: product.createdAt,
      },
    });
  }

  private toDomain(row: {
    id: string; sku: string; name: string; description: string;
    priceAmount: number; priceCurrency: string; category: string;
    stock: number; createdAt: Date;
  }): Product {
    return Product.rehydrate({
      id: row.id,
      sku: new Sku(row.sku),
      name: row.name,
      description: row.description,
      price: Money.of(row.priceAmount, row.priceCurrency),
      category: new Category(row.category),
      stock: row.stock,
      createdAt: row.createdAt,
    });
  }
}
