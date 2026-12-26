'use client';

import { useEffect } from 'react';

/** Counts a view once the page has really been opened, so link previews and prefetching are left out. */
export function RecordView({ publicId, fromSearch }: { publicId: string; fromSearch: boolean }) {
  useEffect(() => {
    void fetch(`/api/v1/athletes/${publicId}/views${fromSearch ? '?from=search' : ''}`, {
      method: 'POST',
      keepalive: true,
    }).catch(() => undefined);
  }, [publicId, fromSearch]);
  return null;
}
