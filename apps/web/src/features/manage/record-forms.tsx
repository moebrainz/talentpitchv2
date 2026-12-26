'use client';

import {
  type AchievementDto,
  type CountryDto,
  type ManagedAthleteDto,
  type ReferenceDto,
  type SportId,
  SPORT_LABELS,
  STAT_SOURCE_LABELS,
  TEAM_TYPE_LABELS,
} from '@unboxtalent/shared';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ActionButton, Dialog } from '@/components/ui/dialog';
import { ApiForm, SelectField, Submit, TextArea, TextField, type Values } from '@/components/ui/form';
import { refs } from './profile-forms';
import { toOptions } from '@/lib/format';

const EDIT_NOTE = 'If this has been verified, saving a change returns it to self-reported.';

function SportField({
  sports,
  value,
  onChange,
}: {
  sports: SportId[];
  value: SportId;
  onChange?: (sport: SportId) => void;
}) {
  return sports.length > 1 ? (
    <SelectField
      name="sport"
      label="Sport"
      options={sports.map((sport) => ({ value: sport, label: SPORT_LABELS[sport] }))}
      defaultValue={value}
      onChange={(event) => onChange?.(event.target.value as SportId)}
      placeholder={null}
    />
  ) : (
    <input type="hidden" name="sport" value={value} />
  );
}

type TeamDefaults = { teamName: string; teamType: string; countryId: string };
function TeamFields({ countries, team }: { countries: CountryDto[]; team?: TeamDefaults }) {
  return (
    <>
      <TextField name="team.name" label="Team" defaultValue={team?.teamName} maxLength={100} />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          name="team.type"
          label="Kind of team"
          hint="School names are never shown to other people."
          options={toOptions(TEAM_TYPE_LABELS)}
          defaultValue={team?.teamType}
        />
        <SelectField
          name="team.countryId"
          label="Team’s country"
          className="sm:self-end"
          options={refs(countries)}
          defaultValue={team?.countryId ?? countries[0]?.id}
          placeholder={null}
        />
      </div>
    </>
  );
}
const teamOf = (values: Values) => ({
  name: values['team.name'],
  type: values['team.type'] || undefined,
  countryId: values['team.countryId'],
});

interface Shared {
  athleteRef: string;
  sports: SportId[];
}
const trigger = (label: string, editing: boolean) => (
  <Button variant={editing ? 'secondary' : 'primary'} size={editing ? 'sm' : 'md'}>
    {label}
  </Button>
);

export function CareerDialog({
  athleteRef,
  sports,
  countries,
  entry,
}: Shared & { countries: CountryDto[]; entry?: ManagedAthleteDto['career'][number] }) {
  return (
    <Dialog
      trigger={trigger(entry ? 'Edit' : 'Add a team', Boolean(entry))}
      title={entry ? 'Edit team' : 'Add a team'}
      description={entry && EDIT_NOTE}
    >
      {(close) => (
        <ApiForm
          method={entry ? 'PATCH' : 'POST'}
          path={`/athletes/${athleteRef}/team-history${entry ? `/${entry.id}` : ''}`}
          success="Career history saved"
          onDone={close}
          body={(values) => ({
            sport: values.sport,
            team: teamOf(values),
            role: values.role,
            startDate: values.startDate,
            endDate: values.endDate,
          })}
        >
          <SportField sports={sports} value={entry?.sport ?? sports[0]!} />
          <TeamFields countries={countries} team={entry} />
          <TextField
            name="role"
            label="Role"
            optional
            hint="For example, captain or youth player"
            defaultValue={entry?.role ?? ''}
            maxLength={60}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField name="startDate" label="From" type="date" defaultValue={entry?.startDate} />
            <TextField
              name="endDate"
              label="Until"
              type="date"
              optional
              defaultValue={entry?.endDate ?? ''}
            />
          </div>
          <p className="text-sm text-muted">Leave “Until” empty if you still play there.</p>
          <Submit>Save team</Submit>
        </ApiForm>
      )}
    </Dialog>
  );
}

