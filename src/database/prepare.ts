import { DataSource } from 'typeorm';
import dataSource from './data-source';
import { seed } from './seed';

/** Chuẩn bị database cho máy dev: tạo nếu chưa có, chạy migration, seed. */
async function prepare() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Không chạy prepare trên production');
  }
  await createDatabase((dataSource.options as { url: string }).url);
  if (process.env.TEST_DATABASE_URL) {
    await createDatabase(process.env.TEST_DATABASE_URL);
  }

  await dataSource.initialize();
  try {
    for (const migration of await dataSource.runMigrations()) {
      console.log(`> Đã chạy migration ${migration.name}`);
    }
    await seed(dataSource);
  } finally {
    await dataSource.destroy();
  }
}

async function createDatabase(url: string) {
  const name = decodeURIComponent(new URL(url).pathname.slice(1));
  // Database "postgres" luôn có sẵn, dùng làm chỗ đứng để tạo database khác.
  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';
  const admin = new DataSource({ type: 'postgres', url: adminUrl.href });
  await admin.initialize();
  try {
    const existing = await admin.query<unknown[]>(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [name],
    );
    if (existing.length > 0) return;
    await admin.query(`CREATE DATABASE "${name.replaceAll('"', '""')}"`);
    console.log(`> Đã tạo database ${name}`);
  } finally {
    await admin.destroy();
  }
}

prepare().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
