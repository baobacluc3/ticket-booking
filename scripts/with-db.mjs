// Một lệnh lo hết phần chuẩn bị, chỉ cần Node.js:
//   node scripts/with-db.mjs dev                 chạy app
//   node scripts/with-db.mjs test <jest args>    chạy test
//   node scripts/with-db.mjs stop                tắt PostgreSQL đi kèm
// File này chạy trước khi có node_modules nên chỉ dùng thư viện có sẵn của Node.
import { spawn, spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { connect } from 'node:net';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
process.chdir(root);
const dataDir = path.join(root, '.data', 'postgres');
const logFile = path.join(root, '.data', 'postgres.log');
const [mode, ...args] = process.argv.slice(2);

function run(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, {
    stdio: 'inherit',
    ...options,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Lệnh lỗi (${result.status}): ${path.basename(command)}`);
  }
}

function installPackages() {
  const marker = 'node_modules/.package-lock.json';
  const upToDate =
    existsSync(marker) &&
    statSync(marker).mtimeMs >= statSync('package-lock.json').mtimeMs;
  if (upToDate) return;
  console.log('> Cài package (lần đầu mất vài phút)...');
  // Trên Windows npm là file .cmd nên phải chạy qua shell.
  run('npm install --no-audit --no-fund', [], { shell: true });
  utimesSync(marker, new Date(), new Date());
}

function isPortOpen(host, port) {
  return new Promise((resolve) => {
    const socket = connect({ host, port, timeout: 2000 });
    const finish = (open) => {
      socket.destroy();
      resolve(open);
    };
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
    socket.once('timeout', () => finish(false));
  });
}

async function postgresBinaries() {
  const platform = process.platform === 'win32' ? 'windows' : process.platform;
  return import(`@embedded-postgres/${platform}-${process.arch}`);
}

/** Đã có Postgres ở DATABASE_URL thì dùng luôn, chưa có thì bật bản đi kèm. */
async function startPostgres() {
  const url = new URL(process.env.DATABASE_URL);
  const port = Number(url.port || 5432);
  if (await isPortOpen(url.hostname, port)) return;
  if (!['localhost', '127.0.0.1'].includes(url.hostname)) {
    throw new Error(`Không kết nối được Postgres ở ${url.hostname}:${port}`);
  }

  const { initdb, pg_ctl } = await postgresBinaries();
  if (!existsSync(path.join(dataDir, 'PG_VERSION'))) {
    console.log('> Tạo PostgreSQL trong .data/ ...');
    mkdirSync(path.dirname(dataDir), { recursive: true });
    const passwordFile = path.join(root, '.data', 'pw.tmp');
    writeFileSync(passwordFile, decodeURIComponent(url.password));
    try {
      run(
        initdb,
        [
          '-D',
          dataDir,
          '-U',
          decodeURIComponent(url.username),
          `--pwfile=${passwordFile}`,
          '--auth=scram-sha-256',
          '--encoding=UTF8',
          '--locale=C',
        ],
        { stdio: ['ignore', 'ignore', 'inherit'] },
      );
    } finally {
      rmSync(passwordFile, { force: true });
    }
  }

  console.log(`> Bật PostgreSQL ở cổng ${port}...`);
  try {
    // stdio 'ignore': Postgres chạy nền, không được giữ terminal này.
    run(
      pg_ctl,
      [
        'start',
        '-w',
        '-D',
        dataDir,
        '-l',
        logFile,
        '-o',
        `-p ${port} -h 127.0.0.1`,
      ],
      { stdio: 'ignore' },
    );
  } catch {
    throw new Error(`Không bật được PostgreSQL, xem lý do trong ${logFile}`);
  }
}

async function main() {
  if (mode === 'stop') {
    if (!existsSync(path.join(dataDir, 'postmaster.pid'))) {
      console.log('PostgreSQL đi kèm đang không chạy.');
      return;
    }
    const { pg_ctl } = await postgresBinaries();
    run(pg_ctl, ['stop', '-D', dataDir, '-m', 'fast']);
    return;
  }

  installPackages();
  if (!existsSync('.env')) copyFileSync('.env.example', '.env');
  process.loadEnvFile('.env');
  if (!process.env.TEST_DATABASE_URL) {
    const testUrl = new URL(process.env.DATABASE_URL);
    testUrl.pathname += '_test';
    process.env.TEST_DATABASE_URL = testUrl.href;
  }

  await startPostgres();
  run(process.execPath, ['-r', 'ts-node/register', 'src/database/prepare.ts'], {
    env: { ...process.env, TS_NODE_TRANSPILE_ONLY: 'true' },
  });

  const command =
    mode === 'test'
      ? ['node_modules/jest/bin/jest.js', ...args]
      : ['node_modules/@nestjs/cli/bin/nest.js', 'start', '--watch'];
  const child = spawn(process.execPath, command, { stdio: 'inherit' });
  // Ctrl+C được gửi cho cả hai tiến trình; đợi app tự dừng rồi mới thoát.
  process.on('SIGINT', () => {});
  process.on('SIGTERM', () => child.kill('SIGTERM'));
  child.on('exit', (code) => process.exit(code ?? 0));
}

main().catch((error) => {
  console.error(`\nLỗi: ${error.message}`);
  process.exit(1);
});
