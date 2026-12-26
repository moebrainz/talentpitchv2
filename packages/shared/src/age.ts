import { AGE_BAND_RANGES, AGE_BANDS, type AgeBand } from './constants.js';

/** Whole years between a date of birth and `at`, using UTC calendar dates. */
export function ageInYears(dateOfBirth: Date, at: Date = new Date()): number {
  const years = at.getUTCFullYear() - dateOfBirth.getUTCFullYear();
  const beforeBirthday =
    at.getUTCMonth() < dateOfBirth.getUTCMonth() ||
    (at.getUTCMonth() === dateOfBirth.getUTCMonth() && at.getUTCDate() < dateOfBirth.getUTCDate());
  return beforeBirthday ? years - 1 : years;
}

export function ageBandOf(dateOfBirth: Date, at: Date = new Date()): AgeBand {
  const age = ageInYears(dateOfBirth, at);
  return AGE_BANDS.find((band) => age <= AGE_BAND_RANGES[band].max) ?? 'SENIOR';
}

/** The latest date of birth of somebody who is at least `years` old at `at`. */
export function latestBirthDateForAge(years: number, at: Date = new Date()): Date {
  const date = new Date(Date.UTC(at.getUTCFullYear() - years, at.getUTCMonth(), at.getUTCDate()));
  // 29 February in a non-leap year rolls to 1 March; ageInYears treats 1 March as the birthday too.
  return date;
}

/** Birth-date range (exclusive lower bound, inclusive upper bound) covered by an age band. */
export function birthDateRange(band: AgeBand, at: Date = new Date()): { after: Date; onOrBefore: Date } {
  const { min, max } = AGE_BAND_RANGES[band];
  return { after: latestBirthDateForAge(max + 1, at), onOrBefore: latestBirthDateForAge(min, at) };
}
