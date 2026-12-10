/**
 * POST /api/ref?c=CODE — sets the partner cookie from the server.
 *
 * Called by src/scripts/partner-ref.ts right after a visitor lands from a
 * partner link. The browser already wrote the same cookie itself; this copy
 * exists only because Safari caps script-written storage at 7 days, and a
 * cookie from a `Set-Cookie` header is not under that cap — so the 60 days the
 * partner was promised hold on iPhones too. See src/lib/partner-ref.ts.
 *
 * Same-origin only: a cross-site page must not be able to plant a partner code
 * in a visitor's browser from the background ("cookie stuffing").
 */
import type { APIRoute } from 'astro';
import { normalizePartnerCode, partnerCookie } from '../../lib/partner-ref';

export const prerender = false;

export const POST: APIRoute = ({ request, url }) => {
  if (request.headers.get('origin') !== url.origin) {
    return new Response(null, { status: 403, headers: { 'cache-control': 'no-store' } });
  }
  const code = normalizePartnerCode(url.searchParams.get('c'));
  if (!code) {
    return new Response(null, { status: 400, headers: { 'cache-control': 'no-store' } });
  }
  return new Response(null, {
    status: 204,
    headers: {
      'set-cookie': partnerCookie(code, url.protocol === 'https:'),
      'cache-control': 'no-store',
    },
  });
};
