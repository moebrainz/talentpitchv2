import type { AthleteCardDto, ReferenceDto } from '@unboxtalent/shared';
import { ArrowRight, FileCheck2, Search, ShieldCheck } from 'lucide-react';
import Form from 'next/form';
import Link from 'next/link';
import { Button, ButtonLink } from '@/components/ui/button';
import { AthleteCard, CardGrid } from '@/features/athletes/athlete-card';
import { PlayingArea, PositionPicker } from '@/features/athletes/position-map';
import { api, getReference } from '@/lib/api-server';

const STEPS = [
  {
    title: 'Create your profile',
    text: 'Add your position, where you play and a short biography. You can stop and finish later.',
  },
  {
    title: 'Show your ability',
    text: 'Link your highlight videos, and add your teams and season statistics with where the figures came from.',
  },
  {
    title: 'Get discovered',
    text: 'Verified scouts search by position, age group, region and more. You decide what they can see.',
  },
  {
    title: 'Connect safely',
    text: 'Scouts send a request with a reason. You accept or decline. If you are under 18, your guardian decides.',
  },
];
const VALUES = [
  {
    icon: ShieldCheck,
    title: 'Scouts are checked first',
    text: 'We review a scout’s identity and organisation before they can search or make contact.',
  },
  {
    icon: FileCheck2,
    title: 'Claims carry their source',
    text: 'Every figure names its season and competition, and says whether it is self-reported or verified.',
  },
  {
    icon: Search,
    title: 'No hidden talent score',
    text: 'Players are found by position, age group and region. We never rank who is better.',
  },
];
const faq = ({ minimumAge, adultAge }: ReferenceDto['policy']) => [
  {
    q: 'Does a profile guarantee a trial?',
    a: 'No. A profile helps scouts find and assess you. It is not a promise of a trial, scholarship, contract or recruitment.',
  },
  {
    q: `I am under ${adultAge}. Can I join?`,
    a: `Yes, from age ${minimumAge}, with a parent or guardian’s consent. Your profile stays hidden until they agree, and every contact request goes to them.`,
  },
  {
    q: 'What does “verified” mean here?',
    a: 'It always names what was checked, such as one season’s statistics or a scout’s identity. It never means that everything on a profile has been confirmed.',
  },
  {
    q: 'Will my phone number or address be shown?',
    a: 'No. We do not publish contact details, schools or exact locations. Scouts only get an email address if you or your guardian choose to share it.',
  },
  {
    q: 'Someone asked me for money. What should I do?',
    a: 'Do not pay. Report them from the request or the report page. Our team reviews every report.',
  },
];

