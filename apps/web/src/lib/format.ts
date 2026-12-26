import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...values: ClassValue[]) => twMerge(clsx(values));

// Fixed locale and zone, so the server and the browser always print the same text.
const zone = 'Africa/Lagos';
const day = new Intl.DateTimeFormat('en-NG', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: zone,
});
const month = new Intl.DateTimeFormat('en-NG', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const time = new Intl.DateTimeFormat('en-NG', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: zone,
});

export const formatDate = (value: string) => day.format(new Date(value));
export const formatMonth = (value: string) => month.format(new Date(value));
export const formatDateTime = (value: string) => time.format(new Date(value));
export const formatRange = (start: string, end: string | null) =>
  `${formatMonth(start)} to ${end ? formatMonth(end) : 'now'}`;
export const formatStat = (value: number, type: string) =>
  type === 'PERCENT' ? `${value}%` : value.toLocaleString('en-NG');
export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString('en-NG')} ${count === 1 ? one : many}`;
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
/** Keeps only filled-in search parameters, ready to send to the API. */
export function toQuery(params: Record<string, string | string[] | number | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    const text = Array.isArray(value) ? value.join(',') : value;
    if (text !== undefined && text !== '') query.set(key, String(text));
  }
  const result = query.toString();
  return result ? `?${result}` : '';
}

export type Option = { value: string; label: string };
/** Turns a record of labels into choices for a form field. */
export const toOptions = (labels: Record<string, string>): Option[] =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));
