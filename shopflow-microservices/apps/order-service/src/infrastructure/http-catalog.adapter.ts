import { HttpService } from '@nestjs/axios';
import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { ProductCatalogPort, ProductSnapshot } from '../application/product-catalog.port';

/**
 * HTTP adapter for the Catalog bounded context (product-service).
 * Replaces the in-process Prisma adapter used in the monolith (Phase 2).
 */
@Injectable()
export class HttpCatalogAdapter implements ProductCatalogPort {
  private readonly logger = new Logger(HttpCatalogAdapter.name);
  private readonly baseUrl: string;

  constructor(private readonly http: HttpService, config: ConfigService) {
    this.baseUrl = config.getOrThrow<string>('PRODUCT_SERVICE_URL');
  }

  async getSnapshot(productId: string): Promise<ProductSnapshot | null> {
    try {
      const res = await firstValueFrom(this.http.get(`${this.baseUrl}/api/products/${productId}`));
      const d = res.data as {
        id: string; name: string; price: number; currency: string; stock: number;
      };
      return {
        id: d.id,
        name: d.name,
        unitPriceAmount: d.price,
        unitPriceCurrency: d.currency,
        availableStock: d.stock,
      };
    } catch (e) {
      const status = (e as { response?: { status?: number } }).response?.status;
      if (status === 404) return null;
      throw e;
    }
  }

  async reserveStock(productId: string, quantity: number): Promise<void> {
    try {
      await firstValueFrom(
        this.http.post(`${this.baseUrl}/internal/stock/reserve`, { productId, quantity }),
      );
    } catch (e) {
      const resp = (e as { response?: { status?: number; data?: { message?: string } } }).response;
      if (resp?.status === 404) throw new NotFoundException(`Product not found: ${productId}`);
      throw new BadRequestException(resp?.data?.message ?? (e as Error).message);
    }
  }

  async releaseStock(productId: string, quantity: number): Promise<void> {
    try {
      await firstValueFrom(
        this.http.post(`${this.baseUrl}/internal/stock/release`, { productId, quantity }),
      );
    } catch (e) {
      this.logger.warn(`releaseStock failed for ${productId}: ${(e as Error).message}`);
    }
  }
}
