import type { AthleteCardDto } from '@unboxtalent/shared';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { AthleteCard, verificationText } from './athlete-card';

afterEach(cleanup);
const card: AthleteCardDto = {
  publicId: 'UT-TEST0001',
  displayName: 'Ada Example',
  sport: 'football',
  ageBand: 'U20',
  position: null,
  country: 'Nigeria',
  region: null,
  team: null,
  photoUrl: null,
  hasVideo: false,
  verification: { identity: false, verifiedCareerRecords: 0, verifiedStatistics: 0 },
  isSample: true,
  updatedAt: '2026-12-01T00:00:00.000Z',
};

test('badges name exactly what was checked and never claim more', () => {
  expect(verificationText({ identity: true, verifiedCareerRecords: 2, verifiedStatistics: 0 })).toEqual([
    'Identity verified',
    '2 teams verified',
  ]);
  expect(verificationText(card.verification)).toEqual([]);
});

test('missing details are stated, not invented, and samples are labelled', () => {
  render(<AthleteCard athlete={card} />);
  expect(screen.getByText('Position not given')).toBeTruthy();
  expect(screen.getByText('Self-reported')).toBeTruthy();
  expect(screen.getByText('Sample profile')).toBeTruthy();
  expect(screen.queryByText('Video')).toBeNull();
});
