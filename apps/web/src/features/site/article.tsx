import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/basics';

export function Article({
  title,
  intro,
  draft,
  children,
}: {
  title: string;
  intro: string;
  draft?: boolean;
  children: ReactNode;
}) {
  return (
    <article className="wrap py-12">
      <h1 className="max-w-3xl text-4xl sm:text-5xl">{title}</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">{intro}</p>
      {draft && (
        <div className="mt-6 max-w-2xl">
          <Alert tone="wait" title="Draft, not yet in force">
            This text describes how the platform works today. Qualified legal, privacy and safeguarding
            advisers must review it before launch.
          </Alert>
        </div>
      )}
      <div className="mt-8 max-w-[68ch] [&_a]:font-semibold [&_a]:text-pitch-700 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-2xl [&_li]:mt-2 [&_p+p]:mt-4 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </article>
  );
}

/** Contact addresses come from configuration, so the site never shows a mailbox nobody reads. */
export function ContactLine({ kind }: { kind: 'SUPPORT' | 'SAFEGUARDING' }) {
  const address = kind === 'SUPPORT' ? process.env.SUPPORT_EMAIL : process.env.SAFEGUARDING_EMAIL;
  return address ? (
    <p>
      Email <a href={`mailto:${address}`}>{address}</a>.
    </p>
  ) : (
    <p>
      Use the <a href="/report">report form</a>. It reaches our team directly.
    </p>
  );
}
