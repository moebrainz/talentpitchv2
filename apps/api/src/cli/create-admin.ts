import 'reflect-metadata';
import { createInterface } from 'node:readline/promises';
import { AuditService } from '../platform/audit.service.js';
import { PrismaService } from '../prisma.js';
import { withApp } from './context.js';

/**
 * Makes an existing, email-confirmed account a super administrator. People sign up through the site first,
 * so no password is ever typed into a terminal or stored in a script.
 */
const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: pnpm admin:create <email of an existing account>');
  process.exit(1);
}

await withApp(async (app) => {
  const prisma = app.get(PrismaService);
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user?.emailVerified) {
    console.error('No confirmed account uses that email. Sign up on the site and confirm the email first.');
    process.exitCode = 1;
    return;
  }
  if (process.stdin.isTTY) {
    const prompt = createInterface({ input: process.stdin, output: process.stdout });
    const answer = await prompt.question(`Make ${user.name} <${email}> a super administrator? Type yes: `);
    prompt.close();
    if (answer.trim() !== 'yes') return;
  }
  await prisma.$transaction([
    prisma.userRole.upsert({
      where: { userId_role: { userId: user.id, role: 'ADMIN' } },
      create: { userId: user.id, role: 'ADMIN' },
      update: {},
    }),
    prisma.adminGrant.upsert({
      where: { userId_permission: { userId: user.id, permission: 'SUPER' } },
      create: { userId: user.id, permission: 'SUPER' },
      update: {},
    }),
  ]);
  await app.get(AuditService).log({
    actorId: null,
    action: 'user.permissions',
    entityType: 'User',
    entityId: user.id,
    metadata: { to: ['SUPER'], via: 'command line' },
  });
  console.log(`${email} is now a super administrator.`);
});
