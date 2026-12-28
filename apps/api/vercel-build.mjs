// Vercel's build step for the API: compiles it, then brings the database up to date. Safe to repeat.
import { spawn, spawnSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';

/** Vercel's loader has no support for require() of ES modules, so the check below runs without it too. */
const STRICT = '--no-experimental-require-module';
const CHECK_PORT = '4999';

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

if (!process.env.VERCEL)
  stop(
    'Vercel did not share its own settings. In the project, open Environment Variables, tick "Enable access to System Environment Variables", and redeploy.',
  );
if (!DATABASE_URL) stop('DATABASE_URL is missing. Connect a Postgres database to this Vercel project first.');
if (DEMO_PASSWORD && DEMO_PASSWORD.length < 10) stop('DEMO_PASSWORD needs at least 10 characters.');

run('pnpm', 'build:app');
run('pnpm', 'exec', 'prisma', 'migrate', 'deploy');
if (TEST_MODE === 'true' && DEMO_PASSWORD) run('node', 'dist/cli/seed-demo.js');
else run('node', 'dist/cli/seed.js');
run('node', 'bundle.mjs');
await checkStart();

/** Starts the finished API once, so that a mistake stops the build instead of the live site. */
async function checkStart() {
  const flags = process.allowedNodeEnvironmentFlags.has(STRICT) ? [STRICT] : [];
  const env = { ...process.env, NODE_ENV: 'production', PORT: CHECK_PORT, LOG_LEVEL: 'error' };

  // Vercel replaces listen() with its own, which never calls back. The file has to finish loading all the same.
  const load =
    "import { Server } from 'node:http'; Server.prototype.listen = function () { return this; };" +
    "await import('./dist/main.js'); process.exit(0);";
  const { status } = spawnSync(process.execPath, [...flags, '--input-type=module', '--eval', load], {
    stdio: ['ignore', 'ignore', 'inherit'],
    env,
    timeout: 30_000,
  });
  if (status !== 0) stop('The finished API does not finish loading the way Vercel starts it.');

  const server = spawn(process.execPath, [...flags, 'dist/main.js'], {
    stdio: ['ignore', 'ignore', 'inherit'],
    env,
  });
  let stopped = false;
  server.once('exit', () => (stopped = true));
  let ready = false;
  for (let tries = 0; tries < 60 && !ready && !stopped; tries++) {
    await wait(500);
    ready = await fetch(`http://127.0.0.1:${CHECK_PORT}/api/v1/health/ready`).then(
      (response) => response.ok,
      () => false,
    );
  }
  server.kill();
  if (!ready || stopped) stop('The finished API did not start. The reason is above.');
  console.log('The finished API starts and reaches the database.');
}
