import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { validateEnv } from './config/env';
import type { Env } from './config/env';
import { databaseOptions } from './database/database-options';
import { HealthModule } from './health/health.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { EventsModule } from './modules/events/events.module';
import { RedisModule } from './redis/redis.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      // Test nhận cấu hình từ global-setup, không đọc .env của máy dev.
      ignoreEnvFile: process.env.NODE_ENV === 'test',
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        databaseOptions(config.get('DATABASE_URL', { infer: true })),
    }),
    RedisModule,
    HealthModule,
    EventsModule,
    BookingsModule,
  ],
})
export class AppModule {}
