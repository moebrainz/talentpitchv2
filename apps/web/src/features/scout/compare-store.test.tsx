import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test } from 'vitest';
import { CompareBar, CompareToggle } from './compare-store';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

test('at most four players can be compared, and each sport has its own list', async () => {
  render(
    <>
      {['A', 'B', 'C', 'D', 'E'].map((id) => (
        <CompareToggle key={id} sport="football" publicId={id} name={id} />
      ))}
      <CompareBar sport="football" />
      <CompareBar sport="basketball" />
    </>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Compare A' }));
  expect(screen.queryByRole('link', { name: 'Compare' })).toBeNull();
  for (const id of ['B', 'C', 'D', 'E'])
    await userEvent.click(screen.getByRole('button', { name: `Compare ${id}` }));
  expect(screen.getByRole('button', { name: 'Compare E' }).getAttribute('aria-pressed')).toBe('false');
  expect(screen.getAllByRole('region')).toHaveLength(1);
  expect(screen.getByRole('link', { name: 'Compare' }).getAttribute('href')).toBe(
    '/scout/compare?sport=football&ids=A,B,C,D',
  );
  await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(screen.queryByRole('region')).toBeNull();
});
