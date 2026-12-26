import 'server-only';
import type { ApiErrorBody, MeDto, ReferenceDto, Role } from '@unboxtalent/shared';
import { cookies, headers } from 'next/headers';
import { forbidden, notFound, redirect } from 'next/navigation';
import { cache } from 'react';

const base = `${(process.env.API_URL ?? 'http://localhost:4000').replace(/\/+$/, '')}/api/v1`;

export class ApiError extends Error {
  constructor(readonly body: ApiErrorBody) {
    super(body.message);
  }
}

/** Reads from the API as the current visitor. Never cached, because answers depend on who is asking. */
export async function api<T>(path: string): Promise<T> {
  const [jar, incoming] = await Promise.all([cookies(), headers()]);
  const forwarded = incoming.get('x-forwarded-for');
  const response = await fetch(base + path, {
    cache: 'no-store',
    headers: { cookie: jar.toString(), ...(forwarded && { 'x-forwarded-for': forwarded }) },
  });
  if (response.ok) return (await response.json()) as T;
  const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
  throw new ApiError(body ?? { statusCode: response.status, code: 'UNAVAILABLE', message: 'The service is not responding.' });
}

/** For pages: missing items become a 404 page and refusals become the permission page. */
export async function load<T>(path: string): Promise<T> {
  try {
    return await api<T>(path);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.body.statusCode === 404) notFound();
      if (error.body.statusCode === 401) return signIn();
      if (error.body.code.startsWith('ACCOUNT_')) redirect('/account');
      if (error.body.statusCode === 403) forbidden();
    }
    throw error;
  }
}

export async function loadOrNull<T>(path: string): Promise<T | null> {
  try {
    return await api<T>(path);
  } catch (error) {
    if (error instanceof ApiError && error.body.statusCode === 404) return null;
    throw error;
  }
}

/** Lists change rarely, so all visitors share one copy for a minute. */
export async function getReference(): Promise<ReferenceDto> {
  const response = await fetch(`${base}/reference`, { next: { revalidate: 60 } });
  if (!response.ok) throw new Error(`Reference data failed with ${response.status}`);
  return (await response.json()) as ReferenceDto;
}

export const getMe = cache(async (): Promise<MeDto | null> => {
  const jar = await cookies();
  if (!jar.getAll().some((cookie) => cookie.name.endsWith('session_token'))) return null;
  try {
    return await api<MeDto>('/users/me');
  } catch (error) {
    if (error instanceof ApiError && error.body.statusCode === 401) return null;
    throw error;
  }
});

async function signIn(): Promise<never> {
  const path = (await headers()).get('x-path') ?? '/dashboard';
  redirect(`/sign-in?next=${encodeURIComponent(path)}`);
}

/** The API enforces access on every request. This keeps people out of screens that would only show errors. */
export async function requireMe(role?: Role): Promise<MeDto> {
  const me = await getMe();
  if (!me) return signIn();
  if (role) {
    if (!me.roles.includes(role)) forbidden();
    if (me.status === 'SUSPENDED') redirect('/account');
    if (!me.onboarded && (role === 'ATHLETE' || role === 'SCOUT')) redirect('/onboarding');
  }
  return me;
}
