import { expect, test } from '@playwright/test';
import { approve, linkFor, person, signUp, unique, yearsAgo } from './helpers';

test('an under-age player stays hidden until a guardian agrees, and the guardian answers scouts', async ({
  page,
  browser,
}) => {
  const stamp = unique();
  const name = `Young Test ${stamp}`;
  const guardianEmail = `parent${stamp}@example.com`;
  await signUp(page, 'Athlete', 'Young Example', `young${stamp}@example.com`);
  await page.getByRole('radio', { name: 'Football' }).check();
  await page.getByLabel('Display name').fill(name);
  await page.getByLabel('Date of birth').fill(yearsAgo(15));
  await page.getByLabel('Country').selectOption({ label: 'Nigeria' });
  await page.getByLabel('State or region').selectOption({ label: 'Lagos' });
  await page.getByRole('button', { name: 'Save and continue' }).click();
  await page.getByLabel('Main position').selectOption({ label: 'Striker' });
  await page.getByRole('radio', { name: 'Right', exact: true }).check();
  await page.getByRole('button', { name: 'Save and continue' }).click();

  await expect(page.getByRole('heading', { name: 'Who is your parent or guardian?' })).toBeVisible();
  await page.getByLabel('Guardian’s full name').fill('Parent Example');
  await page.getByLabel('Guardian’s email').fill(guardianEmail);
  await page.getByLabel('Who are they to you?').selectOption({ label: 'Parent' });
  await page.getByRole('button', { name: 'Send invitation' }).click();
  await page.waitForURL('**/athlete');
  await expect(page.getByText('Waiting for guardian').first()).toBeVisible();
  await page.goto('/athlete/profile');
  await page.getByLabel('Short biography').fill('Striker in my second season.');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Profile saved')).toBeVisible();
  await page.goto('/athlete');
  await expect(page.getByRole('button', { name: 'Submit for review' })).toHaveCount(0);

  const invitation = await linkFor(guardianEmail, '/guardian/invitation');
  await page.goto(invitation);
  await expect(
    page.getByRole('heading', { name: 'Use the invited email address' }),
    'the player cannot consent for themselves',
  ).toBeVisible();

  const guardian = await person(browser);
  await signUp(guardian, 'Parent or guardian', 'Parent Example', guardianEmail);
  await guardian.goto(invitation);
  await expect(guardian.getByRole('heading', { name: `${name} needs your consent` })).toBeVisible();
  await guardian.getByRole('button', { name: 'Give consent' }).click();
  await expect(guardian.getByText(/Confirm that you have legal responsibility/).first()).toBeVisible();
  await guardian.getByRole('checkbox', { name: /I have legal responsibility/ }).check();
  await guardian.getByRole('checkbox', { name: /I agree to this sports profile/ }).check();
  await guardian.getByRole('checkbox', { name: /Allow verified scouts to ask/ }).check();
  await guardian.getByRole('button', { name: 'Give consent' }).click();
  await guardian.waitForURL('**/guardian');
  await guardian.getByRole('link', { name: 'Open profile' }).click();
  await guardian.getByRole('button', { name: 'Submit for review' }).click();
  await expect(guardian.getByText('In review', { exact: true })).toBeVisible();

  const admin = await person(browser, 'admin@example.com');
  await approve(admin, 'Profile publication', name);

  const visitor = await person(browser);
  await visitor.goto(`/discover?q=${encodeURIComponent(name)}`);
  await expect(
    visitor.getByText('No players match'),
    'minors are not public without permission',
  ).toBeVisible();

  const scout = await person(browser, 'scout@example.com');
  await scout.goto(`/scout/discover?q=${encodeURIComponent(name)}`);
  await scout.getByRole('link', { name }).click();
  await scout.getByRole('button', { name: 'Request contact' }).click();
  const dialog = scout.getByRole('dialog');
  await expect(dialog.getByText(/goes to their parent or guardian/)).toBeVisible();
  await dialog.getByLabel('Purpose').selectOption({ label: 'Discuss a trial' });
  await dialog
    .getByLabel('Message')
    .fill('We run an under-17 assessment day next month and would like to invite this player.');
  await dialog.getByRole('button', { name: 'Send request' }).click();
  await expect(scout.getByText(/request waiting for an answer/)).toBeVisible();

  await page.goto('/athlete/requests');
  await expect(
    page.getByText('No requests yet'),
    'the player does not see it before the guardian decides',
  ).toBeVisible();

  await guardian.goto('/guardian/requests');
  await guardian.getByRole('button', { name: 'Approve' }).click();
  await guardian.getByRole('checkbox', { name: /Share my email address/ }).check();
  await guardian.getByRole('button', { name: 'Approve request' }).click();
  await expect(guardian.getByRole('link', { name: 'scout@example.com' })).toBeVisible();

  await scout.goto('/scout/requests');
  await expect(scout.getByRole('link', { name: guardianEmail })).toBeVisible();
  await page.goto('/athlete/requests');
  await expect(page.getByText('Your guardian is handling this contact.')).toBeVisible();
  await expect(page.getByText('scout@example.com')).toHaveCount(0);

  await guardian.goto('/guardian');
  await guardian.getByRole('link', { name: 'Consent and privacy' }).click();
  await guardian.getByRole('button', { name: 'Withdraw consent' }).click();
  await guardian.getByRole('alertdialog').getByRole('button', { name: 'Withdraw consent' }).click();
  await guardian.waitForURL('**/guardian');
  await scout.goto(`/scout/discover?q=${encodeURIComponent(name)}`);
  await expect(scout.getByText('No players match')).toBeVisible();
});
