import { expect, test } from '@playwright/test';
import { approve, person, PNG, signUp, unique } from './helpers';

test('a scout is verified, then finds, saves, compares and contacts players', async ({ page, browser }) => {
  const stamp = unique();
  const name = `Test Scout ${stamp}`;
  await signUp(page, 'Scout or recruiter', name, `scout${stamp}@example.com`);
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('Job title').fill('Academy scout');
  await page.getByRole('checkbox', { name: 'Football' }).check();
  await page.getByLabel('Organisation name').fill(`Test Academy ${stamp}`);
  await page.getByLabel('Type').selectOption({ label: 'Academy' });
  await page.getByRole('button', { name: 'Save and continue' }).click();
  await expect(page.getByRole('heading', { name: 'Show us who you are' })).toBeVisible();
  await page.getByLabel('Your documents').setInputFiles(PNG);
  await expect(page.getByText('proof.png')).toBeVisible();
  await page.getByRole('button', { name: 'Send for review' }).click();
  await page.waitForURL('**/scout');
  await expect(page.getByText('We are checking your documents')).toBeVisible();
  await page.goto('/scout/discover');
  await expect(page, 'no scouting tools before verification').toHaveURL(/\/scout\/organisation/);

  const admin = await person(browser, 'admin@example.com');
  await approve(admin, 'Scout identity', name);
  await approve(admin, 'Organisation', `Test Academy ${stamp}`);

  await page.goto('/scout/discover');
  await page.getByRole('button', { name: 'Filters' }).click();
  await page.getByRole('checkbox', { name: 'Centre back' }).check();
  await page.getByLabel('Minimum height (cm)').fill('185');
  await page.getByRole('button', { name: 'Show players' }).click();
  await expect(page.getByText('1 player found')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Chidera Sample-Okeke' })).toBeVisible();
  await page.getByRole('button', { name: 'Compare Chidera Sample-Okeke' }).click();

  await page.goto('/scout/discover?q=Tobi');
  await page.getByRole('button', { name: 'Compare Tobi Sample-Ade' }).click();
  await page
    .getByRole('region', { name: 'Players to compare' })
    .getByRole('link', { name: 'Compare' })
    .click();
  await expect(page.getByRole('columnheader', { name: /Tobi Sample-Ade/ })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: /Chidera Sample-Okeke/ })).toBeVisible();
  await expect(page.getByRole('rowheader', { name: 'Preferred foot' })).toBeVisible();
  await expect(page.getByRole('rowheader', { name: 'Wingspan' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Save comparison' }).click();
  await page.getByRole('dialog').getByLabel('Name').fill('First look');
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('link', { name: 'First look' })).toBeVisible();

  await page.getByRole('link', { name: 'Tobi Sample-Ade' }).click();
  await page.getByRole('button', { name: 'Save Tobi Sample-Ade to a shortlist' }).click();
  await page.getByLabel('Name of the new shortlist').fill('Wingers');
  await page.getByRole('button', { name: 'Save player' }).click();
  await expect(page.getByText('Saved to your shortlist')).toBeVisible();
  await page.getByText('Notes (0)').click();
  await page.getByLabel('Evaluation note').fill('Good first touch. See again in January.');
  await page.getByRole('button', { name: 'Save note' }).click();
  await expect(page.getByText('Good first touch. See again in January.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Request contact' }).click();
  await page.getByLabel('Purpose').selectOption({ label: 'Arrange an assessment' });
  await page
    .getByLabel('Message')
    .fill('We watched your state league matches and would like to arrange an assessment.');
  await page.getByRole('button', { name: 'Send request' }).click();
  await expect(page.getByText(/request waiting for an answer/)).toBeVisible();

  const player = await person(browser, 'player@example.com');
  await player.goto('/athlete/requests');
  const request = player.getByRole('listitem').filter({ hasText: name });
  await request.getByRole('button', { name: 'Accept' }).click();
  await player.getByRole('checkbox', { name: /Share my email address/ }).check();
  await player.getByRole('button', { name: 'Accept request' }).click();
  await expect(request.getByText('Accepted')).toBeVisible();
  await page.goto('/scout/requests');
  await expect(page.getByRole('link', { name: 'player@example.com' })).toBeVisible();
  await page.goto('/scout/shortlists');
  await page.getByRole('link', { name: /Wingers/ }).click();
  await expect(page.getByRole('link', { name: 'Tobi Sample-Ade' })).toBeVisible();
});

test('basketball has its own filters, positions and profile fields', async ({ page }) => {
  await page.goto('/basketball');
  await page
    .getByRole('link', { name: /Point guard/ })
    .first()
    .click();
  await expect(page).toHaveURL(/sport=basketball/);
  await expect(page.getByRole('link', { name: 'Zainab Sample-Lawal' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Goalkeeper' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Zainab Sample-Lawal' }).click();
  await expect(page.getByText('Wingspan')).toBeVisible();
  await expect(page.getByText('Three-point').first()).toBeVisible();
  await expect(page.getByText('Preferred foot')).toHaveCount(0);
});
