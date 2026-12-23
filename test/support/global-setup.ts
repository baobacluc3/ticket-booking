import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { databaseOptions } from '../../src/database/database-options';
import { assertTestDatabase } from './test-database-url';

/**
 * Có TEST_DATABASE_URL thì dùng PostgreSQL cài sẵn trên máy (không cần Docker).
 * Không có thì bật Postgres và Redis riêng bằng Testcontainers.
 */
export default async function globalSetup() {
  if (existsSync('.env')) process.loadEnvFile('.env');
  process.env.NODE_ENV = 'test';

  const localUrl = process.env.TEST_DATABASE_URL;
  if (localUrl) {
    assertTestDatabase(localUrl);
    process.env.DATABASE_URL = localUrl;
  } else {
    await startContainers();
  }

  const dataSource = new DataSource(databaseOptions(process.env.DATABASE_URL!));
  await dataSource.initialize();
  try {
    if (localUrl) await dataSource.dropDatabase();
    await dataSource.runMigrations();
  } finally {
    await dataSource.destroy();
  }
}

async function startContainers() {
  const [{ PostgreSqlContainer }, { RedisContainer }] = await Promise.all([
    import('@testcontainers/postgresql'),
    import('@testcontainers/redis'),
  ]);
  const [postgres, redis] = await Promise.all([
    new PostgreSqlContainer('postgres:16-alpine').start(),
    new RedisContainer('redis:7-alpine').start(),
  ]);
  (globalThis as { stopContainers?: () => Promise<unknown> }).stopContainers =
    () => Promise.all([postgres.stop(), redis.stop()]);

  process.env.DATABASE_URL = postgres.getConnectionUri();
  process.env.REDIS_URL = redis.getConnectionUrl();
}
