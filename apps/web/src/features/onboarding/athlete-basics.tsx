'use client';

import { type ReferenceDto, SPORT_LABELS } from '@unboxtalent/shared';
import { ApiForm, Choices, Submit, TextField } from '@/components/ui/form';
import { LocationFields } from '@/features/manage/profile-forms';
import { toOptions } from '@/lib/format';

export function AthleteBasicsForm({ reference }: { reference: ReferenceDto }) {
  return (
    <ApiForm
      path="/athletes"
      body={(values) => ({
        displayName: values.displayName,
        dateOfBirth: values.dateOfBirth,
        sport: values.sport || undefined,
        countryId: values.countryId,
        regionId: values.regionId,
      })}
    >
      <Choices
        legend="Your sport"
        name="sport"
        options={toOptions(SPORT_LABELS)}
        columns="sm:grid-cols-2"
        hint={
          reference.policy.allowMultipleSports
            ? 'Pick your main one. You can add the other later.'
            : undefined
        }
      />
      <TextField
        name="displayName"
        label="Display name"
        hint="The name other people see. Your account name stays private."
        maxLength={60}
      />
      <TextField
        name="dateOfBirth"
        label="Date of birth"
        type="date"
        hint="We only ever show an age group. You cannot change this yourself later, so check it now."
        autoComplete="bday"
      />
      <LocationFields countries={reference.countries} />
      <Submit>Save and continue</Submit>
    </ApiForm>
  );
}
