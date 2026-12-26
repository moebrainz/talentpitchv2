'use client';

import { MAX_COMPARE, type SportId } from '@unboxtalent/shared';
import { GitCompareArrows, X } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { Button, ButtonLink } from '@/components/ui/button';
import { plural } from '@/lib/format';

/** Players picked for comparison are remembered on this device until they are cleared. */
const key = (sport: SportId) => `unboxtalent.compare.${sport}`;
const CHANGED = 'unboxtalent:compare';
const memory = new Map<string, string>(); // Used when the browser blocks storage.

function read(sport: SportId): string {
  try {
    return localStorage.getItem(key(sport)) ?? '';
  } catch {
    return memory.get(sport) ?? '';
  }
}
function write(sport: SportId, ids: string[]) {
  memory.set(sport, ids.join(','));
  try {
    localStorage.setItem(key(sport), ids.join(','));
  } catch {
    // The copy in memory is enough for this visit.
  }
  window.dispatchEvent(new Event(CHANGED));
}
function subscribe(listener: () => void) {
  window.addEventListener(CHANGED, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener('storage', listener);
  };
}
function useCompare(sport: SportId): string[] {
  const value = useSyncExternalStore(
    subscribe,
    () => read(sport),
    () => '',
  );
  return value.split(',').filter(Boolean);
}
const compareHref = (sport: SportId, ids: string[]) => `/scout/compare?sport=${sport}&ids=${ids.join(',')}`;

export function CompareToggle({ sport, publicId, name }: { sport: SportId; publicId: string; name: string }) {
  const ids = useCompare(sport);
  const chosen = ids.includes(publicId);
  return (
    <Button
      variant={chosen ? 'primary' : 'secondary'}
      size="sm"
      aria-pressed={chosen}
      aria-label={`Compare ${name}`}
      onClick={() => {
        if (chosen)
          write(
            sport,
            ids.filter((id) => id !== publicId),
          );
        else if (ids.length >= MAX_COMPARE)
          toast.error(`You can compare up to ${MAX_COMPARE} players. Remove one first.`);
        else write(sport, [...ids, publicId]);
      }}
    >
      <GitCompareArrows aria-hidden /> {chosen ? 'Comparing' : 'Compare'}
    </Button>
  );
}

export function CompareBar({ sport }: { sport: SportId }) {
  const ids = useCompare(sport);
  if (!ids.length) return null;
  return (
    <div
      role="region"
      aria-label="Players to compare"
      className="sticky bottom-3 z-30 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-card bg-pitch-950 px-4 py-3 text-white shadow-raised on-dark"
    >
      <p>
        <strong>{plural(ids.length, 'player')}</strong> chosen
        {ids.length < 2 && '. Choose one more to compare.'}
      </p>
      <div className="flex gap-2">
        <Button variant="outlineOnDark" size="sm" onClick={() => write(sport, [])}>
          <X aria-hidden /> Clear
        </Button>
        {ids.length > 1 && (
          <ButtonLink variant="onDark" size="sm" href={compareHref(sport, ids)}>
            Compare
          </ButtonLink>
        )}
      </div>
    </div>
  );
}

/** Opens whatever is picked when the compare page is visited without a list in its address. */
export function PickedLink({ sport }: { sport: SportId }) {
  const ids = useCompare(sport);
  return ids.length > 1 ? (
    <ButtonLink href={compareHref(sport, ids)}>Compare your {plural(ids.length, 'chosen player')}</ButtonLink>
  ) : (
    <ButtonLink href={`/scout/discover?sport=${sport}`}>Find players</ButtonLink>
  );
}
