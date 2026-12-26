'use client';

import {
  type CountryDto,
  HANDS,
  type ManagedAthleteDto,
  SIDE_LABELS,
  type SportId,
  SPORT_LABELS,
  type SportProfileDto,
  type SportReferenceDto,
} from '@unboxtalent/shared';
import { type ReactNode, useState } from 'react';
import { ApiForm, Choices, SelectField, Submit, TextArea, TextField } from '@/components/ui/form';
import { toOptions } from '@/lib/format';

export const refs = (items: { id: string; name: string }[]) =>
  items.map(({ id, name }) => ({ value: id, label: name }));

export function LocationFields({
  countries,
  countryId,
  regionId,
}: {
  countries: CountryDto[];
  countryId?: string;
  regionId?: string | null;
}) {
  const [country, setCountry] = useState(countryId ?? countries[0]?.id ?? '');
  const regions = countries.find((entry) => entry.id === country)?.regions ?? [];
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <SelectField
        name="countryId"
        label="Country"
        options={refs(countries)}
        value={country}
        onChange={(event) => setCountry(event.target.value)}
        placeholder={null}
      />
      {regions.length > 0 && (
        <SelectField
          key={country}
          name="regionId"
          label="State or region"
          options={refs(regions)}
          defaultValue={regionId ?? ''}
        />
      )}
    </div>
  );
}

export function BasicsForm({
  athlete,
  athleteRef,
  countries,
}: {
  athlete: ManagedAthleteDto;
  athleteRef: string;
  countries: CountryDto[];
}) {
  return (
    <ApiForm
      method="PATCH"
      path={`/athletes/${athleteRef}`}
      success="Profile saved"
      body={(values) => ({
        displayName: values.displayName,
        bio: values.bio,
        countryId: values.countryId,
        regionId: values.regionId ?? null,
        city: values.city,
        ...(values.primarySport && { primarySport: values.primarySport }),
      })}
    >
      <TextField
        name="displayName"
        label="Display name"
        hint="The name other people see"
        defaultValue={athlete.displayName}
        maxLength={60}
      />
      <TextArea
        name="bio"
        label="Short biography"
        hint="How you play and what you are working towards. Leave out phone numbers, links and school names."
        defaultValue={athlete.bio ?? ''}
        maxLength={800}
      />
      <LocationFields countries={countries} countryId={athlete.countryId} regionId={athlete.regionId} />
      <TextField
        name="city"
        label="City or town"
        optional
        hint={
          athlete.isMinor
            ? 'Never shown to other people, because you are under age.'
            : 'Hidden unless you choose to show it on the privacy page.'
        }
        defaultValue={athlete.city ?? ''}
        maxLength={80}
      />
      {athlete.sports.length > 1 && (
        <SelectField
          name="primarySport"
          label="Main sport"
          options={athlete.sports.map(({ sport }) => ({ value: sport, label: SPORT_LABELS[sport] }))}
          defaultValue={athlete.sports.find((entry) => entry.isPrimary)?.sport}
          placeholder={null}
        />
      )}
      <Submit>Save profile</Submit>
    </ApiForm>
  );
}

const numberField = { type: 'number', inputMode: 'numeric' } as const;

/** Each sport has its own fields. Nothing from one ever appears in, or is sent with, the other. */
export function SportForm({
  sport,
  reference,
  profile,
  athleteRef,
  onDone,
  submitLabel = 'Save playing details',
  extra,
}: {
  sport: SportId;
  reference: SportReferenceDto;
  profile?: SportProfileDto;
  athleteRef: string;
  onDone?: () => void;
  submitLabel?: string;
  extra?: ReactNode;
}) {
  const [primary, setPrimary] = useState(profile?.primaryPosition?.id ?? '');
  const football = sport === 'football';
  return (
    <ApiForm
      method="PUT"
      path={`/athletes/${athleteRef}/${sport}-profile`}
      success="Playing details saved"
      onDone={onDone}
      body={(values) => ({
        primaryPositionId: values.primaryPositionId,
        secondaryPositionIds: values
          .all('secondaryPositionIds')
          .filter((id) => id !== values.primaryPositionId),
        heightCm: values.heightCm,
        ...(football
          ? { preferredFoot: values.preferredFoot || undefined }
          : { shootingHand: values.shootingHand, wingspanCm: values.wingspanCm }),
      })}
    >
      <SelectField
        name="primaryPositionId"
        label="Main position"
        options={refs(reference.positions)}
        value={primary}
        onChange={(event) => setPrimary(event.target.value)}
      />
      <Choices
        key={primary}
        legend="Other positions (optional)"
        hint="Up to 3"
        name="secondaryPositionIds"
        multiple
        columns="xs:grid-cols-2 sm:grid-cols-3"
        options={refs(reference.positions.filter((position) => position.id !== primary))}
        defaultValue={profile?.secondaryPositions.map((position) => position.id)}
      />
      {football ? (
        <Choices
          legend="Preferred foot"
          name="preferredFoot"
          options={toOptions(SIDE_LABELS)}
          defaultValue={profile?.preferredFoot ?? undefined}
          columns="grid-cols-3"
        />
      ) : (
        <SelectField
          name="shootingHand"
          label="Shooting hand"
          optional
          options={HANDS.map((hand) => ({ value: hand, label: SIDE_LABELS[hand] }))}
          placeholder="Not given"
          defaultValue={profile?.shootingHand ?? ''}
        />
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="heightCm"
          label="Height in cm"
          optional
          {...numberField}
          defaultValue={profile?.heightCm ?? ''}
        />
        {!football && (
          <TextField
            name="wingspanCm"
            label="Wingspan in cm"
            optional
            {...numberField}
            defaultValue={profile?.wingspanCm ?? ''}
          />
        )}
      </div>
      <div className="flex flex-wrap gap-3">
        <Submit>{submitLabel}</Submit>
        {extra}
      </div>
    </ApiForm>
  );
}