export default async function Home() {
  const [reference, featured] = await Promise.all([
    getReference(),
    api<AthleteCardDto[]>('/athletes/featured?sport=football'),
  ]);
  const football = reference.sports.find((sport) => sport.id === 'football')!;
  return (
    <>
      <section className="on-dark overflow-hidden bg-pitch-700 text-white">
        <div className="wrap grid items-center gap-10 py-12 lg:grid-cols-[1fr_30rem] lg:gap-16 lg:py-14">
          <div>
            <h1 className="text-[2.6rem] sm:text-6xl">Put your game on the record</h1>
            <p className="mt-5 max-w-xl text-lg text-white/90 sm:text-xl">
              Build a football profile with your position, videos and real season figures. Verified scouts
              across Africa can find it. Basketball players are welcome too.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/sign-up" variant="onDark" size="lg">
                Create your profile
              </ButtonLink>
              <ButtonLink href="/discover" variant="outlineOnDark" size="lg">
                Explore players
              </ButtonLink>
            </div>
            <Form action="/discover" className="mt-9 max-w-md">
              <label htmlFor="home-search" className="font-medium">
                Looking for someone?
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  id="home-search"
                  name="q"
                  type="search"
                  placeholder="Name or profile ID"
                  className="h-12 min-w-0 flex-1 rounded-control bg-white px-3.5 text-base text-ink placeholder:text-muted"
                />
                <Button type="submit" variant="outlineOnDark" className="h-12">
                  Search
                </Button>
              </div>
            </Form>
          </div>
          <div>
            <PositionPicker
              sport="football"
              positions={football.positions}
              className="mx-auto aspect-[10/12] w-full max-w-[30rem]"
            />
            <p className="mt-3 text-center text-white/85">Pick a position to see who plays there.</p>
          </div>
        </div>
      </section>

      <section aria-label="What makes a profile credible" className="border-b border-line">
        <ul className="wrap grid gap-8 py-10 md:grid-cols-3">
          {VALUES.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <Icon aria-hidden className="size-7 text-pitch-700" />
              <h2 className="mt-3 text-lg">{title}</h2>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {featured.length > 0 && (
        <section className="bg-wash py-14">
          <div className="wrap">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-3xl">Featured football players</h2>
              <Link
                href="/football"
                className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-pitch-700 hover:underline"
              >
                All football players <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
            <CardGrid>
              {featured.slice(0, 3).map((athlete) => (
                <li key={athlete.publicId}>
                  <AthleteCard athlete={athlete} />
                </li>
              ))}
            </CardGrid>
          </div>
        </section>
      )}

      <section className="wrap py-16">
        <h2 className="text-3xl">From the pitch to a scout’s shortlist</h2>
        <ol className="mt-8 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step.title} className="border-t-4 border-pitch-700 pt-4">
              <h3 className="text-xl">
                {index + 1}. {step.title}
              </h3>
              <p className="mt-1.5 text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="on-dark relative overflow-hidden bg-court-700 text-white">
        <PlayingArea
          sport="basketball"
          className="absolute -top-16 -right-10 h-[42rem] w-[34rem] rotate-12 text-white/25 max-md:hidden"
        />
        <div className="wrap relative py-16">
          <h2 className="max-w-lg text-4xl">Basketball has its own court here</h2>
          <p className="mt-4 max-w-lg text-lg text-white/90">
            Points, rebounds, wingspan and shooting hand. Basketball players get a profile made for their
            sport, with the same checks and the same protection.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href="/basketball" variant="onDark">
              Go to basketball
            </ButtonLink>
            <ButtonLink href="/sign-up" variant="outlineOnDark">
              Create a basketball profile
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="wrap grid gap-12 py-16 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl">For scouts, coaches and academies</h2>
          <p className="mt-3 max-w-prose text-muted">
            Once your identity and organisation are verified, you can:
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-5 marker:text-pitch-700">
            <li>filter by position, age group, region, team, competition level and statistics</li>
            <li>keep private shortlists and evaluation notes</li>
            <li>compare up to four players side by side</li>
            <li>send a contact request that explains who you are and why</li>
          </ul>
          <ButtonLink href="/sign-up?role=SCOUT" variant="secondary" className="mt-6">
            Apply for a scout account
          </ButtonLink>
        </div>
        <div>
          <h2 className="text-3xl">Young players come first</h2>
          <p className="mt-3 max-w-prose text-muted">
            Under-18 profiles need a parent or guardian’s consent and start off open to verified scouts only.
            There is no private messaging between adults and minors. Guardians answer every request, and they
            can hide the profile at any time.
          </p>
          <Link
            href="/safeguarding"
            className="mt-4 inline-flex min-h-11 items-center font-semibold text-pitch-700 underline underline-offset-4"
          >
            Read how we protect young players
          </Link>
        </div>
      </section>

      <section className="bg-wash py-16">
        <div className="wrap">
          <h2 className="text-3xl">Common questions</h2>
          <div className="mt-6 max-w-3xl divide-y divide-line border-y border-line">
            {faq(reference.policy).map(({ q, a }) => (
              <details key={q} className="group py-1">
                <summary className="flex min-h-12 items-center py-2 text-lg font-semibold">{q}</summary>
                <p className="max-w-prose pb-4 text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
