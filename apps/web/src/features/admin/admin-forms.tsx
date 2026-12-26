'use client';

import {
  ADMIN_PERMISSIONS,
  type AdminAthleteDto,
  type AdminPermission,
  type AdminReportDto,
  type AdminUserDto,
  DECISION_REASON_LABELS,
  type PlatformSettings,
  REPORT_STATUS_LABELS,
  type VerificationDecision,
} from '@unboxtalent/shared';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ActionButton, Dialog } from '@/components/ui/dialog';
import { ApiForm, Checkbox, Choices, SelectField, Submit, TextArea, TextField } from '@/components/ui/form';
import { toOptions } from '@/lib/format';

const PERMISSION_LABELS: Record<AdminPermission, { label: string; hint: string }> = {
  SUPPORT: { label: 'Support', hint: 'Find users and manage reference data' },
  VERIFICATION: { label: 'Verification', hint: 'Open evidence and decide on requests' },
  MODERATION: { label: 'Moderation', hint: 'Handle reports, media and account restrictions' },
  SUPER: {
    label: 'Super administrator',
    hint: 'Everything, including permissions, settings and the audit log',
  },
};

const Reason = ({ hint = 'Kept in the audit log.' }: { hint?: string }) => (
  <TextArea name="reason" label="Reason" rows={3} hint={hint} maxLength={1000} />
);

export function UserActions({
  user,
  moderator,
  superAdmin,
}: {
  user: AdminUserDto;
  moderator: boolean;
  superAdmin: boolean;
}) {
  if (user.status === 'DELETED') return null;
  return (
    <div className="flex flex-wrap gap-2">
      {moderator && (
        <Dialog
          trigger={
            <Button size="sm" variant="secondary" aria-label={`Change status of ${user.name}`}>
              Status
            </Button>
          }
          title={`Change ${user.name}’s status`}
          description={user.statusReason ? `Current reason: ${user.statusReason}` : undefined}
        >
          {(close) => (
            <ApiForm
              method="PATCH"
              path={`/admin/users/${user.id}/status`}
              success="Status changed"
              onDone={close}
              body={(values) => ({ status: values.status, reason: values.reason })}
            >
              <Choices
                legend="Status"
                name="status"
                columns=""
                defaultValue={user.status}
                options={[
                  { value: 'ACTIVE', label: 'Active', hint: 'Full use of the account' },
                  {
                    value: 'RESTRICTED',
                    label: 'Restricted',
                    hint: 'Can sign in and read, but cannot change anything. The profile is hidden.',
                  },
                  {
                    value: 'SUSPENDED',
                    label: 'Suspended',
                    hint: 'Can only read the reason and appeal. Open contact requests are closed.',
                  },
                ]}
              />
              <Reason hint="The person sees this, and it is kept in the audit log." />
              <Submit>Save status</Submit>
            </ApiForm>
          )}
        </Dialog>
      )}
      {superAdmin && (
        <Dialog
          trigger={
            <Button size="sm" variant="ghost" aria-label={`Admin permissions of ${user.name}`}>
              Permissions
            </Button>
          }
          title={`Admin permissions for ${user.name}`}
          description="Give the least that the work needs. Clear every box to remove administrator access."
        >
          {(close) => (
            <ApiForm
              method="PUT"
              path={`/admin/users/${user.id}/permissions`}
              success="Permissions saved"
              onDone={close}
              body={(values) => ({ permissions: values.all('permissions'), reason: values.reason })}
            >
              <Choices
                legend="Permissions"
                name="permissions"
                multiple
                columns=""
                defaultValue={user.permissions}
                options={ADMIN_PERMISSIONS.map((value) => ({ value, ...PERMISSION_LABELS[value] }))}
              />
              <Reason />
              <Submit>Save permissions</Submit>
            </ApiForm>
          )}
        </Dialog>
      )}
    </div>
  );
}

const ATHLETE_ACTIONS = {
  FEATURE: {
    label: 'Feature on home page',
    text: 'Only profiles that anyone can see can be featured.',
    done: 'Profile featured',
  },
  UNFEATURE: { label: 'Stop featuring', text: 'It is taken off the home page.', done: 'No longer featured' },
  RESTRICT: {
    label: 'Hide profile',
    text: 'Everyone except the player and administrators loses access at once.',
    done: 'Profile hidden',
  },
  RESTORE: {
    label: 'Lift restriction',
    text: 'The player can publish again when they are ready.',
    done: 'Restriction lifted',
  },
} as const;

