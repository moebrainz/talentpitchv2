import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/button';
import { Article } from '@/features/site/article';

export const metadata: Metadata = { title: 'How it works' };

export default function HowItWorks() {
  return (
    <Article
      title="How unboxtalent works"
      intro="One place for a player’s record, and one safe way for a scout to make contact."
    >
      <h2>If you are a player</h2>
      <p>
        Create an account, choose football or basketball, and add your position. You can save at any point and
        come back. Then add the things scouts look for: videos, teams and season figures.
      </p>
      <p>
        When the required parts are done, submit your profile. A reviewer checks it before anyone else can see
        it. You choose whether it is open to everyone, to verified scouts only, or hidden.
      </p>
      <h2>If you are a parent or guardian</h2>
      <p>
        A player who is under age names you when they sign up. We email you a link. Nothing is visible until
        you agree. You decide who can see the profile and whether scouts may ask to make contact. Every
        request comes to you, and you can withdraw consent at any time.
      </p>
      <h2>If you are a scout, coach or recruiter</h2>
      <p>
        Tell us who you are and which organisation you represent, and upload proof. Once a reviewer has
        verified both, you can search with full filters, keep shortlists, compare players, write private notes
        and send contact requests.
      </p>
      <h2>What the labels mean</h2>
      <ul>
        <li>
          <strong>Self-reported:</strong> the player entered it and nobody has checked it.
        </li>
        <li>
          <strong>Record verified:</strong> a reviewer checked that one season record against evidence.
        </li>
        <li>
          <strong>Team verified:</strong> a reviewer checked that the player belonged to that team.
        </li>
        <li>
          <strong>Identity verified:</strong> a reviewer checked the player’s identity document. It says
          nothing about their statistics.
        </li>
      </ul>
      <p>If a player edits a verified record, it goes back to self-reported until it is checked again.</p>
      <h2>How search results are ordered</h2>
      <p>
        By the order the scout picks: recently updated, most complete, newest or name. There is no talent
        score, and players cannot pay to appear higher.
      </p>
      <div className="mt-8">
        <ButtonLink href="/sign-up" className="text-white! no-underline!">
          Create your profile
        </ButtonLink>
      </div>
    </Article>
  );
}
