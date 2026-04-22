import { DynamicModule, Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { REDIS_PUBLISHER, RedisEventBus } from './redis-event-bus';

@Global()
@Module({})
export class RedisEventBusModule {
  static forRoot(): DynamicModule {
    return {
      module: RedisEventBusModule,
      imports: [ConfigModule],
      providers: [
        {
          provide: REDIS_PUBLISHER,
          inject: [ConfigService],
          useFactory: (c: ConfigService) =>
            new Redis({
              host: c.get('REDIS_HOST') ?? 'localhost',
              port: Number(c.get('REDIS_PORT') ?? 6379),
            }),
        },
        RedisEventBus,
      ],
      exports: [RedisEventBus],
    };
  }
}
