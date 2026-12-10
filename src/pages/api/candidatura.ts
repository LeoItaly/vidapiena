/**
 * POST /api/candidatura — a "Guadagna con Vidapiena" partner application.
 *
 * The application goes to Francesco on Telegram (he decides who joins; Leo then
 * creates the partner on Bókun). Nothing is stored on the site: the message is
 * the only copy. Rules and message text: src/lib/partner-application.ts.
 *
 * Turnstile is off on this site, so the defences are, in order:
 * 1. same-origin only (Origin header must be this site);
 * 2. body capped at 8 KB before parsing;
 * 3. honeypot + minimum fill time — a bot gets a plain "ok" and nothing is sent,
 *    so it learns nothing;
 * 4. at most 3 applications per IP (IPv6 /64) per minute — PARTNER_RL binding.
 *
 * CPU: nothing here walks a buffer bigger than 8 KB, well inside the free
 * plan's 10 ms; the Telegram call is network I/O, which does not count.
 *
 * Secrets: PARTNER_TELEGRAM_TOKEN + PARTNER_TELEGRAM_CHATS (see astro.config.mjs).
 * Without them, `astro dev` runs in TEST MODE (logs the message, answers
 * `{ ok: true, test: true }`) and production answers "not active yet".
 */
import type { APIRoute } from 'astro';
import { PARTNER_TELEGRAM_CHATS, PARTNER_TELEGRAM_TOKEN } from 'astro:env/server';
import { MAX_BODY_BYTES, judgeApplication, telegramText } from '../../lib/partner-application';
import { ipBucket } from '../../lib/admin/rate-limit';
import { getClientIp, getPartnerLimiter } from '../../lib/admin/runtime';

export const prerender = false;

type ErrorCode = 'origine' | 'formato' | 'campi' | 'troppi' | 'non-attivo' | 'invio';

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

const fail = (status: number, error: ErrorCode, extra: Record<string, unknown> = {}): Response =>
  json(status, { ok: false, error, ...extra });

async function sendTelegram(token: string, chats: string[], text: string): Promise<boolean> {
  const results = await Promise.all(
    chats.map(async (chat) => {
      try {
        const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ chat_id: chat, text, link_preview_options: { is_disabled: true } }),
          signal: AbortSignal.timeout(8000),
        });
        // Status only: never log the token (it is in the URL) or the applicant.
        if (!res.ok) console.warn(`[partner] telegram ${res.status} for one chat`);
        return res.ok;
      } catch (err) {
        console.warn('[partner] telegram unreachable:', err instanceof Error ? err.name : 'error');
        return false;
      }
    }),
  );
  // Delivered if at least one chat got it: a second recipient being down must
  // not tell the applicant to try again and produce a duplicate for the first.
  return results.some(Boolean);
}

export const POST: APIRoute = async (context) => {
  const { request, url } = context;

  if (request.headers.get('origin') !== url.origin) return fail(403, 'origine');

  const declared = Number(request.headers.get('content-length') ?? 0);
  if (declared > MAX_BODY_BYTES) return fail(413, 'formato');
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return fail(413, 'formato');

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, 'formato');
  }

  const verdict = judgeApplication(body);
  if (verdict.kind === 'bot') {
    console.log('[partner] dropped: honeypot or too fast');
    return json(200, { ok: true });
  }
  if (verdict.kind === 'invalid') return fail(400, 'campi', { fields: verdict.fields });

  const limiter = getPartnerLimiter();
  if (limiter) {
    try {
      const { success } = await limiter.limit({ key: `partner:${ipBucket(getClientIp(context))}` });
      if (!success) return fail(429, 'troppi');
    } catch (err) {
      console.warn('[partner] rate-limit check failed:', err instanceof Error ? err.message : err);
    }
  } else {
    console.warn('[partner] no PARTNER_RL binding — application throttling is not active');
  }

  const text = telegramText(verdict.application);
  const token = PARTNER_TELEGRAM_TOKEN?.trim();
  const chats = (PARTNER_TELEGRAM_CHATS ?? '')
    .split(',')
    .map((c) => c.trim())
    .filter((c) => /^-?\d{5,20}$/.test(c));

  if (!token || chats.length === 0) {
    if (import.meta.env.DEV) {
      console.log(`[partner] TEST MODE — Telegram not configured, this would be sent:\n${text}`);
      return json(200, { ok: true, test: true });
    }
    console.warn('[partner] PARTNER_TELEGRAM_TOKEN / PARTNER_TELEGRAM_CHATS not set');
    return fail(503, 'non-attivo');
  }

  const sent = await sendTelegram(token, chats, text);
  return sent ? json(200, { ok: true }) : fail(502, 'invio');
};
