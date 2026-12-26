import { fromNodeHeaders } from 'better-auth/node';
import type { Request, Response } from 'express';

export const toHeaders = (request: Request): Headers => fromNodeHeaders(request.headers);

export function forwardCookies(headers: Headers, response: Response): void {
  for (const cookie of headers.getSetCookie()) response.append('set-cookie', cookie);
}
