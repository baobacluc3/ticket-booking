import 'reflect-metadata';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { RedisContainer } from '@testcontainers/redis';
import { DataSource } from 'typeorm';
import { databaseOptions } from '../../src/database/database-options';

/** Mỗi lần chạy test có Postgres và Redis riêng, không đụng database dev. */
export default async function globalSetup() {
  const [postgres, redis] = await Promise.all([
    new PostgreSqlContainer('postgres:16-alpine').start(),
    new RedisContainer('redis:7-alpine').start(),
  ]);
  (globalThis as { stopContainers?: () => Promise<unknown> }).stopContainers =
    () => Promise.all([postgres.stop(), redis.stop()]);

  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = postgres.getConnectionUri();
  process.env.REDIS_URL = redis.getConnectionUrl();

  const dataSource = new DataSource(databaseOptions(process.env.DATABASE_URL));
  await dataSource.initialize();
  await dataSource.runMigrations();
  await dataSource.destroy();
}
