import type { Metadata } from 'next';
import { Alert } from '@/components/ui/basics';
import { Narrow } from '@/features/account/narrow';
import { ReportForm } from '@/features/account/report-form';
import { getMe } from '@/lib/api-server';
import type { SearchParams } from '@/lib/format';

export const metadata: Metadata = { title: 'Report a concern' };

export default async function Report({ searchParams }: { searchParams: SearchParams }) {
  const [{ type, id, category }, me] = await Promise.all([searchParams, getMe()]);
  const text = (value: unknown) => (typeof value === 'string' ? value : undefined);
  return (
    <Narrow
      title="Report a concern"
      intro="Tell us about a fake account, a request for money, abuse, or anything that puts a young person at risk."
    >
      <div className="mb-6">
        <Alert tone="wait" title="Is someone in danger right now?">
          Call the emergency services first. In Nigeria, dial 112.
        </Alert>
      </div>
      <ReportForm
        signedIn={Boolean(me)}
        subjectType={text(type)}
        subjectId={text(id)}
        category={text(category)}
      />
    </Narrow>
  );
}
