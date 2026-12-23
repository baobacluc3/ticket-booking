import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { validateEnv } from '../config/env';
import { databaseOptions } from './database-options';

// CLI của TypeORM chạy ngoài Nest nên phải tự đọc .env.
if (existsSync('.env')) process.loadEnvFile('.env');

export default new DataSource(
  databaseOptions(validateEnv(process.env).DATABASE_URL),
);
