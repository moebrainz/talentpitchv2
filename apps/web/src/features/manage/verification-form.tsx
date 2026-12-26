'use client';

import { ApiForm, SelectField, Submit, TextArea, TextField } from '@/components/ui/form';
import { EvidenceUpload } from './uploads';

export interface Verifiable {
  type: 'ATHLETE_IDENTITY' | 'TEAM_HISTORY' | 'STATISTICS' | 'ACHIEVEMENT';
  id: string;
  label: string;
}

export function SubmitVerification({
  athleteRef,
  options,
  minor,
}: {
  athleteRef: string;
  options: Verifiable[];
  minor: boolean;
}) {
  return (
    <ApiForm
      path={`/athletes/${athleteRef}/verifications`}
      success="Sent for review"
      body={(values) => {
        const chosen = options[Number(values.type)];
        return {
          type: chosen?.type,
          subjectId: chosen?.id,
          note: values.note,
          evidenceUrl: values.evidenceUrl,
          evidenceIds: values.all('evidenceIds'),
        };
      }}
    >
      <SelectField
        name="type"
        label="What should we check?"
        options={options.map((option, index) => ({ value: String(index), label: option.label }))}
        placeholder={null}
      />
      <EvidenceUpload
        label="Proof"
        hint={`For identity: a passport, national ID or birth certificate${minor ? ', with your guardian’s help' : ''}. For figures or teams: a match report, team sheet or signed letter. Only our reviewers can open it.`}
      />
      <TextField
        name="evidenceUrl"
        label="Or a link to proof"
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
