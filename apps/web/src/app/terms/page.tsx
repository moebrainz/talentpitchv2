import type { Metadata } from 'next';
import Link from 'next/link';
import { Article } from '@/features/site/article';

export const metadata: Metadata = { title: 'Terms' };

export default function Terms() {
  return (
    <Article draft title="Terms of use" intro="The rules everyone agrees to when they use unboxtalent.">
      <h2>No promise of recruitment</h2>
      <p>
        A profile, a profile view, a shortlist or a contact request is not an offer of a trial, scholarship,
        contract or payment.
      </p>
      <h2>Be honest</h2>
      <ul>
        <li>Create a profile only for yourself, or for a child you are responsible for.</li>
        <li>Give true information, and say where figures came from.</li>
        <li>Do not claim to represent an organisation unless you do.</li>
        <li>Share photos and videos only if you have the right to.</li>
      </ul>
      <h2>Be safe</h2>
      <ul>
        <li>Do not ask players or families for money.</li>
        <li>Do not try to contact a young player except through their guardian.</li>
        <li>Do not put contact details in public text.</li>
        <li>Do not copy, sell or build a database from profiles.</li>
      </ul>
      <h2>What verified means</h2>
      <p>
        It means a reviewer checked the named item against the evidence provided. It is not a guarantee, and
        you should make your own checks before you agree to anything.
      </p>
      <h2>When rules are broken</h2>
      <p>
        We may remove content and restrict or suspend accounts. We record the reason, and you can appeal. Read
        our <Link href="/safeguarding">safeguarding policy</Link> too.
      </p>
    </Article>
  );
}
