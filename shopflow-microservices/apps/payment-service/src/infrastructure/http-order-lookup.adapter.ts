import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { OrderLookupPort, OrderSnapshot } from '../application/order-lookup.port';

@Injectable()
export class HttpOrderLookupAdapter implements OrderLookupPort {
  private readonly baseUrl: string;
  constructor(private readonly http: HttpService, c: ConfigService) {
    this.baseUrl = c.getOrThrow<string>('ORDER_SERVICE_URL');
  }

  async getOrder(orderId: string): Promise<OrderSnapshot | null> {
    try {
      const res = await firstValueFrom(this.http.get(`${this.baseUrl}/internal/orders/${orderId}`));
      const d = res.data as { id: string; userId: string; status: string; totalAmount: number; currency: string };
      return { id: d.id, userId: d.userId, status: d.status, totalAmount: d.totalAmount, currency: d.currency };
    } catch (e) {
      if ((e as { response?: { status?: number } }).response?.status === 404) return null;
      throw e;
    }
  }
}
