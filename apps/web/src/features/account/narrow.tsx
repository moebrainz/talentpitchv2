import type { ReactNode } from 'react';

export function Narrow({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex-1 bg-wash">
      <div className="wrap max-w-xl py-10 sm:py-14">
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {intro && <p className="mt-2 text-muted">{intro}</p>}
        <div className="mt-6 rounded-card border border-line bg-white p-5 sm:p-7">{children}</div>
      </div>
    </div>
  );
}
