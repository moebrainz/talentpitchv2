import { redirect } from 'next/navigation';
import { requireMe } from '@/lib/api-server';

export default async function Dashboard() {
  const me = await requireMe();
  if (me.status === 'SUSPENDED') redirect('/account');
  if (me.roles.includes('ADMIN')) redirect('/admin');
  if (!me.onboarded) redirect('/onboarding');
  if (me.roles.includes('ATHLETE')) redirect('/athlete');
  if (me.roles.includes('SCOUT')) redirect('/scout');
  redirect('/guardian');
}
