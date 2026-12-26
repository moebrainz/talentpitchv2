'use client';

import {
  AGE_BAND_LABELS,
  COMPETITION_LEVEL_LABELS,
  type CountryDto,
  DISCOVERY_SORT_LABELS,
  SIDE_LABELS,
  type SportReferenceDto,
} from '@unboxtalent/shared';
import { Search, SlidersHorizontal } from 'lucide-react';
import Form from 'next/form';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { SelectField, TextField } from '@/components/ui/form';
import { cn, toOptions } from '@/lib/format';

type Params = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? '';
const many = (value: string | string[] | undefined) =>
  [value ?? []].flat().flatMap((entry) => entry.split(','));

function Checks({
  legend,
  name,
  options,
  selected,
}: {
  legend: string;
  name: string;
  options: { value: string; label: string }[];
  selected: string[];
}) {
  return (
    <fieldset>
      <legend className="mb-1 font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-10 items-center gap-2 rounded-control border border-field px-3 has-checked:border-pitch-700 has-checked:bg-pitch-50"
          >
            <input
              type="checkbox"
              name={name}
              value={option.value}
              defaultChecked={selected.includes(option.value)}
              className="size-4 accent-pitch-700"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A plain GET form, so searches can be shared, bookmarked and used before scripts have loaded. */
export function DiscoveryFilters({
  path,
  sport,
  countries,
  params,
  scout,
}: {
  path: string;
  sport: SportReferenceDto;
  countries: CountryDto[];
  params: Params;
  scout?: boolean;
}) {
  const [country, setCountry] = useState(one(params.country));
  const [open, setOpen] = useState(false);
  const regions = countries.find((entry) => entry.id === country)?.regions ?? [];
  const used = Object.entries(params).filter(
    ([key, value]) => value && !['sport', 'q', 'page', 'sort'].includes(key),
  ).length;
  const football = sport.id === 'football';
  return (
    <Form action={path} className="rounded-card border border-line bg-white p-4 sm:p-5">
      <input type="hidden" name="sport" value={sport.id} />
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_14rem_auto]">
        <TextField
          name="q"
          label="Name or profile ID"
          type="search"
          defaultValue={one(params.q)}
          optional={false}
          required={false}
        />
        <SelectField
          name="sort"
          label="Sort by"
          options={toOptions(DISCOVERY_SORT_LABELS)}
          placeholder={null}
          defaultValue={one(params.sort) || 'updated'}
          required={false}
        />
        <Button type="submit">
          <Search aria-hidden /> Search
        </Button>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className={cn('mt-3 -ml-3.5', !scout && 'lg:hidden')}
        aria-expanded={open}
        aria-controls="filters"
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal aria-hidden /> {open ? 'Hide filters' : `Filters${used ? ` (${used} on)` : ''}`}
      </Button>
      <div
        id="filters"
        className={cn(
          'mt-4 space-y-5 border-t border-line pt-5',
          !open && (scout ? 'hidden' : 'max-lg:hidden'),
        )}
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SelectField
            name="country"
            label="Country"
            placeholder="Any"
            options={countries.map(({ id, name }) => ({ value: id, label: name }))}
            value={country}
            onChange={(event) => setCountry(event.target.value)}
            required={false}
          />
          <SelectField
            key={country}
            name="region"
            label="State or region"
            placeholder={regions.length ? 'Any' : 'Choose a country first'}
            disabled={!regions.length}
            options={regions.map(({ id, name }) => ({ value: id, label: name }))}
            defaultValue={one(params.region)}
            required={false}
          />
          {scout && (
            <>
              {football ? (
                <SelectField
                  name="foot"
                  label="Preferred foot"
                  placeholder="Any"
                  options={toOptions(SIDE_LABELS)}
                  defaultValue={one(params.foot)}
                  required={false}
                />
              ) : (
                <SelectField
                  name="hand"
                  label="Shooting hand"
                  placeholder="Any"
                  options={toOptions({ LEFT: 'Left', RIGHT: 'Right' })}
                  defaultValue={one(params.hand)}
                  required={false}
                />
              )}
              <TextField
                name="team"
                label="Current team or academy"
                defaultValue={one(params.team)}
                required={false}
              />
              <TextField
                name="minHeight"
                label="Minimum height (cm)"
                type="number"
                inputMode="numeric"
                min={100}
                max={250}
                defaultValue={one(params.minHeight)}
                required={false}
              />
              <TextField
                name="maxHeight"
                label="Maximum height (cm)"
                type="number"
                inputMode="numeric"
                min={100}
                max={250}
                defaultValue={one(params.maxHeight)}
                required={false}
              />
              <SelectField
                name="metric"
                label="Statistic in one season"
                placeholder="Any"
                options={sport.metrics.map(({ key, name }) => ({ value: key, label: name }))}
                defaultValue={one(params.metric)}
                required={false}
              />
              <TextField
                name="metricMin"
                label="At least"
                type="number"
                inputMode="decimal"
                min={0}
                defaultValue={one(params.metricMin)}
                required={false}
              />
            </>
          )}
        </div>
        <Checks
          legend="Position"
          name="position"
          selected={many(params.position)}
          options={sport.positions.map(({ code, name }) => ({ value: code, label: name }))}
        />
        <Checks
          legend="Age group"
          name="ageBand"
          selected={many(params.ageBand)}
          options={toOptions(AGE_BAND_LABELS)}
        />
        {scout && (
          <>
            <Checks
              legend="Competition level"
              name="level"
              selected={many(params.level)}
              options={toOptions(COMPETITION_LEVEL_LABELS)}
            />
            <Checks
              legend="Has been verified"
              name="verified"
              selected={many(params.verified)}
              options={toOptions({
                ATHLETE_IDENTITY: 'Identity',
                TEAM_HISTORY: 'A team',
                STATISTICS: 'A season record',
              })}
            />
          </>
        )}
        <Checks
          legend="Media"
          name="hasVideo"
          selected={many(params.hasVideo)}
          options={[{ value: 'true', label: 'Has a highlight video' }]}
        />
        <div className="flex flex-wrap gap-3">
          <Button type="submit">Show players</Button>
          <Link
            href={`${path}?sport=${sport.id}`}
            className="grid min-h-11 place-items-center px-2 font-semibold text-pitch-700 underline underline-offset-4"
          >
            Clear all
          </Link>
        </div>
      </div>
    </Form>
  );
}
