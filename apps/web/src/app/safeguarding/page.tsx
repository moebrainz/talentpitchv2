import type { Metadata } from 'next';
import Link from 'next/link';
import { Article, ContactLine } from '@/features/site/article';
import { getReference } from '@/lib/api-server';

export const metadata: Metadata = { title: 'Safeguarding' };

export default async function Safeguarding() {
  const { minimumAge, adultAge } = (await getReference()).policy;
  return (
    <Article
      draft
      title="How we protect young players"
      intro="Children’s safety comes before anyone’s chance to be scouted."
    >
      <h2>For players under {adultAge}</h2>
      <ul>
        <li>You must be at least {minimumAge} to have a profile.</li>
        <li>A parent or guardian must agree before anyone can see it.</li>
        <li>It is open to verified scouts only, unless your guardian also allows the public to see it.</li>
        <li>
          We show an age group, never your age or date of birth. Your town and school are never shown to
          anyone else.
        </li>
        <li>
          Scouts cannot contact you. Their request goes to your guardian, and only your guardian’s email can
          be shared.
        </li>
      </ul>
      <h2>For scouts</h2>
      <ul>
        <li>We check your identity and your organisation before you can search.</li>
        <li>Every request states a purpose and is recorded.</li>
        <li>If someone reports you, you lose access to that player at once while we look into it.</li>
        <li>We may restrict or suspend your account.</li>
      </ul>
      <h2>Warning signs</h2>
      <p>Tell someone you trust, and report it to us, if anybody:</p>
      <ul>
        <li>asks for money for a trial, a visa or registration</li>
        <li>asks a young player to keep a conversation secret</li>
        <li>asks to meet a young player without their guardian</li>
        <li>asks for private photos or personal documents</li>
        <li>promises a contract without seeing the player play</li>
      </ul>
      <h2>Report a concern</h2>
      <p>If someone is in immediate danger, call the emergency services first. In Nigeria, dial 112.</p>
      <ContactLine kind="SAFEGUARDING" />
      <p>
        You do not need an account to <Link href="/report">report a concern</Link>. Reports about a child’s
        safety are handled before all others.
      </p>
    </Article>
  );
}
