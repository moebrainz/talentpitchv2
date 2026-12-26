import type { Metadata } from 'next';
import Link from 'next/link';
import { Article, ContactLine } from '@/features/site/article';

export const metadata: Metadata = { title: 'Help and contact' };

export default function Help() {
  return (
    <Article title="Help and contact" intro="Answers to the things people ask most.">
      <h2>I did not get my confirmation email</h2>
      <p>
        Check your spam folder. Then try to <Link href="/sign-in">sign in</Link>, and we will offer to send a
        new link.
      </p>
      <h2>My profile is still in review</h2>
      <p>
        A person reads every profile before it is published. You will get a notification and an email with the
        decision. If something needs to change, they will tell you what.
      </p>
      <h2>My guardian did not get the invitation</h2>
      <p>
        Open Account and privacy in your dashboard, check their email address, and send it again. Only the
        newest link works.
      </p>
      <h2>Which videos can I add?</h2>
      <p>
        Links from YouTube and Vimeo. Upload your video there first, then paste the link here. Unlisted videos
        work. Private ones do not.
      </p>
      <h2>A decision about me seems wrong</h2>
      <p>
        For a verification, read the reviewer’s note and submit again with better evidence. If your account
        was restricted, you can appeal from your account page.
      </p>
      <h2>My date of birth is wrong</h2>
      <p>
        You cannot change it yourself, because it decides how we protect you.{' '}
        <Link href="/report?type=ACCOUNT&category=CORRECTION_REQUEST">Ask us to correct it</Link>.
      </p>
      <h2>Contact us</h2>
      <ContactLine kind="SUPPORT" />
    </Article>
  );
}
