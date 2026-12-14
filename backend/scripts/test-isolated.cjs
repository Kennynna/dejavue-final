const { spawnSync } = require('node:child_process');
const { readdirSync, mkdtempSync, rmSync, realpathSync } = require('node:fs');
const { join, dirname, basename } = require('node:path');
const { tmpdir } = require('node:os');
const { Pool } = require('pg');

async function main() {
  process.chdir(join(__dirname, '..'));
  const database = process.env.TEST_DATABASE_URL;
  if (!database || !new URL(database).pathname.endsWith('_test')) {
    throw new Error('Set TEST_DATABASE_URL to a dedicated disposable database ending in _test. The store database is never used.');
  }
  const schema = `catalog_test_${Date.now()}_${process.pid}`;
  const uploads = mkdtempSync(join(tmpdir(), 'dejavue-promotion-tests-'));
  const db = new Pool({ connectionString: database });
  let created = false;
  try {
    await db.query(`CREATE SCHEMA "${schema}"`);
    created = true;
    const isolatedDatabase = new URL(database);
    isolatedDatabase.searchParams.set('options', `-c search_path=${schema}`);
    const env = {
      ...process.env, NODE_ENV: 'test', DATABASE_URL: isolatedDatabase.href,
      JWT_SECRET: 'isolated-integration-test-secret-32-characters',
      ADMIN_LOGIN: 'integration-admin', ADMIN_PASSWORD: 'Integration-only-8xQ2!vR7',
      UPLOADS_DIR: uploads, FRONTEND_ORIGIN: 'http://localhost:5174',
    };
    const cli = require.resolve('tsx/cli');
    function run(args) {
      const result = spawnSync(process.execPath, [cli, ...args], { env, stdio: 'inherit' });
      if (result.status !== 0) throw new Error('Isolated test command failed');
    }
    run(['scripts/migrate.ts']);
    run(['scripts/seed.ts']);
    run(['scripts/set-admin.ts']);
    run(['--test', '--test-concurrency=1', ...readdirSync('test').filter(file => file.endsWith('.test.ts')).map(file => 'test/' + file)]);
  } finally {
    try {
      // Only this run's generated schema in the explicit disposable test DB.
      if (created) {
        if (!/^catalog_test_\d+_\d+$/.test(schema)) throw new Error('Unexpected test schema');
        await db.query(`DROP SCHEMA "${schema}" CASCADE`);
      }
    } finally {
      await db.end();
      if (dirname(realpathSync(uploads)) !== realpathSync(tmpdir()) || !basename(uploads).startsWith('dejavue-promotion-tests-')) throw new Error('Unexpected test directory');
      rmSync(uploads, { recursive: true, force: true });
    }
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
