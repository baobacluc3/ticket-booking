import { DataSource } from 'typeorm';
import dataSource from './data-source';

/** Tạo database dev và test nếu chưa có, để không cần biết dùng psql. */
async function createDatabases() {
  const urls = [
    (dataSource.options as { url: string }).url,
    process.env.TEST_DATABASE_URL,
  ].filter((url): url is string => !!url);

  for (const url of urls) {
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
      if (existing.length > 0) {
        console.log(`Đã có database ${name}, bỏ qua.`);
      } else {
        await admin.query(`CREATE DATABASE "${name.replaceAll('"', '""')}"`);
        console.log(`Đã tạo database ${name}.`);
      }
    } finally {
      await admin.destroy();
    }
  }
}

createDatabases().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
