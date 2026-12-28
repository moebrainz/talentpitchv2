// Rebuilds the end-to-end database from the real migrations and fills it with sample data. Runs in apps/api.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import pg from 'pg';

const url = new URL(process.env.DATABASE_URL);
const name = url.pathname.slice(1);
if (!name.endsWith('_e2e'))
  throw new Error(`Refusing to reset "${name}": the database name must end in _e2e`);
url.pathname = '/postgres';
const client = new pg.Client({ connectionString: url.toString() });
await client.connect();
await client.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
await client.query(`CREATE DATABASE "${name}"`);
await client.end();
// Started through Node, because Windows cannot start pnpm or prisma without a shell.
const prisma = createRequire(join(process.cwd(), 'package.json')).resolve('prisma/build/index.js');
execFileSync(process.execPath, [prisma, 'migrate', 'deploy'], { stdio: 'inherit' });
execFileSync(process.execPath, ['dist/cli/seed-demo.js'], { stdio: 'inherit' });
