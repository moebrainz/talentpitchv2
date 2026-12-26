import type { Metadata } from 'next';
import { Article } from '@/features/site/article';

export const metadata: Metadata = { title: 'About' };

export default function About() {
  return (
    <Article
      title="Good players should be findable"
      intro="unboxtalent gives emerging African athletes a credible sports record, and gives legitimate scouts a safe way to find them."
    >
      <p>
        Many talented players never get seen because there is no reliable record of what they have done. Many
        families have been let down by people who only claimed to be scouts. We work on both problems at once.
      </p>
      <h2>What we stand for</h2>
      <ul>
        <li>
          <strong>Evidence over hype.</strong> Figures carry their season, competition and source, and we say
          plainly what has been checked.
        </li>
        <li>
          <strong>Safety by design.</strong> Young players are protected by how the platform works, not only
          by its rules.
        </li>
        <li>
          <strong>Made for phones.</strong> Photos are made smaller before they are sent, and videos load only
          when you press play.
        </li>
        <li>
          <strong>Nigeria first, Africa next.</strong> We begin with Nigerian football. Basketball is the
          second sport on the same platform.
        </li>
      </ul>
      <h2>What we do not do</h2>
      <p>
        We do not rate talent with an algorithm, broker transfers, take agent fees, run betting, or promise
        trials and contracts.
      </p>
    </Article>
  );
}
