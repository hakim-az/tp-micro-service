import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Redis } from 'ioredis';
import { EventName } from './event-names';

export const REDIS_SUBSCRIBER = Symbol('RedisSubscriber');

type Handler = (payload: unknown) => Promise<void> | void;

@Injectable()
export class RedisEventSubscriber implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisEventSubscriber.name);
  private readonly handlers = new Map<string, Handler[]>();

  constructor(@Inject(REDIS_SUBSCRIBER) private readonly redis: Redis) {}

  on<T>(event: EventName, handler: (payload: T) => Promise<void> | void) {
    const existing = this.handlers.get(event) ?? [];
    existing.push(handler as Handler);
    this.handlers.set(event, existing);
  }

  async onModuleInit() {
    const channels = [...this.handlers.keys()];
    if (channels.length === 0) return;
    await this.redis.subscribe(...channels);
    this.logger.log(`SUB channels: ${channels.join(', ')}`);
    this.redis.on('message', async (channel, raw) => {
      const list = this.handlers.get(channel) ?? [];
      this.logger.log(`RECV ${channel}`);
      for (const h of list) {
        try {
          await h(JSON.parse(raw));
        } catch (e) {
          this.logger.error(`handler failed for ${channel}: ${(e as Error).message}`);
        }
      }
    });
  }

  async onModuleDestroy() { await this.redis.quit().catch(() => undefined); }
}
