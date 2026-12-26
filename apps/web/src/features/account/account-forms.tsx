'use client';

import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ApiForm, Submit, TextField } from '@/components/ui/form';

export function NameForm({ name }: { name: string }) {
  return (
    <ApiForm method="PATCH" path="/users/me" success="Name saved">
      <TextField
        name="name"
        label="Full name"
        hint="Seen by our reviewers, and by people you accept a contact request from."
        defaultValue={name}
        autoComplete="name"
      />
      <Submit>Save name</Submit>
    </ApiForm>
  );
}
export function PasswordForm() {
  return (
    <ApiForm path="/users/me/password" success="Password changed. Other devices have been signed out.">
      <TextField
        name="currentPassword"
        label="Current password"
        type="password"
        autoComplete="current-password"
      />
      <TextField
        name="newPassword"
        label="New password"
        type="password"
        hint="At least 10 characters"
        autoComplete="new-password"
      />
      <Submit>Change password</Submit>
    </ApiForm>
  );
}
export function DeleteAccount() {
  return (
    <Dialog
      trigger={<Button variant="danger">Delete account</Button>}
      title="Delete your account?"
      description="Enter your password to confirm. You can change your mind during the waiting period by signing in."
    >
      {(close) => (
        <ApiForm method="DELETE" path="/users/me" success="Your account will be deleted" onDone={close}>
          <TextField name="password" label="Password" type="password" autoComplete="current-password" />
          <Submit variant="danger">Delete my account</Submit>
        </ApiForm>
      )}
    </Dialog>
  );
}