export function AthleteActions({
  athlete,
}: {
  athlete: Pick<AdminAthleteDto, 'publicId' | 'status' | 'featured'>;
}) {
  const actions = [
    ...(athlete.status === 'PUBLISHED'
      ? [athlete.featured ? ('UNFEATURE' as const) : ('FEATURE' as const)]
      : []),
    athlete.status === 'RESTRICTED' ? ('RESTORE' as const) : ('RESTRICT' as const),
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action) => (
        <Dialog
          key={action}
          trigger={
            <Button size="sm" variant="secondary">
              {ATHLETE_ACTIONS[action].label}
            </Button>
          }
          title={ATHLETE_ACTIONS[action].label}
          description={ATHLETE_ACTIONS[action].text}
        >
          {(close) => (
            <ApiForm
              path={`/admin/athletes/${athlete.publicId}/actions`}
              success={ATHLETE_ACTIONS[action].done}
              onDone={close}
              body={(values) => ({ action, reason: values.reason })}
            >
              <Reason
                hint={
                  action === 'RESTRICT' || action === 'RESTORE'
                    ? 'The player sees this, and it is kept in the audit log.'
                    : undefined
                }
              />
              <Submit variant={action === 'RESTRICT' ? 'danger' : 'primary'}>
                {ATHLETE_ACTIONS[action].label}
              </Submit>
            </ApiForm>
          )}
        </Dialog>
      ))}
    </div>
  );
}

export function CorrectBirthDate({ publicId }: { publicId: string }) {
  return (
    <Dialog
      trigger={
        <Button size="sm" variant="secondary">
          Correct date of birth
        </Button>
      }
      title="Correct date of birth"
      description="Only do this against an identity document. If the player turns out to be under age, the profile is hidden until a guardian agrees."
    >
      {(close) => (
        <ApiForm
          method="PUT"
          path={`/admin/athletes/${publicId}/birth-date`}
          success="Date of birth corrected"
          onDone={close}
        >
          <TextField name="dateOfBirth" label="Correct date" type="date" />
          <Reason hint="The player sees this, and it is kept in the audit log." />
          <Submit>Save correction</Submit>
        </ApiForm>
      )}
    </Dialog>
  );
}

const DECISION_LABELS: Record<VerificationDecision, { label: string; hint: string }> = {
  START_REVIEW: { label: 'Start review', hint: '' },
  APPROVE: { label: 'Approve', hint: 'The evidence supports this one claim' },
  REQUEST_INFO: { label: 'Ask for more', hint: 'They can send it again with better evidence' },
  REJECT: { label: 'Reject', hint: 'The evidence does not support the claim' },
  EXPIRE: { label: 'End verification', hint: 'The badge is removed' },
};

export function DecisionForm({ id, decisions }: { id: string; decisions: VerificationDecision[] }) {
  const [decision, setDecision] = useState('');
  const options = decisions.filter((entry) => entry !== 'START_REVIEW');
  const mustExplain = decision === 'REJECT' || decision === 'REQUEST_INFO';
  return (
    <div className="space-y-6">
      {decisions.includes('START_REVIEW') && (
        <ActionButton
          method="PATCH"
          path={`/admin/verifications/${id}`}
          body={{ decision: 'START_REVIEW' }}
          variant="secondary"
          success="You are reviewing this request"
        >
          Start review
        </ActionButton>
      )}
      {options.length > 0 && (
        <ApiForm
          method="PATCH"
          path={`/admin/verifications/${id}`}
          success="Decision recorded"
          body={(values) => ({
            decision: values.decision || undefined,
            reasonCode: values.reasonCode || undefined,
            note: values.note,
            internalNote: values.internalNote,
          })}
        >
          <Choices
            legend="Decision"
            name="decision"
            columns=""
            options={options.map((value) => ({ value, ...DECISION_LABELS[value] }))}
            onChange={setDecision}
          />
          <SelectField name="reasonCode" label="Reason" options={toOptions(DECISION_REASON_LABELS)} />
          <TextArea
            name="note"
            label="Message to the person"
            optional={!mustExplain}
            rows={3}
            hint={mustExplain ? 'Say what is missing or wrong, and what they can do.' : 'They will see this.'}
            maxLength={1000}
          />
          <TextArea
            name="internalNote"
            label="Internal note"
            optional
            rows={2}
            hint="Only administrators see this."
            maxLength={2000}
          />
          <Submit>Record decision</Submit>
        </ApiForm>
      )}
    </div>
  );
}

