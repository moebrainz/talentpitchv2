import { describe, expect, it } from 'vitest';
import {
  ageBandOf,
  ageInYears,
  basketballProfileSchema,
  birthDateRange,
  containsContactDetails,
  footballProfileSchema,
  parseVideoUrl,
  registerSchema,
  videoEmbedUrl,
} from './index.js';

const at = new Date('2026-12-26T10:00:00Z');
const day = (value: string) => new Date(`${value}T00:00:00Z`);

describe('age rules', () => {
  it('counts a birthday on the day itself', () => {
    expect(ageInYears(day('2008-12-26'), at)).toBe(18);
    expect(ageInYears(day('2008-12-27'), at)).toBe(17);
  });

  it('keeps bands and birth-date ranges consistent at every boundary', () => {
    for (const band of ['U15', 'U17', 'U20', 'U23'] as const) {
      const range = birthDateRange(band, at);
      expect(ageBandOf(range.onOrBefore, at)).toBe(band);
      expect(ageBandOf(range.after, at)).not.toBe(band);
      expect(ageBandOf(new Date(range.after.getTime() + 86_400_000), at)).toBe(band);
    }
  });
});

describe('contact detail detection', () => {
  it.each([
    'Call 0803 123 4567',
    '+234 (803) 123-4567',
    'ada@example.com',
    'ada (at) example.com',
    'see www.x.ng',
    'dm @ada_plays',
  ])('flags %s', (value) => expect(containsContactDetails(value)).toBe(true));
  it.each(['Scored 12 goals in 2024/2025', 'Winger, 178 cm, 2023-2024 season', 'Under-17 captain @ Lagos'])(
    'allows %s',
    (value) => expect(containsContactDetails(value)).toBe(false),
  );
});

describe('video links', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1', 'YOUTUBE', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ', 'YOUTUBE', 'dQw4w9WgXcQ'],
    ['https://m.youtube.com/shorts/dQw4w9WgXcQ', 'YOUTUBE', 'dQw4w9WgXcQ'],
    ['https://vimeo.com/123456789', 'VIMEO', '123456789'],
  ])('accepts %s', (url, provider, id) => expect(parseVideoUrl(url)).toEqual({ provider, id }));
  it.each([
    'javascript:alert(1)',
    'https://evil.com/watch?v=dQw4w9WgXcQ',
    'https://youtube.com.evil.com/embed/dQw4w9WgXcQ',
    'https://youtube.com/watch?v="><script>',
  ])('refuses %s', (url) => expect(parseVideoUrl(url)).toBeNull());
  it('embeds YouTube without tracking cookies', () =>
    expect(videoEmbedUrl({ provider: 'YOUTUBE', id: 'dQw4w9WgXcQ' })).toContain('youtube-nocookie.com'));
});

describe('schemas', () => {
  const a = '3f0f4a0e-6a52-4d38-9d0a-0a4b7f3f1a11';
  it('does not let anyone register as an administrator', () => {
    const base = { name: 'Ada Obi', email: 'ada@example.com', password: 'long-enough-pw', acceptTerms: true };
    expect(registerSchema.safeParse({ ...base, role: 'ADMIN' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, role: 'ATHLETE' }).success).toBe(true);
  });
  it('keeps football and basketball fields apart', () => {
    expect(
      footballProfileSchema.safeParse({
        primaryPositionId: a,
        preferredFoot: 'LEFT',
        heightCm: 180,
        wingspanCm: 190,
      }).success,
    ).toBe(false);
    expect(
      basketballProfileSchema.safeParse({ primaryPositionId: a, heightCm: 180, preferredFoot: 'LEFT' })
        .success,
    ).toBe(false);
  });
  it('refuses the same position twice', () =>
    expect(
      footballProfileSchema.safeParse({
        primaryPositionId: a,
        secondaryPositionIds: [a],
        preferredFoot: 'LEFT',
      }).success,
    ).toBe(false));
});
