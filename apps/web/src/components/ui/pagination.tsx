import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ButtonLink } from './button';
import { toQuery } from '@/lib/format';

export function Pagination({
  page,
  pageSize,
  total,
  path,
  params,
}: {
  page: number;
  pageSize: number;
  total: number;
  path: string;
  params: Record<string, string | string[] | undefined>;
}) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  const to = (target: number) => path + toQuery({ ...params, page: target > 1 ? target : undefined });
  return (
    <nav aria-label="Pages" className="mt-8 flex items-center justify-between gap-3">
      {page > 1 ? (
        <ButtonLink variant="secondary" size="sm" href={to(page - 1)}>
          <ChevronLeft aria-hidden /> Previous
        </ButtonLink>
      ) : (
        <span />
      )}
      <p className="text-sm text-muted" aria-current="page">
        Page {page} of {pages}
      </p>
      {page < pages ? (
        <ButtonLink variant="secondary" size="sm" href={to(page + 1)}>
          Next <ChevronRight aria-hidden />
        </ButtonLink>
      ) : (
        <span />
      )}
    </nav>
  );
}
