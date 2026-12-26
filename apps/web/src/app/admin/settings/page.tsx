import type { PlatformSettings } from '@unboxtalent/shared';
import type { Metadata } from 'next';
import { Alert, Card, PageTitle } from '@/components/ui/basics';
import { requireAdmin } from '@/features/admin/access';
import { SettingsForm } from '@/features/admin/admin-forms';
import { load } from '@/lib/api-server';

export const metadata: Metadata = { title: 'Settings' };

export default async function Settings() {
  await requireAdmin('SUPER');
  const settings = await load<PlatformSettings>('/admin/settings');
  return (
    <div className="space-y-6">
      <PageTitle title="Settings" />
      <Alert tone="wait" title="These are starting values, not approved policy">
        A qualified privacy and safeguarding reviewer should confirm the ages and waiting periods before
        launch. Changing an age affects existing profiles straight away.
      </Alert>
      <Card>
        <SettingsForm settings={settings} />
      </Card>
    </div>
  );
}
