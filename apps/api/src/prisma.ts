import { Inject, Injectable, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { CONFIG, type Config } from './config.js';
import { Prisma, PrismaClient } from './generated/prisma/client.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(@Inject(CONFIG) config: Pick<Config, 'DATABASE_URL'>) {
    super({
      adapter: new PrismaPg({
        connectionString: config.DATABASE_URL,
        // Vercel runs many copies of the app at once, so each one may only hold a few connections.
        ...(process.env.VERCEL && { max: 5, idleTimeoutMillis: 5000 }),
      }),
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}

/** Either the client or an open transaction, so helpers can take part in the caller's transaction. */
export type Db = Prisma.TransactionClient;
