import { expect, test } from '@playwright/test';
import { expectHealthy, query, signIn } from './helpers';

const SIZES = { phone: { width: 360, height: 760 }, desktop: { width: 1280, height: 800 } };
const id = async (name: string) =>
  (await query<{ publicId: string }>('SELECT "publicId" FROM athletes WHERE "displayName" = $1', [name]))[0]!
    .publicId;

const VISITS: Record<string, { email?: string; paths: () => string[] | Promise<string[]> }> = {
  visitor: {
    paths: async () => [
      '/',
      '/football',
      '/basketball',
      '/discover',
      `/athletes/${await id('Tobi Sample-Ade')}`,
      '/how-it-works',
      '/about',
      '/help',
      '/safeguarding',
      '/privacy',
      '/terms',
      '/report',
      '/sign-in',
      '/sign-up',
      '/forgot-password',
    ],
  },
  player: {
    email: 'player@example.com',
    paths: () =>
      [
        '',
        '/profile',
        '/career',
        '/statistics',
        '/media',
        '/verification',
        '/requests',
        '/account',
        '/preview',
      ]
        .map((path) => `/athlete${path}`)
        .concat('/account', '/notifications'),
  },
  guardian: {
    email: 'guardian@example.com',
    paths: async () => {
      const base = `/guardian/athletes/${await id('Junior Sample-Eze')}`;
      return ['/guardian', '/guardian/requests', base, `${base}/privacy`, `${base}/statistics`];
    },
  },
  scout: {
    email: 'scout@example.com',
    paths: async () => {
      const [first, second] = await Promise.all([id('Tobi Sample-Ade'), id('Musa Sample-Bello')]);
      return [
        '',
        '/discover',
        '/shortlists',
        '/compare',
        `/compare?sport=football&ids=${first},${second}`,
        '/requests',
        '/notes',
        '/organisation',
      ]
        .map((path) => `/scout${path}`)
        .concat(`/athletes/${first}`);
    },
  },
  admin: {
    email: 'admin@example.com',
    paths: async () =>
      [
        '',
        '/users',
        '/athletes',
        `/athletes/${await id('Musa Sample-Bello')}`,
        '/verifications',
        '/media',
        '/reports',
        '/organisations',
        '/analytics',
        '/reference',
        '/reference?kind=metrics',
        '/audit-logs',
        '/settings',
      ].map((path) => `/admin${path}`),
  },
};

for (const [size, viewport] of Object.entries(SIZES)) {
  for (const [who, { email, paths }] of Object.entries(VISITS)) {
    test(`${who} pages load, fit and pass accessibility checks on ${size}`, async ({ page }) => {
      test.setTimeout(120_000);
      const problems: string[] = [];
      page.on('pageerror', (error) => problems.push(`${page.url()}: ${error.message}`));
      page.on(
        'console',
        (message) => message.type() === 'error' && problems.push(`${page.url()}: ${message.text()}`),
      );
      await page.setViewportSize(viewport);
      if (email) await signIn(page, email);
      for (const path of await paths()) {
        const response = await page.goto(path);
        expect(response?.status(), path).toBe(200);
        await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
        await expectHealthy(page);
      }
      expect(problems).toEqual([]);
    });
  }
}

test('dialogs trap focus, close with Escape and return focus', async ({ page }) => {
  await signIn(page, 'player@example.com');
  await page.goto('/athlete/career');
  const trigger = page.getByRole('button', { name: 'Add a team' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectHealthy(page);
  for (let press = 0; press < 25; press++) await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(trigger).toBeFocused();
});
