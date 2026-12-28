import { createHash, createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import type { Paged } from '@unboxtalent/shared';

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Short, non-sequential, easy to read out. 30^8 values, backed by a unique constraint. */
export function publicId(prefix: 'UT' | 'SC'): string {
  let value = '';
  for (let i = 0; i < 8; i++) value += ALPHABET[randomInt(ALPHABET.length)];
  return `${prefix}-${value}`;
}

export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
export const hmac = (secret: string, value: string) =>
  createHmac('sha256', secret).update(value).digest('base64url');

/** Compares secrets without revealing, through timing, how much of a guess was right. */
export const sameText = (expected: string, given: string) =>
  timingSafeEqual(Buffer.from(sha256(expected)), Buffer.from(sha256(given)));

export const normalizeName = (value: string) =>
  value
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

export const isoDay = (date: Date) => date.toISOString().slice(0, 10);
export const parseDay = (value: string) => new Date(`${value}T00:00:00Z`);
export const today = () => parseDay(isoDay(new Date()));
export const daysFromNow = (days: number) => new Date(Date.now() + days * 86_400_000);

export const paged = <T>(items: T[], total: number, page: number, pageSize: number): Paged<T> => ({
  items,
  total,
  page,
  pageSize,
});
export const skipTake = (page: number, pageSize: number) => ({ skip: (page - 1) * pageSize, take: pageSize });
