import { NestFactory } from '@nestjs/core';
import type { INestApplicationContext } from '@nestjs/common';
import { AppModule } from '../app.module.js';
import { loadConfig } from '../config.js';

/** A problem with a plain explanation, shown without a stack trace. */
export class SetupError extends Error {}

/** Runs a command with the application's own services, then shuts them down. */
export async function withApp(command: (app: INestApplicationContext) => Promise<void>): Promise<void> {
  try {
    loadConfig();
    const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
    try {
      await command(app);
    } finally {
      await app.close();
    }
  } catch (error) {
    const reason = explain(error);
    if (!reason) throw error;
    console.error(`\n${reason}\n`);
    process.exitCode = 1;
  }
}

/** Says what to do about the usual set-up mistakes. Anything else keeps its full error. */
function explain(error: unknown): string | undefined {
  if (!(error instanceof Error)) return undefined;
  if (error instanceof SetupError) return error.message;
  if (error.message.startsWith('Invalid environment configuration'))
    return `${error.message}\nOn your own computer these settings are in apps/api/.env. To fill in blank secrets, run: pnpm setup:env`;
  const { meta } = error as { meta?: { driverAdapterError?: { cause?: { kind?: string } } } };
  switch (meta?.driverAdapterError?.cause?.kind) {
    case 'DatabaseNotReachable':
      return 'The database in DATABASE_URL does not answer. On your own computer, start it with: docker compose up -d';
    case 'AuthenticationFailed':
      return 'The database refused the user name or password in DATABASE_URL.';
    case 'DatabaseDoesNotExist':
    case 'TableDoesNotExist':
    case 'ColumnNotFound':
      return 'The database tables are missing or out of date. Run this first: pnpm db:deploy';
    default:
      return undefined;
  }
}
