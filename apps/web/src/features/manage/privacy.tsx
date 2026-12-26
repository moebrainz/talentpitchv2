'use client';

import { HIDEABLE_FIELD_LABELS, type ManagedAthleteDto, VISIBILITY_LABELS } from '@unboxtalent/shared';
import { Alert, Card, CardTitle } from '@/components/ui/basics';
import { ApiForm, Choices, Submit } from '@/components/ui/form';
import { toOptions } from '@/lib/format';

const HINTS = {
  PUBLIC: 'Listed in public search and on the open internet',
  VERIFIED_SCOUTS: 'Only scouts whose identity and organisation we have checked',
  PRIVATE: 'Nobody can find or open it',
};

export function PrivacyCard({ athlete, athleteRef }: { athlete: ManagedAthleteDto; athleteRef: string }) {
  const { isMinor } = athlete;
  const limited = athlete.visibility === 'PUBLIC' && athlete.effectiveVisibility !== 'PUBLIC';
  const { city: _city, ...minorLabels } = HIDEABLE_FIELD_LABELS;
  return (
    <Card>
      <CardTitle>Who can see the profile</CardTitle>
      {limited && (
        <div className="mb-5">
          <Alert tone="wait" title="Limited to verified scouts for now">
            {isMinor
              ? 'A guardian has to allow a public profile for anyone under age.'
              : 'The profile becomes public once it is published.'}
          </Alert>
        </div>
      )}
      <ApiForm
        method="PUT"
        path={`/athletes/${athleteRef}/privacy`}
        success="Privacy settings saved"
        body={(values) => ({ visibility: values.visibility, hiddenFields: values.all('hiddenFields') })}
      >
        <Choices
          legend="Visible to"
          name="visibility"
          columns=""
          defaultValue={athlete.visibility}
          options={toOptions(VISIBILITY_LABELS).map((option) => ({
            ...option,
            hint: HINTS[option.value as keyof typeof HINTS],
          }))}
        />
        <Choices
          legend="Hide these parts from everyone"
          hint={
            isMinor
              ? 'City is always hidden for players who are under age.'
              : 'Your exact date of birth, email and documents are never shown.'
          }
          name="hiddenFields"
          multiple
          columns="xs:grid-cols-2 sm:grid-cols-3"
          defaultValue={athlete.hiddenFields}
          options={toOptions(isMinor ? minorLabels : HIDEABLE_FIELD_LABELS)}
        />
        <Submit>Save privacy settings</Submit>
      </ApiForm>
    </Card>
  );
}