export function ModerateMedia({ id, title }: { id: string; title: string }) {
  const path = `/admin/media/${id}`;
  return (
    <div className="flex gap-2">
      <ActionButton
        method="PATCH"
        size="sm"
        path={path}
        body={{ state: 'APPROVED' }}
        success="Approved"
        aria-label={`Approve ${title}`}
      >
        Approve
      </ActionButton>
      <Dialog
        trigger={
          <Button size="sm" variant="secondary" aria-label={`Reject ${title}`}>
            Reject
          </Button>
        }
        title="Reject this item"
        description="It stays hidden, and the person is told why."
      >
        {(close) => (
          <ApiForm
            method="PATCH"
            path={path}
            success="Rejected"
            onDone={close}
            body={(values) => ({ state: 'REJECTED', reason: values.reason })}
          >
            <TextArea
              name="reason"
              label="Reason"
              rows={3}
              hint="For example, it shows other children or a phone number."
              maxLength={500}
            />
            <Submit variant="danger">Reject</Submit>
          </ApiForm>
        )}
      </Dialog>
    </div>
  );
}

export function UpdateReport({ report }: { report: AdminReportDto }) {
  return (
    <Dialog
      trigger={<Button size="sm">Update</Button>}
      title="Update this report"
      description="Closing a report tells the person who made it that we looked into it."
    >
      {(close) => (
        <ApiForm
          method="PATCH"
          path={`/admin/reports/${report.id}`}
          success="Report updated"
          onDone={close}
          body={(values) => ({
            status: values.status,
            note: values.note,
            assignToMe: values.on('assignToMe'),
          })}
        >
          <SelectField
            name="status"
            label="Status"
            options={toOptions(REPORT_STATUS_LABELS)}
            defaultValue={report.status === 'OPEN' ? 'IN_REVIEW' : report.status}
            placeholder={null}
          />
          <TextArea
            name="note"
            label="What you found and did"
            rows={4}
            hint={
              report.category === 'APPEAL'
                ? 'The person who appealed sees this when you close it.'
                : 'Needed to close a report. Only administrators see it.'
            }
            defaultValue={report.resolutionNote ?? ''}
            maxLength={2000}
          />
          <Checkbox name="assignToMe" label="Assign this report to me" />
          <Submit>Save</Submit>
        </ApiForm>
      )}
    </Dialog>
  );
}

const NUMBERS: { name: keyof PlatformSettings; label: string; hint: string }[] = [
  { name: 'minimumAge', label: 'Youngest age allowed', hint: 'Nobody below this age can create a profile.' },
  { name: 'adultAge', label: 'Age of an adult', hint: 'Below this, a guardian’s consent is needed.' },
  {
    name: 'connectionExpiryDays',
    label: 'Days before a contact request expires',
    hint: 'Applies to new requests.',
  },
  {
    name: 'scoutVerificationMonths',
    label: 'Months a scout stays verified',
    hint: 'After this they send documents again.',
  },
  {
    name: 'deletionGraceDays',
    label: 'Days before a deleted account is erased',
    hint: 'The person can change their mind until then.',
  },
];

export function SettingsForm({ settings }: { settings: PlatformSettings }) {
  return (
    <ApiForm
      method="PUT"
      path="/admin/settings"
      success="Settings saved"
      body={(values) => ({
        ...Object.fromEntries(NUMBERS.map(({ name }) => [name, values[name]])),
        allowMultipleSports: values.on('allowMultipleSports'),
        announcement: values.announcement,
      })}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {NUMBERS.map((field) => (
          <TextField
            key={field.name}
            {...field}
            type="number"
            inputMode="numeric"
            defaultValue={String(settings[field.name])}
          />
        ))}
      </div>
      <Checkbox
        name="allowMultipleSports"
        label="Players may add a second sport"
        defaultChecked={settings.allowMultipleSports}
      />
      <TextField
        name="announcement"
        label="Announcement"
        optional
        hint="Shown at the top of every page until you clear it."
        defaultValue={settings.announcement}
        maxLength={200}
      />
      <Submit>Save settings</Submit>
    </ApiForm>
  );
}
