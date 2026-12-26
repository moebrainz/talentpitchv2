import Form from 'next/form';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

/** Filters for admin lists, as a plain GET form so every view has its own address. */
export function FilterBar({ path, children }: { path: string; children: ReactNode }) {
  return (
    <Form
      action={path}
      className="mb-5 grid items-end gap-3 rounded-card border border-line bg-white p-4 xs:grid-cols-2 lg:grid-cols-4"
    >
      {children}
      <div className="flex items-center gap-3">
        <Button type="submit">Filter</Button>
        <Link href={path} className="px-2 py-2 font-semibold text-pitch-700 underline underline-offset-4">
          Clear
        </Link>
      </div>
    </Form>
  );
}
export const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? '';
