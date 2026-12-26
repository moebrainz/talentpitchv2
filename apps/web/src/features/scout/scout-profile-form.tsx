'use client';

import { type CountryDto, ORGANISATION_TYPE_LABELS, type ScoutDto, SPORT_LABELS } from '@unboxtalent/shared';
import { ApiForm, Choices, SelectField, Submit, TextArea, TextField } from '@/components/ui/form';
import { refs } from '@/features/manage/profile-forms';
import { EvidenceUpload } from '@/features/manage/uploads';
import { toOptions } from '@/lib/format';

export function ScoutProfileForm({
  scout,
  name,
  countries,
  submitLabel = 'Save details',
}: {
  scout: ScoutDto | null;
  name?: string;
  countries: CountryDto[];
  submitLabel?: string;
}) {
  const first = countries[0]?.id;
  return (
    <ApiForm
      method={scout ? 'PUT' : 'POST'}
      path="/scouts/profile"
      success="Details saved"
      body={(values) => ({
        fullName: values.fullName,
        jobTitle: values.jobTitle,
        bio: values.bio,
        countryId: values.countryId,
        sports: values.all('sports'),
        organisation: {
          name: values['organisation.name'],
          type: values['organisation.type'] || undefined,
          countryId: values['organisation.countryId'],
          website: values['organisation.website'],
        },
      })}
    >
      <TextField
        name="fullName"
        label="Full name"
        hint="As it appears on your identity document"
        defaultValue={scout?.fullName ?? name}
        autoComplete="name"
        maxLength={80}
      />
      <TextField
        name="jobTitle"
        label="Job title"
        hint="For example, Academy scout"
        defaultValue={scout?.jobTitle}
        maxLength={80}
      />
      <SelectField
        name="countryId"
        label="Country you work in"
        options={refs(countries)}
        defaultValue={scout?.countryId ?? first}
        placeholder={null}
      />
      <Choices
        legend="Sports you scout"
        name="sports"
        multiple
        columns="sm:grid-cols-2"
        options={toOptions(SPORT_LABELS)}
        defaultValue={scout?.sports}
      />
      <TextArea
        name="bio"
        label="About your work"
        optional
        rows={3}
        defaultValue={scout?.bio ?? ''}
        maxLength={600}
      />
      <fieldset className="space-y-5 border-t border-line pt-5">
        <legend className="float-left mb-4 w-full text-lg font-semibold">Your organisation</legend>
        <TextField
          name="organisation.name"
          label="Organisation name"
          className="clear-both"
          defaultValue={scout?.organisation.name}
          maxLength={120}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            name="organisation.type"
            label="Type"
            options={toOptions(ORGANISATION_TYPE_LABELS)}
            defaultValue={scout?.organisation.type}
          />
          <SelectField
            name="organisation.countryId"
            label="Country"
            options={refs(countries)}
            defaultValue={scout?.organisation.countryId ?? first}
            placeholder={null}
          />
        </div>
        <TextField
          name="organisation.website"
          label="Website"
          optional
          type="url"
          inputMode="url"
          placeholder="https://"
          defaultValue={scout?.organisation.website ?? ''}
        />
      </fieldset>
      <Submit>{submitLabel}</Submit>
    </ApiForm>
  );
}

export function ScoutVerificationForm() {
  return (
    <ApiForm
      path="/scouts/verification"
      success="Sent for review"
      body={(values) => ({
        note: values.note,
        evidenceUrl: values.evidenceUrl,
        evidenceIds: values.all('evidenceIds'),
      })}
    >
      <EvidenceUpload
        label="Your documents"
        hint="A government identity document, and proof that you work for the organisation, such as a signed letter or staff card. Only our reviewers can open them."
      />
      <TextField
        name="evidenceUrl"
        label="Link to a staff page or licence register"
        optional
        type="url"
        inputMode="url"
        placeholder="https://"
      />
      <TextArea name="note" label="Anything the reviewer should know?" optional rows={2} maxLength={1000} />
      <Submit>Send for review</Submit>
    </ApiForm>
  );
}
