// Vercel's build step for the API: compiles it, then brings the database up to date. Safe to repeat.
import { spawnSync } from 'node:child_process';

const { DATABASE_URL, TEST_MODE, DEMO_PASSWORD } = process.env;

function stop(message) {
  console.error(`\n${message}\nSee docs/VERCEL.md.\n`);
  process.exit(1);
}

function run(command, ...args) {
  // Windows can only start pnpm through a shell. Every argument here is fixed, so that is safe.
  const { status } = spawnSync(command, args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (status !== 0) process.exit(status ?? 1);
}

if (!DATABASE_URL) stop('DATABASE_URL is missing. Connect a Postgres database to this Vercel project first.');
if (DEMO_PASSWORD && DEMO_PASSWORD.length < 10) stop('DEMO_PASSWORD needs at least 10 characters.');

run('pnpm', 'build:app');
run('pnpm', 'exec', 'prisma', 'migrate', 'deploy');
if (TEST_MODE === 'true' && DEMO_PASSWORD) run('node', 'dist/cli/seed-demo.js');
else run('node', 'dist/cli/seed.js');
