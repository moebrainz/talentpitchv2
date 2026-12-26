'use client';

import type { ConnectionDto } from '@unboxtalent/shared';
import { Button } from '@/components/ui/button';
import { ActionButton, Dialog } from '@/components/ui/dialog';
import { ApiForm, Checkbox, Submit, TextArea } from '@/components/ui/form';

export function RequestActions({ request }: { request: ConnectionDto }) {
  const { actions, scout, athlete } = request;
  const path = `/connections/${request.id}`;
  const guardian = request.direction === 'GUARDIAN';
  const accept = actions.find((action) => action === 'ACCEPT' || action === 'GUARDIAN_APPROVE');
  const decline = actions.find((action) => action === 'DECLINE' || action === 'GUARDIAN_DECLINE');
  return (
    <div className="mt-5 flex flex-wrap gap-3">
      {accept && (
        <Dialog
          trigger={<Button>{guardian ? 'Approve' : 'Accept'}</Button>}
          title={`${guardian ? 'Approve' : 'Accept'} this request?`}
          description={`You will see ${scout.fullName}’s email address. ${scout.organisation} is not allowed to charge for trials or placements.`}
        >
          {(close) => (
            <ApiForm
              method="PATCH"
              path={path}
              success={guardian ? 'Request approved' : 'Request accepted'}
              onDone={close}
              body={(values) => ({
                action: accept,
                message: values.message,
                shareEmail: values.on('shareEmail'),
              })}
            >
              <TextArea name="message" label="Reply" optional rows={3} maxLength={500} />
              <Checkbox
                name="shareEmail"
                label="Share my email address with this scout"
                hint={
                  guardian
                    ? `Your address, never ${athlete.displayName}’s. If you leave this off, you can still write to them first.`
                    : 'If you leave this off, you can still write to them first.'
                }
              />
              <Submit>{guardian ? 'Approve request' : 'Accept request'}</Submit>
            </ApiForm>
          )}
        </Dialog>
      )}
      {decline && (
        <ActionButton
          method="PATCH"
          path={path}
          body={{ action: decline }}
          variant="secondary"
          success="Request declined"
          confirm={{
            title: 'Decline this request?',
            text: 'The scout is told that you are not taking it further. No reason is given.',
            action: 'Decline',
          }}
        >
          Decline
        </ActionButton>
      )}
      {actions.includes('WITHDRAW') && (
        <ActionButton
          method="PATCH"
          path={path}
          body={{ action: 'WITHDRAW' }}
          variant="secondary"
          success="Request withdrawn"
          confirm={{
            title: 'Withdraw this request?',
            text: 'They will no longer be able to answer it.',
            action: 'Withdraw',
          }}
        >
          Withdraw
        </ActionButton>
      )}
      {actions.includes('REPORT') && (
        <Dialog
          trigger={<Button variant="ghost">Report</Button>}
          title="Report this request"
          description="The scout is blocked from this profile straight away, and is not told who reported them."
        >
          {(close) => (
            <ApiForm
              method="PATCH"
              path={path}
              success="Reported. Our team will look into it."
              onDone={close}
              body={(values) => ({ action: 'REPORT', message: values.message })}
            >
              <TextArea name="message" label="What happened?" maxLength={500} />
              <Submit variant="danger">Report and block</Submit>
            </ApiForm>
          )}
        </Dialog>
      )}
    </div>
  );
}
