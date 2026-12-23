import { Controller, Get, Inject } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  HealthIndicatorService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import type { Redis } from 'ioredis';
import { REDIS } from '../redis/redis.module';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly database: TypeOrmHealthIndicator,
    private readonly indicators: HealthIndicatorService,
    @Inject(REDIS) private readonly redis: Redis | null,
  ) {}

  /** 200 khi Postgres và Redis (nếu có cấu hình) trả lời, ngược lại 503. */
  @Get()
  @HealthCheck()
  check() {
    const { redis } = this;
    return this.health.check([
      () => this.database.pingCheck('postgres', { timeout: 2000 }),
      ...(redis ? [() => this.pingRedis(redis)] : []),
    ]);
  }

  private async pingRedis(redis: Redis) {
    const indicator = this.indicators.check('redis');
    try {
      await redis.ping();
      return indicator.up();
    } catch {
      return indicator.down();
    }
  }
}
