import './globals.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Toaster } from 'sonner';
import { Footer, Header } from '@/features/site/header';
import { getMe, getReference } from '@/lib/api-server';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? 'http://localhost:3000'),
  title: { default: 'unboxtalent: African football and basketball talent', template: '%s | unboxtalent' },
  description:
    'Structured, evidence-backed football and basketball profiles for African athletes, open to verified scouts.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#ffffff' };

export default async function RootLayout({ children }: { children: ReactNode }) {
  // The shell still renders when the API is down, so the error page has somewhere to appear.
  const [me, reference] = await Promise.all([getMe().catch(() => null), getReference().catch(() => null)]);
  return (
    <html lang="en-NG">
      <body className="flex min-h-dvh flex-col" suppressHydrationWarning>
        {reference?.announcement && (
          <p className="bg-court-100 px-4 py-2 text-center font-medium text-ink">{reference.announcement}</p>
        )}
        <Header me={me} />
        <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
          {children}
        </main>
        <Footer />
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
