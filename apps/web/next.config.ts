import type { NextConfig } from 'next';
import { fileURLToPath } from 'node:url';

const api = (process.env.API_URL ?? 'http://localhost:4000').replace(/\/+$/, '');

const config: NextConfig = {
  poweredByHeader: false,
  experimental: { authInterrupts: true },
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
  outputFileTracingRoot: fileURLToPath(new URL('../../', import.meta.url)),
  // The browser only ever talks to this origin, so session cookies stay first-party.
  // On Vercel, vercel.json sends these requests to the API before they get here.
  rewrites: async () =>
    process.env.VERCEL ? [] : [{ source: '/api/v1/:path*', destination: `${api}/api/v1/:path*` }],
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'x-content-type-options', value: 'nosniff' },
        { key: 'x-frame-options', value: 'DENY' },
        { key: 'referrer-policy', value: 'strict-origin-when-cross-origin' },
        { key: 'permissions-policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
        ...(process.env.NODE_ENV === 'production'
          ? [{ key: 'strict-transport-security', value: 'max-age=63072000; includeSubDomains' }]
          : []),
      ],
    },
  ],
};
export default config;
