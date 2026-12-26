import 'reflect-metadata';
import { PrismaService } from '../prisma.js';
import { withApp } from './context.js';
import { seedReference } from './seed-reference.js';

await withApp(async (app) => {
  await seedReference(app.get(PrismaService));
  console.log('Reference data is up to date.');
});
