import type { Metadata } from 'next';
import { Article, ContactLine } from '@/features/site/article';

export const metadata: Metadata = { title: 'Privacy' };

export default function Privacy() {
  return (
    <Article draft title="Privacy notice" intro="What we collect, who sees it, and how you stay in control.">
      <h2>What we collect</h2>
      <ul>
        <li>Account details: your name, email address and a one-way scrambled form of your password.</li>
        <li>
          Player details: display name, date of birth, country, state, sport, position, and whatever else you
          choose to add.
        </li>
        <li>Guardian details: name, email address, relationship, and the consent you gave and when.</li>
        <li>Scout details: name, job title, organisation and the documents you upload as proof.</li>
        <li>Activity: contact requests, reports, reviewers’ decisions and a security log.</li>
      </ul>
      <h2>Who can see it</h2>
      <ul>
        <li>
          Your public profile shows only what you allow. It never shows your date of birth, email address,
          account name or documents.
        </li>
        <li>
          School names are replaced with “School team” for everyone except you, your guardian and our
          reviewers.
        </li>
        <li>
          Documents you upload as proof are seen only by our reviewers, and each time one is opened it is
          logged.
        </li>
        <li>
          Your email address is shared with a scout only if you, or your guardian, tick the box when accepting
          a request.
        </li>
      </ul>
      <h2>Profile views</h2>
      <p>
        We count views so that players can see interest over time. Instead of who looked, we store a scrambled
        code that changes every day. Players only ever see totals.
      </p>
      <h2>Photos and videos</h2>
      <p>
        We remove location and camera details from every photo. Videos stay on YouTube or Vimeo. A preview
        picture may load from YouTube, and nothing else loads from either until you press play.
      </p>
      <h2>Your choices</h2>
      <ul>
        <li>Change or hide parts of your profile at any time.</li>
        <li>Ask us to correct something you cannot edit yourself.</li>
        <li>Guardians can withdraw consent, which hides the profile at once.</li>
        <li>
          Delete your account. Everything is hidden straight away and erased after a waiting period. The
          security log keeps a record that actions took place, without your personal details.
        </li>
      </ul>
      <h2>Contact</h2>
      <ContactLine kind="SUPPORT" />
    </Article>
  );
}
