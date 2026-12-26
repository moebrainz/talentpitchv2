import { ButtonLink } from '@/components/ui/button';

export default function Forbidden() {
  return (
    <div className="wrap py-20">
      <h1 className="text-3xl">Your account cannot open this page</h1>
      <p className="mt-3 max-w-prose text-muted">
        It is for a different kind of account, or it opens once your verification is complete.
      </p>
      <ButtonLink href="/dashboard" className="mt-6">
        Go to your dashboard
      </ButtonLink>
    </div>
  );
}
