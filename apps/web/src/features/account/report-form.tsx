'use client';

import { REPORT_CATEGORY_LABELS, type ReportCategory, type ReportSubject } from '@unboxtalent/shared';
import { useState } from 'react';
import { Alert } from '@/components/ui/basics';
import { ApiForm, SelectField, Submit, TextArea, TextField } from '@/components/ui/form';
import { toOptions } from '@/lib/format';

const SUBJECTS = {
  ATHLETE: 'A player’s profile',
  SCOUT: 'A scout',
  ACCOUNT: 'My own account or information',
};
const { APPEAL: _appeal, ...CATEGORIES } = REPORT_CATEGORY_LABELS;

export function ReportForm({
  signedIn,
  subjectType,
  subjectId,
  category,
  fixed,
  submitLabel = 'Send report',
}: {
  signedIn: boolean;
  subjectType?: string;
  subjectId?: string;
  category?: string;
  fixed?: { subjectType: ReportSubject; category: ReportCategory };
  submitLabel?: string;
}) {
  const [type, setType] = useState(subjectType ?? 'ATHLETE');
  const [done, setDone] = useState(false);
  if (done)
    return (
      <Alert tone="good" title="Thank you. We have it.">
        A member of our team will read this. Reports about a child’s safety are handled first.
      </Alert>
    );
  return (
    <ApiForm
      path="/reports"
      body={(values) => ({
        subjectType: type,
        category: values.category,
        subjectId: values.subjectId,
        description: values.description,
        email: values.email,
        ...fixed,
      })}
      onDone={() => setDone(true)}
      refresh={false}
    >
      {!fixed && (
        <>
          <SelectField
            name="subjectType"
            label="What is this about?"
            options={toOptions(SUBJECTS)}
            value={type}
            onChange={(event) => setType(event.target.value)}
            placeholder={null}
          />
          {type !== 'ACCOUNT' && (
            <TextField
              name="subjectId"
              label="Profile ID"
              hint={
                type === 'SCOUT'
                  ? 'It starts with SC- and is shown on the contact request.'
                  : 'It starts with UT- and is shown on the profile.'
              }
              defaultValue={subjectId}
            />
          )}
          <SelectField
            name="category"
            label="What is wrong?"
            options={toOptions(CATEGORIES)}
            defaultValue={category}
          />
        </>
      )}
      <TextArea
        name="description"
        label={fixed ? 'Why should we look again?' : 'Tell us what happened'}
        rows={5}
      />
      {!signedIn && (
        <TextField
          name="email"
          label="Your email"
          type="email"
          hint="So we can follow up. We never tell the other person who reported them."
          autoComplete="email"
        />
      )}
      <Submit>{submitLabel}</Submit>
    </ApiForm>
  );
}
