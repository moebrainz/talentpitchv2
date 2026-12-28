'use client';

import { type Role, ROLE_LABELS, SIGNUP_ROLES } from '@unboxtalent/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Alert } from '@/components/ui/basics';
import { Button, ButtonLink } from '@/components/ui/button';
import { ApiForm, Checkbox, Choices, Submit, TextField } from '@/components/ui/form';
import { RequestError, send } from '@/lib/api-client';

const ROLE_HINTS: Partial<Record<Role, string>> = {
  ATHLETE: 'I play football or basketball',
  SCOUT: 'I find players for an organisation',
  GUARDIAN: 'I look after a player who is under age',
};
const textLink = 'font-semibold text-pitch-700 underline underline-offset-4';

export function SignUpForm({
  role,
  email,
  next,
  testMode,
}: {
  role?: string;
  email?: string;
  next?: string;
  testMode: boolean;
}) {
  const [sentTo, setSentTo] = useState<string>();
  if (sentTo && testMode) {
    return (
      <Alert
        tone="good"
        title="Your account is ready"
        action={
          <ButtonLink href={next ? `/sign-in?next=${encodeURIComponent(next)}` : '/sign-in'}>
            Sign in
          </ButtonLink>
        }
      >
        This is a test site, so there is no email to confirm. If you already had an account with {sentTo},
        your old password still applies.
      </Alert>
    );
  }
  if (sentTo) {
    return (
      <div className="space-y-5">
        <Alert tone="good" title="Check your email">
          We sent a link to {sentTo}. Open it to confirm your address, then sign in. It expires in 24 hours.
        </Alert>
        <ResendLink email={sentTo} />
        {next && (
          <p className="text-muted">After you confirm, open the invitation link in your email again.</p>
        )}
      </div>
    );
  }
  return (
    <ApiForm
      path="/auth/register"
      body={(values) => ({
        name: values.name,
        email: values.email,
        password: values.password,
        role: values.role,
        acceptTerms: values.on('acceptTerms'),
      })}
      onDone={(_, values) => setSentTo(values.email)}
      refresh={false}
    >
      <Choices
        legend="How will you use unboxtalent?"
        name="role"
        columns=""
        defaultValue={role}
        options={SIGNUP_ROLES.map((value) => ({ value, label: ROLE_LABELS[value], hint: ROLE_HINTS[value] }))}
      />
      <TextField
        name="name"
        label="Your full name"
        hint="Only our reviewers see this. Players choose a separate display name."
        autoComplete="name"
      />
      <TextField name="email" label="Email" type="email" autoComplete="email" defaultValue={email} />
      <TextField
        name="password"
        label="Password"
        type="password"
        hint="At least 10 characters. Three or four random words work well."
        autoComplete="new-password"
      />
      <Checkbox
        name="acceptTerms"
        label={
          <>
            I accept the{' '}
            <Link href="/terms" target="_blank" className={textLink}>
              terms
            </Link>{' '}
            and have read the{' '}
            <Link href="/privacy" target="_blank" className={textLink}>
              privacy notice
            </Link>
          </>
        }
      />
      <Submit className="w-full">Create account</Submit>
      <p className="text-center text-muted">
        Already have an account?{' '}
        <Link href="/sign-in" className={textLink}>
          Sign in
        </Link>
      </p>
    </ApiForm>
  );
}

function ResendLink({ email }: { email: string }) {
  const [message, setMessage] = useState('');
  return (
    <div>
      <Button
        variant="secondary"
        onClick={() =>
          send('POST', '/auth/resend-verification', { email }).then(
            () => setMessage('Sent. Check your spam folder too.'),
            (error: Error) => setMessage(error.message),
          )
        }
      >
        Send a new link
      </Button>
      <p role="status" className="mt-2 text-sm text-muted">
        {message}
      </p>
    </div>
  );
}

export function SignInForm({ next }: { next: string }) {
  const router = useRouter();
  const [unconfirmed, setUnconfirmed] = useState('');
  return (
    <div className="space-y-5">
      <SignInFields
        onUnconfirmed={setUnconfirmed}
        onDone={() => {
          router.push(next);
          router.refresh();
        }}
      />
      {unconfirmed && <ResendLink email={unconfirmed} />}
      <p className="text-center text-muted">
        New here?{' '}
        <Link href="/sign-up" className={textLink}>
          Create an account
        </Link>
      </p>
    </div>
  );
}

function SignInFields({
  onDone,
  onUnconfirmed,
}: {
  onDone: () => void;
  onUnconfirmed: (email: string) => void;
}) {
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(event.currentTarget)) as Record<
      string,
      string
    >;
    setPending(true);
    setMessage('');
    try {
      await send('POST', '/auth/login', { email, password });
      onDone();
    } catch (error) {
      if (!(error instanceof RequestError)) throw error;
      setMessage(error.message);
      onUnconfirmed(error.body.code === 'EMAIL_NOT_VERIFIED' ? email! : '');
      setPending(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <TextField name="email" label="Email" type="email" autoComplete="email" />
      <TextField name="password" label="Password" type="password" autoComplete="current-password" />
      <p className="-mt-2">
        <Link
          href="/forgot-password"
          className="text-sm font-medium text-pitch-700 underline underline-offset-4"
        >
          Forgot your password?
        </Link>
      </p>
      {message && <Alert tone="bad">{message}</Alert>}
      <Button type="submit" aria-disabled={pending} className="w-full">
        {pending ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  );
}

export function ForgotForm({ testMode }: { testMode: boolean }) {
  const [done, setDone] = useState(false);
  if (done)
    return (
      <Alert tone="good" title="Check your email">
        {testMode
          ? 'This test site sends no email. If an account uses that address, an administrator can open the link under Test mailbox.'
          : 'If an account uses that address, we have sent a link to choose a new password.'}
      </Alert>
    );
  return (
    <ApiForm path="/auth/forgot-password" onDone={() => setDone(true)} refresh={false}>
      <TextField name="email" label="Email" type="email" autoComplete="email" />
      <Submit className="w-full">Send me a link</Submit>
    </ApiForm>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  if (done) {
    return (
      <Alert
        tone="good"
        title="Your password has changed"
        action={<ButtonLink href="/sign-in">Sign in</ButtonLink>}
      >
        You have been signed out on every device.
      </Alert>
    );
  }
  return (
    <ApiForm
      path="/auth/reset-password"
      body={(values) => ({ token, password: values.password })}
      onDone={() => setDone(true)}
      refresh={false}
    >
      <TextField
        name="password"
        label="New password"
        type="password"
        hint="At least 10 characters"
        autoComplete="new-password"
      />
      <Submit className="w-full">Save new password</Submit>
    </ApiForm>
  );
}

/** Confirming takes a click, so that email scanners which open links do not use the link up. */
export function VerifyEmail({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  if (done) {
    return (
      <Alert
        tone="good"
        title="Your email is confirmed"
        action={<ButtonLink href="/sign-in">Sign in</ButtonLink>}
      >
        Sign in to set up your profile.
      </Alert>
    );
  }
  return (
    <ApiForm path="/auth/verify-email" body={() => ({ token })} onDone={() => setDone(true)} refresh={false}>
      <p className="text-muted">One more step: confirm that this is your email address.</p>
      <Submit className="w-full">Confirm my email</Submit>
    </ApiForm>
  );
}
