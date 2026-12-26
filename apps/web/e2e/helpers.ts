import AxeBuilder from '@axe-core/playwright';
import { type Browser, expect, type Page } from '@playwright/test';
import pg from 'pg';

export const PASSWORD = 'sample-password-1';
export const PNG = {
  name: 'proof.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  ),
};

export async function query<T>(text: string, values: unknown[] = []): Promise<T[]> {
  const client = new pg.Client({ connectionString: process.env.E2E_DATABASE_URL });
  await client.connect();
  try {
    return (await client.query(text, values)).rows as T[];
  } finally {
    await client.end();
  }
}

/** Reads the newest message to an address from the outbox and returns the link in it. */
export async function linkFor(email: string, containing: string): Promise<string> {
  let link: string | undefined;
  await expect(async () => {
    const rows = await query<{ body: string }>(
      'SELECT body FROM email_outbox WHERE "to" = $1 AND body LIKE $2 ORDER BY "createdAt" DESC LIMIT 1',
      [email, `%${containing}%`],
    );
    link = rows[0]?.body.match(/https?:\/\/\S+/g)?.find((url) => url.includes(containing));
    expect(link).toBeTruthy();
  }).toPass({ timeout: 10_000 });
  return link!;
}

export async function signIn(page: Page, email: string, password = PASSWORD): Promise<void> {
  await page.goto('/sign-in');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => url.pathname !== '/sign-in');
}

/** A separate person with their own browser session. */
export async function person(browser: Browser, email?: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  if (email) await signIn(page, email);
  return page;
}

/** Fills in the sign-up form, confirms the email address and signs in. */
export async function signUp(
  page: Page,
  role: 'Athlete' | 'Scout or recruiter' | 'Parent or guardian',
  name: string,
  email: string,
): Promise<void> {
  await page.goto('/sign-up');
  await page.getByRole('radio', { name: role }).check();
  await page.getByLabel('Your full name').fill(name);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('checkbox', { name: /I accept the terms/ }).check();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Check your email')).toBeVisible();
  await page.goto(await linkFor(email, 'verify-email'));
  const confirm = page.getByRole('button', { name: /confirm/i });
  if (await confirm.isVisible()) await confirm.click();
  await expect(page.getByText('Your email is confirmed')).toBeVisible();
  await signIn(page, email);
}

export function yearsAgo(years: number): string {
  const date = new Date();
  date.setUTCFullYear(date.getUTCFullYear() - years);
  date.setUTCDate(date.getUTCDate() - 40);
  return date.toISOString().slice(0, 10);
}

/** Approves the newest open request about `subject`. */
export async function approve(admin: Page, kind: string, subject: string): Promise<void> {
  await admin.goto('/admin/verifications');
  await admin
    .getByRole('row')
    .filter({ hasText: subject })
    .getByRole('link', { name: kind, exact: true })
    .click();
  await admin.getByRole('radio', { name: 'Approve' }).check();
  await admin.getByLabel('Reason').selectOption({ label: 'Evidence confirmed' });
  await admin.getByRole('button', { name: 'Record decision' }).click();
  await expect(admin.getByText('Decision recorded')).toBeVisible();
}

export async function expectHealthy(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, `${page.url()} scrolls sideways`).toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    violations.map((violation) => `${violation.id}: ${violation.nodes[0]?.html}`),
    page.url(),
  ).toEqual([]);
}

/** Letters only, because long numbers in public text are refused as phone numbers. */
export const unique = () =>
  Array.from({ length: 7 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('');
