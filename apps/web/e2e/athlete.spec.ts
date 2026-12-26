import { expect, test } from '@playwright/test';
import { approve, person, PNG, signUp, unique, yearsAgo } from './helpers';

test('a new footballer builds a profile, is reviewed and becomes discoverable', async ({ page, browser }) => {
  const name = `Kola Test ${unique()}`;
  await signUp(page, 'Athlete', 'Kolawole Example', `kola${Date.now()}@example.com`);

  await expect(page.getByRole('heading', { name: 'Create your profile' })).toBeVisible();
  await page.getByRole('radio', { name: 'Football' }).check();
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Save and continue' }).click();
  await expect(page.getByLabel('Date of birth')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel('Display name'), 'typed answers survive an error').toHaveValue(name);
  await page.getByLabel('Date of birth').fill(yearsAgo(20));
  await page.getByLabel('Country').selectOption({ label: 'Nigeria' });
  await page.getByLabel('State or region').selectOption({ label: 'Lagos' });
  await page.getByRole('button', { name: 'Save and continue' }).click();

  await expect(page.getByRole('heading', { name: 'How do you play?' })).toBeVisible();
  await expect(page.getByText('Shooting hand')).toHaveCount(0);
  await page.getByLabel('Main position').selectOption({ label: 'Left winger' });
  await page.getByRole('radio', { name: 'Left', exact: true }).check();
  await page.getByRole('button', { name: 'Save and continue' }).click();
  await page.waitForURL('**/athlete');

  await page.goto('/athlete/profile');
  await page.getByLabel('Short biography').fill('Call me on 0803 123 4567');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText(/cannot include phone numbers/).first()).toBeVisible();
  await page.getByLabel('Short biography').fill('Quick winger who likes to run at defenders.');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Profile saved')).toBeVisible();

  await page.goto('/athlete/statistics');
  await page.getByRole('button', { name: 'Add a season' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Season').selectOption({ index: 1 });
  await dialog.getByLabel('Competition').selectOption({ label: 'State football league' });
  await dialog.getByLabel('Team', { exact: true }).fill('Example Rovers');
  await dialog.getByLabel('Kind of team').selectOption({ label: 'Club' });
  await dialog.getByLabel('Appearances').fill('12');
  await dialog.getByLabel('Goals', { exact: true }).fill('5');
  await dialog.getByLabel('Where do these figures come from?').selectOption({ label: 'Match report' });
  await dialog.getByRole('button', { name: 'Save record' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading', { name: /State football league/ })).toBeVisible();

  await page.goto('/athlete/career');
  await page.getByRole('button', { name: 'Add a team' }).click();
  await dialog.getByLabel('Team', { exact: true }).fill('Example Rovers');
  await dialog.getByLabel('Kind of team').selectOption({ label: 'Club' });
  await dialog.getByLabel('From').fill('2025-08-01');
  await dialog.getByRole('button', { name: 'Save team' }).click();
  await expect(page.getByRole('heading', { name: 'Example Rovers' })).toBeVisible();

  await page.goto('/athlete/media');
  await page.getByRole('button', { name: 'Add a photo' }).click();
  await dialog.getByLabel('Photo', { exact: true }).setInputFiles(PNG);
  await dialog.getByRole('checkbox', { name: /I have the right to share/ }).check();
  await dialog.getByRole('button', { name: 'Upload photo' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('Awaiting review')).toBeVisible();
  await page.getByRole('button', { name: 'Add a video' }).click();
  await dialog.getByLabel('Video link').fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  await dialog.getByLabel('Title').fill('Two goals against Example City');
  await dialog.getByRole('checkbox', { name: /I have the right to share/ }).check();
  await dialog.getByRole('button', { name: 'Add video' }).click();
  await expect(page.getByText('Two goals against Example City')).toBeVisible();

  await page.goto('/athlete/verification');
  await page.getByLabel('What should we check?').selectOption({ label: 'My identity' });
  await page.getByLabel('Proof', { exact: true }).setInputFiles(PNG);
  await expect(page.getByText('proof.png')).toBeVisible();
  await page.getByRole('button', { name: 'Send for review' }).click();
  await expect(page.getByText('Athlete identity')).toBeVisible();

  await page.goto('/athlete/account');
  await page.getByRole('radio', { name: 'Anyone' }).check();
  await page.getByRole('button', { name: 'Save privacy settings' }).click();
  await expect(page.getByText('Privacy settings saved')).toBeVisible();

  await page.goto('/athlete');
  const visitor = await person(browser);
  await visitor.goto(`/discover?q=${encodeURIComponent(name)}`);
  await expect(visitor.getByText('No players match')).toBeVisible();
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page.getByText('In review', { exact: true })).toBeVisible();

  const admin = await person(browser, 'admin@example.com');
  await approve(admin, 'Athlete identity', name);
  await approve(admin, 'Profile publication', name);
  await admin.goto('/admin/media');
  await admin
    .getByRole('listitem')
    .filter({ hasText: 'Two goals against Example City' })
    .getByRole('button', { name: /^Approve/ })
    .click();
  await expect(admin.getByText('Two goals against Example City')).toBeHidden();

  await visitor.goto(`/discover?q=${encodeURIComponent(name)}`);
  await visitor.getByRole('link', { name }).click();
  await expect(visitor.getByRole('heading', { level: 1, name })).toBeVisible();
  await expect(visitor.getByText('Identity verified')).toBeVisible();
  await expect(visitor.getByText('Two goals against Example City').first()).toBeVisible();
  await expect(visitor.getByText('Self-reported').first(), 'statistics were not checked').toBeVisible();
  const profileUrl = visitor.url();

  await page.goto('/athlete');
  await page.getByRole('button', { name: 'Hide profile' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Hide profile' }).click();
  await expect(page.getByText('Deactivated', { exact: true })).toBeVisible();
  expect((await visitor.goto(profileUrl))?.status()).toBe(404);
});

test('sign-in pages keep people on this site and protect private areas', async ({ page }) => {
  await page.goto('/athlete/profile');
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fathlete%2Fprofile/);
  await page.goto('/sign-in?next=//evil.example');
  await page.getByLabel('Email').fill('player@example.com');
  await page.getByLabel('Password').fill('wrong-password-1');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert').first()).toBeVisible();
  await page.getByLabel('Password').fill('sample-password-1');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('http://localhost:3000/athlete');
  const response = await page.goto('/admin');
  expect(response?.status()).toBe(403);
  await page.goto('/athlete');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForURL('http://localhost:3000/');
  await page.goto('/athlete');
  await expect(page).toHaveURL(/sign-in/);
});
