import { DynamicModule, Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { REDIS_SUBSCRIBER, RedisEventSubscriber } from './redis-event-subscriber';

@Global()
@Module({})
export class RedisEventSubscriberModule {
  static forRoot(): DynamicModule {
    return {
      module: RedisEventSubscriberModule,
      imports: [ConfigModule],
      providers: [
        {
          provide: REDIS_SUBSCRIBER,
          inject: [ConfigService],
          useFactory: (c: ConfigService) =>
            new Redis({
              host: c.get('REDIS_HOST') ?? 'localhost',
              port: Number(c.get('REDIS_PORT') ?? 6379),
            }),
        },
        RedisEventSubscriber,
      ],
      exports: [RedisEventSubscriber],
    };
  }
}
