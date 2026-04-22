import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Redis } from 'ioredis';
import { EventName } from './event-names';

export const REDIS_PUBLISHER = Symbol('RedisPublisher');

@Injectable()
export class RedisEventBus implements OnModuleDestroy {
  private readonly logger = new Logger(RedisEventBus.name);
  constructor(@Inject(REDIS_PUBLISHER) private readonly redis: Redis) {}

  async publish<T>(event: EventName, payload: T): Promise<void> {
    const body = JSON.stringify(payload);
    await this.redis.publish(event, body);
    this.logger.log(`PUB ${event} ${body.substring(0, 120)}`);
  }

  async onModuleDestroy() { await this.redis.quit().catch(() => undefined); }
}
