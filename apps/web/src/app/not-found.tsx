import { ButtonLink } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="wrap py-20">
      <h1 className="text-3xl">We could not find that</h1>
      <p className="mt-3 max-w-prose text-muted">
        The link may be wrong, or the profile may be hidden or open to verified scouts only.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink href="/discover">Discover talent</ButtonLink>
        <ButtonLink href="/" variant="secondary">
          Go to the home page
        </ButtonLink>
      </div>
    </div>
  );
}
