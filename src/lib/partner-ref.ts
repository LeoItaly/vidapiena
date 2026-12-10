/**
 * Partner code ("Partner Vidapiena", Pacchetto 3 — Francesco's choice of 10 Dec 2026).
 *
 * A partner (hostel, pousada, concierge, host…) shares a link to any page of the
 * site carrying `?trackingCode=CODE` — the link Bókun itself gives each partner
 * (`?ref=CODE` is accepted too). The site remembers the code for 60 days — the
 * last link opened wins — and hands it on:
 *
 * - to every Bókun widget frame, UNCHANGED, as the `trackingCode` query
 *   parameter. Bókun's code is a fixed 32-character hex string it generates
 *   itself (seen on the first partners, 10/12/2026), so the site never
 *   rewrites it — not even its case. That is
 *   exactly what Bókun's own BokunWidgetsLoader.js does (read off its source on
 *   10/12/2026: it appends `trackingCode` to every widget and checkout URL it
 *   builds), and it is how Bókun's "Referral tracking" credits the sale to the
 *   partner. We don't run the loader — see src/lib/bokun.ts — so
 *   src/scripts/bokun.ts adds the parameter itself, in widgetUrl();
 * - to every prefilled WhatsApp text, as a trailing ` (ref: XXXXXXXX)` — the
 *   FIRST 8 CHARACTERS of the code, so the customer's message stays readable.
 *   The format is FIXED (`PIANO UNICO`, §6, 10/12/2026): the WhatsApp bot's entry
 *   gate (whatsapp-bot/src/entry.js, another project) reads it and looks it up
 *   as a short code or as the prefix of a Bókun code. Change it in both places
 *   or not at all.
 *
 * This file is pure (no DOM, no platform), so the browser script
 * (src/scripts/partner-ref.ts) and the Worker endpoint (src/pages/api/ref.ts)
 * share one definition of what a valid code is.
 */

/** Letters, digits and dashes, 2–40 characters — a Bókun code is 32 hex digits.
 *  Same range the bot accepts after "(ref: ". */
export const PARTNER_CODE_RE = /^[A-Za-z0-9-]{2,40}$/;

/** Query parameters a partner link may carry, in priority order. `trackingcode`
 *  (lower case) because Bókun's loader accepts it too. */
export const PARTNER_URL_PARAMS = ['trackingCode', 'trackingcode', 'ref'] as const;

/** First-party cookie holding the code. Only the code — nothing about the visitor. */
export const PARTNER_COOKIE = 'vp_ref';

/** 60 days, in seconds — the window the partner proposal promises. */
export const PARTNER_MAX_AGE = 60 * 24 * 60 * 60;

/**
 * A partner code as it arrived, trimmed — or null if it isn't one. Never
 * re-cased: Bókun matches the code it generated, and its codes are lower-case.
 */
export function normalizePartnerCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const code = raw.trim();
  return PARTNER_CODE_RE.test(code) ? code : null;
}

/** How many characters of the code go into the WhatsApp text. */
export const WHATSAPP_REF_LENGTH = 8;

/** The "(ref: …)" tag for a code: its first 8 characters (all of a shorter one). */
export function partnerRefTag(code: string): string {
  return `(ref: ${code.slice(0, WHATSAPP_REF_LENGTH)})`;
}

/** A trailing "(ref: …)" already on a text — replaced, never stacked. */
const REF_TAIL = /\s*\(ref: [A-Za-z0-9-]{2,40}\)\s*$/;

/** The prefilled WhatsApp text with the partner tag at the end (or unchanged with no code). */
export function withPartnerRef(text: string, code: string | null): string {
  if (!code) return text;
  return `${text.replace(REF_TAIL, '')} ${partnerRefTag(code)}`;
}

/** Set-Cookie / document.cookie value for a code. `secure` only on https: a
 *  Secure cookie on plain-http localhost is silently dropped by some browsers. */
export function partnerCookie(code: string, secure: boolean): string {
  return `${PARTNER_COOKIE}=${code}; Max-Age=${PARTNER_MAX_AGE}; Path=/; SameSite=Lax${secure ? '; Secure' : ''}`;
}