export function StatisticsDialog({
  athleteRef,
  sports,
  reference,
  entry,
}: Shared & { reference: ReferenceDto; entry?: ManagedAthleteDto['statistics'][number] }) {
  const [sport, setSport] = useState<SportId>(entry?.sport ?? sports[0]!);
  const details = reference.sports.find((item) => item.id === sport)!;
  return (
    <Dialog
      trigger={trigger(entry ? 'Edit' : 'Add a season', Boolean(entry))}
      title={entry ? 'Edit season record' : 'Add a season record'}
      description={entry ? EDIT_NOTE : 'One record covers one team, in one competition, in one season.'}
    >
      {(close) => (
        <ApiForm
          method={entry ? 'PATCH' : 'POST'}
          path={`/athletes/${athleteRef}/statistics${entry ? `/${entry.id}` : ''}`}
          success="Statistics saved"
          onDone={close}
          body={(values) => ({
            sport: values.sport,
            seasonId: values.seasonId,
            competitionId: values.competitionId,
            team: teamOf(values),
            sourceType: values.sourceType,
            sourceReference: values.sourceReference,
            context: values.context,
            values: Object.fromEntries(
              details.metrics.map(({ key }) => [key, values[`values.${key}`]]).filter(([, value]) => value),
            ),
          })}
        >
          <SportField sports={sports} value={sport} onChange={setSport} />
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField
              name="seasonId"
              label="Season"
              options={refs(reference.seasons)}
              defaultValue={entry?.seasonId}
            />
            <SelectField
              key={sport}
              name="competitionId"
              label="Competition"
              options={refs(details.competitions)}
              defaultValue={entry?.competitionId}
            />
          </div>
          <TeamFields countries={reference.countries} team={entry} />
          <fieldset>
            <legend className="font-medium">Figures</legend>
            <p className="mb-3 text-sm text-muted">Fill in only what you know. Leave the rest empty.</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              {details.metrics.map((metric) => (
                <TextField
                  key={metric.key}
                  name={`values.${metric.key}`}
                  label={metric.name}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={metric.maxValue}
                  step={metric.valueType === 'INTEGER' ? 1 : 0.1}
                  required={false}
                  defaultValue={entry?.values.find((value) => value.key === metric.key)?.value}
                />
              ))}
            </div>
          </fieldset>
          <SelectField
            name="sourceType"
            label="Where do these figures come from?"
            options={toOptions(STAT_SOURCE_LABELS)}
            defaultValue={entry?.sourceType}
          />
          <TextField
            name="sourceReference"
            label="Source details"
            optional
            hint="A link or the name of the report. Only reviewers see this."
            defaultValue={entry?.sourceReference ?? ''}
            maxLength={300}
          />
          <TextArea
            name="context"
            label="Notes"
            optional
            rows={2}
            hint="Shown on your profile. For example, missed two months injured."
            defaultValue={entry?.context ?? ''}
            maxLength={300}
          />
          <Submit>Save record</Submit>
        </ApiForm>
      )}
    </Dialog>
  );
}

export function AchievementDialog({ athleteRef, sports, entry }: Shared & { entry?: AchievementDto }) {
  return (
    <Dialog
      trigger={trigger(entry ? 'Edit' : 'Add an achievement', Boolean(entry))}
      title={entry ? 'Edit achievement' : 'Add an achievement'}
      description={entry && EDIT_NOTE}
    >
      {(close) => (
        <ApiForm
          method={entry ? 'PATCH' : 'POST'}
          path={`/athletes/${athleteRef}/achievements${entry ? `/${entry.id}` : ''}`}
          success="Achievement saved"
          onDone={close}
        >
          <SportField sports={sports} value={entry?.sport ?? sports[0]!} />
          <TextField
            name="title"
            label="Title"
            hint="For example, Top scorer"
            defaultValue={entry?.title}
            maxLength={120}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              name="year"
              label="Year"
              type="number"
              inputMode="numeric"
              defaultValue={entry?.year}
            />
            <TextField
              name="issuer"
              label="Awarded by"
              optional
              defaultValue={entry?.issuer ?? ''}
              maxLength={120}
            />
          </div>
          <TextArea
            name="description"
            label="Details"
            optional
            rows={2}
            defaultValue={entry?.description ?? ''}
            maxLength={300}
          />
          <Submit>Save achievement</Submit>
        </ApiForm>
      )}
    </Dialog>
  );
}

export function DeleteRecord({ path, what }: { path: string; what: string }) {
  return (
    <ActionButton
      method="DELETE"
      path={path}
      success="Deleted"
      variant="ghost"
      size="sm"
      confirm={{ title: `Delete this ${what}?`, text: 'This cannot be undone.', action: 'Delete' }}
    >
      Delete
    </ActionButton>
  );
}
