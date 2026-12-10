/**
 * Remembers a partner's code for 60 days and tags every WhatsApp link with it
 * (the first 8 characters — the full code goes only to Bókun).
 * The rules (format, duration, why) are in src/lib/partner-ref.ts.
 *
 * Loaded on every page by Base.astro, OUTSIDE the motion gate (main.ts): it is
 * attribution, not decoration, so it must run for reduced-motion and Save-Data
 * visitors too. src/scripts/bokun.ts imports partnerCode() from here for the
 * Bókun frames; the module runs once per page whichever loads first.
 *
 * ## Why a cookie the Worker sets, not just localStorage
 *
 * Safari (ITP) deletes everything a SCRIPT stored — localStorage and
 * document.cookie alike — after 7 days of browsing without a visit to the site.
 * A tourist who scans a hostel's QR and books ten days later on an iPhone would
 * lose the partner. A cookie set by the server's own `Set-Cookie` is not under
 * that cap, so after writing the cookie locally (instant, works offline) we ask
 * /api/ref to set the same cookie again from the server.
 */
import {
  PARTNER_COOKIE,
  PARTNER_URL_PARAMS,
  normalizePartnerCode,
  partnerCookie,
  withPartnerRef,
} from '../lib/partner-ref';

function fromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  for (const key of PARTNER_URL_PARAMS) {
    const code = normalizePartnerCode(params.get(key));
    if (code) return code;
  }
  return null;
}

function fromCookie(): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${PARTNER_COOKIE}=([^;]*)`));
  if (!match?.[1]) return null;
  try {
    return normalizePartnerCode(decodeURIComponent(match[1]));
  } catch {
    return null;
  }
}

function remember(code: string): void {
  document.cookie = partnerCookie(code, window.location.protocol === 'https:');
  // Re-set by the server (see the header). Fire-and-forget: the local cookie
  // already works, this only makes it outlive Safari's 7-day cap.
  fetch(`/api/ref?c=${encodeURIComponent(code)}`, {
    method: 'POST',
    credentials: 'same-origin',
    keepalive: true,
  }).catch(() => {});
}

/** Captured once per page view: a code in the URL wins over a stored one. */
const CODE: string | null = (() => {
  try {
    const linked = fromUrl();
    if (linked) {
      if (linked !== fromCookie()) remember(linked);
      return linked;
    }
    return fromCookie();
  } catch {
    // Cookies disabled or a sandboxed frame: no attribution, nothing breaks.
    return null;
  }
})();

/** The active partner code for this visitor, or null. */
export function partnerCode(): string | null {
  return CODE;
}

/* --- WhatsApp links ---------------------------------------------------- */

const WA = 'https://wa.me/';

/** A wa.me URL with " (ref: …)" at the end of its prefilled text. Links with
 *  no `text` are left alone on purpose: the privacy page's bare link must reach
 *  Francesco in person, and the bot only opens chats that start with a prefill. */
function tagWhatsApp(href: string, code: string): string {
  if (!href.startsWith(WA)) return href;
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return href;
  }
  const text = url.searchParams.get('text');
  if (text === null) return href;
  url.searchParams.delete('text');
  const rest = url.searchParams.toString();
  // encodeURIComponent, not URLSearchParams: the latter writes spaces as "+".
  return `${url.origin}${url.pathname}?${rest ? `${rest}&` : ''}text=${encodeURIComponent(withPartnerRef(text, code))}`;
}

function tagAll(code: string): void {
  for (const a of document.querySelectorAll<HTMLAnchorElement>(`a[href^="${WA}"]`)) {
    const tagged = tagWhatsApp(a.href, code);
    if (tagged !== a.href) a.href = tagged;
  }
  // Prefills parked on data attributes, which src/scripts/bokun.ts copies into
  // the calendar modal's WhatsApp button (tour cards, /prenota picker).
  for (const el of document.querySelectorAll<HTMLElement>('[data-bokun-wa]')) {
    const wa = el.dataset.bokunWa;
    if (wa) el.dataset.bokunWa = tagWhatsApp(wa, code);
  }
}

function init(): void {
  const code = CODE;
  if (!code) return;
  tagAll(code);
  // Belt and braces for any link whose href is swapped after load: tag it at the
  // moment it is followed. Capture phase, so it runs before the navigation.
  const onActivate = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const a = target.closest<HTMLAnchorElement>(`a[href^="${WA}"]`);
    if (!a) return;
    const tagged = tagWhatsApp(a.href, code);
    if (tagged !== a.href) a.href = tagged;
  };
  document.addEventListener('click', onActivate, true);
  document.addEventListener('auxclick', onActivate, true);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
