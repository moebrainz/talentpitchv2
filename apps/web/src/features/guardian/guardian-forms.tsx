'use client';

import { GUARDIAN_RELATIONSHIP_LABELS, type GuardianLinkDto } from '@unboxtalent/shared';
import { useRouter } from 'next/navigation';
import { Card, CardTitle } from '@/components/ui/basics';
import { ActionButton } from '@/components/ui/dialog';
import { ApiForm, Checkbox, SelectField, Submit, TextField } from '@/components/ui/form';
import { toOptions } from '@/lib/format';

export function InviteGuardianForm({
  guardian,
  onDone,
}: {
  guardian: GuardianLinkDto | null;
  onDone?: () => void;
}) {
  return (
    <ApiForm path="/guardians/invitations" success="Invitation sent" onDone={onDone}>
      <TextField name="name" label="Guardian’s full name" defaultValue={guardian?.name} />
      <TextField
        name="email"
        label="Guardian’s email"
        type="email"
        hint="We send them a private link. It must be their own address, not yours."
        defaultValue={guardian?.email}
      />
      <SelectField
        name="relationship"
        label="Who are they to you?"
        options={toOptions(GUARDIAN_RELATIONSHIP_LABELS)}
        defaultValue={guardian?.relationship}
      />
      <Submit>Send invitation</Submit>
    </ApiForm>
  );
}

const PERMISSIONS = {
  allowPublicProfile: {
    label: 'Allow a public profile',
    hint: 'Without this, only verified scouts can find the profile.',
  },
  allowConnectionRequests: {
    label: 'Allow verified scouts to ask for contact',
    hint: 'Requests come to you, and you decide on each one.',
  },
};

export function ConsentForm({ token, athleteName }: { token: string; athleteName: string }) {
  const router = useRouter();
  const path = `/guardians/invitations/decision?token=${encodeURIComponent(token)}`;
  return (
    <div className="space-y-6">
      <ApiForm
        path={path}
        success="Thank you. Your consent has been recorded."
        refresh={false}
        onDone={() => {
          router.push('/guardian');
          router.refresh();
        }}
        body={(values) => ({
          decision: 'GRANT',
          confirmResponsibility: values.on('confirmResponsibility'),
          confirmProcessing: values.on('confirmProcessing'),
          allowPublicProfile: values.on('allowPublicProfile'),
          allowConnectionRequests: values.on('allowConnectionRequests'),
        })}
      >
        <fieldset>
          <legend className="font-semibold">Please confirm</legend>
          <Checkbox
            name="confirmResponsibility"
            label={`I am ${athleteName}’s parent, or I have legal responsibility for them.`}
          />
          <Checkbox
            name="confirmProcessing"
            label="I agree to this sports profile being created and stored, and I have read the privacy notice."
          />
        </fieldset>
        <fieldset>
          <legend className="font-semibold">Your choices (you can change these later)</legend>
          {Object.entries(PERMISSIONS).map(([name, text]) => (
            <Checkbox key={name} name={name} {...text} />
          ))}
        </fieldset>
        <Submit>Give consent</Submit>
      </ApiForm>
      <div className="border-t border-line pt-5">
        <p className="mb-3 text-muted">If you say no, the profile stays hidden from everyone.</p>
        <ActionButton
          variant="secondary"
          path={path}
          body={{ decision: 'DECLINE' }}
          success="Your answer has been recorded"
          onDone={() => router.push('/guardian')}
          confirm={{
            title: 'Decline this profile?',
            text: 'The player is told, and their profile stays hidden.',
            action: 'Decline',
          }}
        >
          I do not agree
        </ActionButton>
      </div>
    </div>
  );
}

export function PermissionsCard({
  publicId,
  name,
  link,
}: {
  publicId: string;
  name: string;
  link: GuardianLinkDto;
}) {
  return (
    <>
      <Card>
        <CardTitle>What you allow</CardTitle>
        <ApiForm
          method="PUT"
          path={`/guardians/athletes/${publicId}/permissions`}
          success="Your choices have been saved"
          body={(values) => ({
            allowPublicProfile: values.on('allowPublicProfile'),
            allowConnectionRequests: values.on('allowConnectionRequests'),
          })}
        >
          <Checkbox
            name="allowPublicProfile"
            {...PERMISSIONS.allowPublicProfile}
            defaultChecked={link.allowPublicProfile}
          />
          <Checkbox
            name="allowConnectionRequests"
            {...PERMISSIONS.allowConnectionRequests}
            defaultChecked={link.allowConnectionRequests}
          />
          <Submit>Save choices</Submit>
        </ApiForm>
      </Card>
      <WithdrawCard publicId={publicId} name={name} />
    </>
  );
}

function WithdrawCard({ publicId, name }: { publicId: string; name: string }) {
  const router = useRouter();
  return (
    <Card>
      <CardTitle>Withdraw your consent</CardTitle>
      <p className="mb-4 max-w-prose text-muted">
        The profile is hidden at once, and open contact requests are declined. {name} would need to invite you
        again to bring it back.
      </p>
      <ActionButton
        method="DELETE"
        variant="danger"
        path={`/guardians/athletes/${publicId}/consent`}
        success="Consent withdrawn. The profile is hidden."
        onDone={() => router.push('/guardian')}
        confirm={{
          title: `Withdraw consent for ${name}?`,
          text: 'Their profile disappears straight away.',
          action: 'Withdraw consent',
        }}
      >
        Withdraw consent
      </ActionButton>
    </Card>
  );
}
