import { Global, Inject, Logger, Module } from '@nestjs/common';
import type { OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import type { Env } from '../config/env';

export const REDIS = Symbol('REDIS');

@Global()
@Module({
  providers: [
    {
      provide: REDIS,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): Redis | null => {
        const logger = new Logger('Redis');
        const url = config.get('REDIS_URL', { infer: true });
        if (!url) {
          logger.warn('Không có REDIS_URL, app chạy không cần Redis');
          return null;
        }
        // Redis chết thì lệnh báo lỗi sớm thay vì treo request.
        const redis = new Redis(url, {
          maxRetriesPerRequest: 1,
          connectTimeout: 2000,
        });
        // Không có listener này thì ioredis in lỗi ra console không định dạng.
        redis.on('error', (error) => logger.error(error.message));
        return redis;
      },
    },
  ],
  exports: [REDIS],
})
export class RedisModule implements OnApplicationShutdown {
  constructor(@Inject(REDIS) private readonly redis: Redis | null) {}

  onApplicationShutdown() {
    this.redis?.disconnect();
  }
}
