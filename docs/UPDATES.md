# Work Log

> Newest first. One entry per working session.

## 2026-12-13 — Partner Vidapiena cancelled: A2 reverted ↩️

Francesco dropped the "Partner Vidapiena" package (13/12, via Leo): only the Meta ads stay, and they lead
straight to WhatsApp, not to the site. `git revert` of `5175e29` (history kept): gone are the `vp_ref` cookie,
`/api/ref`, `/api/candidatura`, `/guadagna/` + `/en/guadagna/`, the footer link, `trackingCode` on the Bókun
frames, `(ref: …)` on WhatsApp prefills, the `PARTNER_RL` binding, the `PARTNER_TELEGRAM_*` env schema and
the privacy changes — every file except this log is byte-identical to `18e9e9e`. Secrets
`PARTNER_TELEGRAM_TOKEN` / `PARTNER_TELEGRAM_CHATS` deleted from the Worker (the token is the Telegram
assistant's: only the site's copy was removed, nothing revoked). The 10/12 entry below stays as history.

## 2026-12-10 — Partner Vidapiena: partner code + "Guadagna con Vidapiena" page 🤝

Francesco chose **Pacchetto 3 "Partner Vidapiena"** (10/12). Two things on this site, built only from the
partner proposal PDF (`Context Knowledge/Piano Partner + Meta Ads/`, local). Built on branch
`partner-vidapiena`; **live since 10/12** — fast-forwarded to `main` with Leo's OK (commit `5175e29`), CI deploy
green. Checked live: `/guadagna/` and `/en/guadagna/` 200 with their titles, footer link, privacy mentions
`vp_ref`, the `partner-ref` chunk is served; `POST /api/ref` same-origin → 204 + `Set-Cookie … Secure`,
no/other Origin → 403, bad code → 400; `/api/candidatura` without Origin → 403, empty body → 400 with all
seven fields, valid body → **503 `non-attivo`** (secrets not set yet: expected). The real attribution test
(plan B2) has not been done.

**1. Partner code, remembered 60 days.** Any page opened with `?trackingCode=CODE` (or `?ref=CODE`) stores the
code exactly as written (`[A-Za-z0-9-]{2,40}`, no re-casing; last link wins). The real codes are the ones
Bókun generates for each partner (32 lowercase hex characters, not editable), so the site must never change
them:
- `src/lib/partner-ref.ts` — the rules (pure). `src/scripts/partner-ref.ts` — loaded by `Base.astro` on every
  page, outside the motion gate: writes cookie `vp_ref` (60 days) and asks **`POST /api/ref`** to set the same
  cookie from the server — Safari deletes script-written storage after 7 days without a visit, a `Set-Cookie`
  is not under that cap. `/api/ref` is same-origin only (no cookie stuffing from other sites).
- **Bókun:** `scripts/bokun.ts` → `widgetUrl()` adds the **whole** `trackingCode=CODE` to every frame it builds (tour rail,
  modal, `/prenota` stage, checkout, receipt). Verified first in Bókun's own loader source: `Ff()` in
  `BokunWidgets.<hash>.js` appends `trackingCode` (read from the page URL or its cookie) to every widget and
  checkout URL — so this is the same thing the official loader does. Bókun's help pages were unreachable
  (expired certificate) on 10/12.
- **WhatsApp:** every `wa.me` link that has a prefilled `text` gets ` (ref: <first 8 characters of the code>)`
  at the end (also the `data-bokun-wa` prefills the calendar modal copies) — 32 hex characters are too long
  to sit in a chat, 8 are enough for Francesco to tell partners apart. A tag already there is replaced, never
  doubled. **The format is fixed**: the WhatsApp bot (other session) accepts `(ref: [A-Za-z0-9-]{2,40})`
  case-insensitively, which also covers a partner's own short wa.me code. Bare `wa.me` links (privacy page)
  are left alone on purpose.

**2. `/guadagna/` · `/en/guadagna/` — "Guadagna con Vidapiena / Earn with Vidapiena".** `PartnerPage.astro`,
copy in `dict.partner`: who it's for, how it works (link + QR, 60 days, counts on WhatsApp too, Monday email,
paid by the 10th), what you earn (example computed from `tours.ts`: Vidigal × 2 = R$660, 10% = R$66), the
rules in short, and the application form. **No discount for partners' customers is mentioned anywhere**
(Viator parity); the standard % is not decided yet, so the page only says "I set it for each partner".
Footer: "Diventa partner / Become a partner" next to Privacy.
- **Form → `POST /api/candidatura`** (on demand) → **Telegram Bot API** to Francesco. Nothing stored on the
  site. Defences (Turnstile is off): same-origin, 8 KB cap, honeypot `sito` + minimum 3 s fill time (bots get
  a silent "ok"), **`PARTNER_RL`** rate-limit binding (3 per IP /64 per minute, `namespace_id` 1002).
  Message text is built by code, plain text (no parse_mode).
- **Secrets (Leo, not set yet):** `PARTNER_TELEGRAM_TOKEN` + `PARTNER_TELEGRAM_CHATS` — see HOSTING.md.
  Without them: **test mode** under `astro dev` (logs the message, the page says "modalità di prova");
  "not active yet" error with the email fallback in production.
- Phone `pattern` trap: browsers compile `pattern` with the `v` flag, where `(`, `)`, `-` inside a class
  must be escaped — the first version was silently ignored (console error only).
- Native radios/checkbox rendered as dark discs: the site is `color-scheme: dark` → the form sets `light`.

**Privacy (`/privacy`, `UPDATED` → 2026-12-10):** the site no longer says "no cookies of its own" — it now
describes the one `vp_ref` cookie; new section **`#partner` / `#partners`** (LGPD: data collected by the
form, sent to Telegram and not stored, Bókun partner record, Pix/PayPal/Wise, art. 7 II and V, 6-month
deletion of rejected applications — ⚠️ the 6 months is a proposal for Leo to confirm); providers list:
Bókun partner records, Telegram applications.

**Verified on the dev server (10/12)** with a fake Bókun-shaped code `0123456789abcdef0123456789abcdef`:
`/?trackingCode=…` → cookie `vp_ref` = the full code + `/api/ref` 204; calendar modal iframe `src` carries
the full 32-character code; every wa.me link on the home page and in the modal ends `(ref: 01234567)` (`%20`
spaces, not `+`); `/en/prenota/?tour=rocinha` opened later with no param → stage iframe still carries the full
code and the wa.me prefill ends `(ref: 01234567)`. Earlier run: `?ref=` on `/prenota` replaces the stored
code (last link wins); invalid `?ref=a<b` ignored; `/api/ref` without Origin / from another origin → 403.
Form (EN, test mode) → success panel + the Italian Telegram text in the log; server field errors shown
inline; 4th submit in a minute → 429 "Troppi invii"; honeypot / too fast → silent ok. Mobile 375 px: no
horizontal scroll. `SITE_ORIGIN=https://riovidapiena.com npm run build` (astro check + build + verify)
green after the last change.

**Not done here (Leo + main session):** the real attribution test — test partner on Bókun + a paid and
refunded booking from a partner link — see `PIANO UNICO`, A2 / B2 / §8.

## 2026-11-28 — Tavares Bastos: Civitatis listing added to `otaLinks` 🔗

Civitatis activity `224208` (*Tour di Tavares Bastos, la favela del FIFA Street*, Italian only) is live
and connected to Bókun (`1243795`), so `src/data/tours.ts` → `tavares.otaLinks.civitatis` =
`https://www.civitatis.com/it/rio-de-janeiro/tour-favela-tavares-bastos/`. `otaLinks` feeds only JSON-LD
`sameAs` (home `JsonLd.astro` + `TourPage.astro`), so nothing visible changes. Commit `ffe10d1`, CI deploy
green; verified live on `/`, `/tour/favela-tour-tavares-bastos/` and its `/en/` twin. Back-office record:
`Context Knowledge/OTA-LINKS.md` (28 Nov banner).

## 2026-11-04 — Fulni-ô: no more "herbal bath" / "medicinal plants" anywhere 🌿

GetYourGuide rejected the Fulni-ô product ("Remove mention of drugs": gathering medicinal plants and
herbal baths count as restricted activities). Leo decided to drop that wording on every channel, so the
site now matches Bókun, Viator and GYG: day 2 is "body painting and the community's traditions", day 3
"the forest, the sacred trees, a bath in the waterfall"; the spiritual-moments FAQ names only the
healing/meditation circles and "the community's ceremonies". Touched: `src/i18n/{it,en}.ts` (tour
longDesc + FAQ), the Fulni-ô blog pair (day list, photo alt, spiritual paragraph), `src/data/gallery-alt.ts`
(photo 04 alt). Python edits had re-saved the files with CRLF, which made `verify-build` report the blog
post as having no description — normalised back to LF (see `.gitattributes`). `npm run build` green.

## 2026-11-03 — Fifth tour: Imersão Fulni-ô (`/tour/imersao-fulni-o/`) 🌿

Francesco's new 5-day / 4-night trip with the Fulni-ô indigenous people in Águas Belas (Pernambuco),
departing from Recife. Added end to end with the `add-tour-package` skill; every fact and all the IT/EN
copy come from `Context Knowledge/Imersao Fulni-o/Imersao Fulni-o - Testi Pubblicati e Decisioni.md`
(§0 facts, §1 IT, §2 EN — several facts are marked [IPOTESI] there, pending Francesco).

- **`src/data/tours.ts`:** `TourId` + `'fulnio'`, slug `imersao-fulni-o`, `P5D`, min 2 / max 10,
  R$5.490 / **€960**, no child price, no tiers, `otaLinks: {}` (listings being created, not live),
  `meetingPoint` "Aeroporto di Recife (REC)". Three new optional fields: **`durationDays`** (multi-day
  label), **`meetingCity`** (JSON-LD `addressLocality` + llms-full; default Rio) and **`sharedFaq`**
  (`false` keeps the favela/Rio `faqCommon` block off a page — the Fulni-ô page shows only its own 6 FAQ,
  which carry its own 30/15-day cancellation terms instead of the Rio 48 h rule).
- **Duration labels:** new `durationLabel(dict, tour)` in `src/i18n/index.ts` + `dict.tours.days()` in
  both dictionaries; every surface that printed `dict.tours.hours(tour.durationHours)` now goes through
  it (TourPage facts row + "other tours", BookingRail, TourCard, BookPage, llms-full.txt) → "5 giorni"
  / "5 days", never "120 ore".
- **⚠️ `bokunId: 0` — the Bókun product does not exist yet.** New `hasBokunCalendar(tour)` in
  `src/lib/bokun.ts` (`bokunId > 0`). With 0: BookingRail shows price + WhatsApp + the new
  `booking.calendarPending` note instead of the inline calendar; TourBooking shows the "Prenotazione
  online in arrivo / Online booking coming soon" block instead of the calendar CTA; TourCard renders no
  calendar icon; `/prenota` lists only the four Rio tours. **To switch the widget on: set the real
  Bókun experience id in `tours.ts` — nothing else to change.**
- **Photos:** `media/imersao-fulni-o-vidapiena/` → manifest + `npm run photos`: `tour-fulnio` (card,
  1200, 246 KB), `fulnio-01` (hero, 1500, 356 KB), `fulnio-04` (317 KB), `fulnio-97` (385 KB),
  `fulnio-99` (1000, 397 KB). Alt texts in `gallery-alt.ts`. The card image reuses the hero source
  (foto-01 is the only landscape frame).
- **Ripple (IT + EN):** `tours.heading` → "I cinque tour / The five tours"; `tours.sub` and
  `contact.logisticsItems[0]` now say departures are daily *in Rio* (Fulni-ô: Saturdays, on request,
  30 days ahead); `finalCta.sub`; home + about meta descriptions and `about.story[1]` name the trip;
  `hero.kicker` stays on one line by dropping the least-known name (Tavares Bastos) per the skill —
  revert if Leo prefers the wrap; `llms.txt` heading + full bullet + key facts; `related.ts`
  `EXTRA_TOUR_POSTS.fulnio: []`. Favela enumerations and every "four OTA platforms" string untouched.
- **Blog pair:** `fulni-o-chi-sono-e-come-si-visitano` (IT + EN, `relatedTour: fulnio`, cover
  `tour-fulnio`) — "Chi sono i Fulni-ô e come si visita la loro comunità".
- **Compliance:** no traditional medicine or substance is named anywhere on the site; spiritual
  moments are "facoltativi e guidati dalla comunità"; never "tribù".
- **Grid:** five cards in a 2-column grid → the last card sits alone, full width, on the final row.
- Pending: Bókun id, OTA links, `Context Knowledge/note tours.md` (parent agent), Francesco's
  confirmation of the [IPOTESI] facts.

## 2026-10-16 — Privacy policy: `/privacy` · `/en/privacy` 🔒

Meta's App Review (Francesco's portfolio becoming a WhatsApp Tech Provider, so the bot can move to
his real number with coexistence) asks for a **Privacy Policy URL**, and the site had none. The page
also serves customers: the WhatsApp bot handles personal data.

- **New page** `components/pages/PrivacyPage.astro` + `pages/privacy.astro` + `pages/en/privacy.astro`
  (EN twin, hreflang pair, in the sitemap). `PageHero` → "last updated" line → table of contents →
  11 sections on paper, `max-w-prose`. Copy in `dict.privacy` (`it.ts` / `en.ts`), first person,
  plain words. The update date is the `UPDATED` constant in the component.
- **Every fact was read off the code before writing it**, not assumed: KV durations from
  `whatsapp-bot/src/index.js` (conversation 2 h after the last message, last 12 messages; booking
  proposal 1 h; tour booked in chat until 3 days after the tour; first contact / chat opened from the
  site 30 days; handed-over or muted chat 24 h; counters 2 days); voice notes → Workers AI and never
  saved, photos → Claude and never saved, videos/documents/stickers not opened (`media.js`,
  `messages.js`); Telegram alerts carry number + reason + last message, and name + email for chat
  bookings (`telegram-assistant` `handoffText`); email alerts carry sender + subject only
  (`email.js`). No analytics: `Base.astro`'s slot is empty and the live riovidapiena.com HTML has no
  beacon and sets no cookie.
- **Leo's decisions (16/10):** no CNPJ on the page (still blocked by `verify-build.mjs`); contact =
  **email + WhatsApp**. The mailbox is now `SITE.email` (`vidapiena-riotours@outlook.com`), shown
  only on this page. ⚠️ Outlook forwards every message there to Telegram, so spam that finds the
  address will reach the alerts too.
- **Deletion instructions** sit in their own section, `#cancellare-i-dati` / `#delete-your-data`,
  so that URL can also go in Meta's "data deletion instructions" field if asked. The WhatsApp link
  there has **no prefilled text** on purpose: with `ENTRY_GATE` on, the bot ignores it and the
  request reaches Francesco himself.
- **Footer:** `© 2026 Vidapiena · Privacy` on every page with the footer (`footer.privacy`).
- ⚠️ **If the bot changes** (a new provider, a different TTL, a new kind of data), this page has to
  change with it, and so does `UPDATED`.
- `npm run build` green (`astro check` 0/0/0, verify-build passed). Checked on the dev server: IT and
  EN, anchors, contact links, hreflang, footer link, no horizontal scroll at 375 px.

## 2026-10-10 — Meeting-point addresses removed from the site 📍

Francesco's rule (09/10): customers get the exact meeting point **only after paying**, together with
the booking confirmation. The site now shows only the neighbourhood.

- `src/data/tours.ts` → `meetingPoint` is now **São Conrado · Vidigal · Catete** (Un Giorno stays
  "Hotel pick-up"). This also feeds the facts box, the JSON-LD `itinerary` and `llms-full.txt`.
- `src/i18n/it.ts` + `en.ts`: the `meetingNote` and the "where do we meet?" FAQ answers now say the
  exact address comes with the booking confirmation.
- `llms.txt`, the 3 favela blog posts (IT + EN) and `docs/ASSETS-MAP.md` no longer carry street addresses.
- `npm run build` passed, and grepping `dist/` finds none of the old addresses.
- The OTA listings still show the meeting point. That's expected and stays as is.
- Same day, second commit: Un Giorno no longer says pick-up "anywhere in Rio". It now lists **Copacabana,
  Ipanema, Leblon, Botafogo, Flamengo, Centro**, and the FAQ adds "no pick-up in Barra or Recreio"
  (`it.ts`, `en.ts`, the IT+EN day-in-Rio blog post, `llms.txt`).
- Third commit: the shared FAQ "Is it suitable for kids and families?" now says the favela tours aren't
  suitable for children and points families to Un Giorno a Rio (Leo's decision 10/10: no kids in the favelas).

## 2026-10-05 — Google Things to Do recheck ✅

Scheduled check of *Sales tools → Google Things to do* in Bókun. Nothing changed in this repo.

- **All 4 tours are Enabled and "Sent to Google" on 05/10 07:25** (Rocinha, Vidigal, Tavares Bastos,
  Un Giorno a Rio). No errors or warnings on any row.
- The internal not-for-sale package is still **Disabled / Not sent**, as it should be.
- Reminder: editing Tavares or Un Giorno re-runs Google's automated check, so re-check this list after
  any product edit.
- **Public Google Maps check (same day, no login needed):** the profile's *Booking options* still list
  only Priceline, Tripadvisor, Viator and GetYourGuide, at the pre-01/10 price (€51). The Vidapiena
  option isn't there yet. That's expected: Google needs a few days to pick up a new feed and match it to
  the place. A recheck is scheduled for 12/10.
- Google's search snippets for `/prenota` ("no online payment") and *Un Giorno a Rio* (old €207–€136
  prices) are **stale cache only**. The live pages already show online PayPal payment and €229–€149, so
  no site change was needed. Google will refresh them on its next crawl.

## 2026-10-02 — Google Things to Do enabled for all 4 tours 🔎

Follow-up to the 29/09 blocker. Nothing changed in this repo; it was all done in the Bókun back office.

- **Setup:** each tour has destination **Bókun Product Page Widget**
  (`widgets.bokun.io/online-sales/<channel UUID>/experience/<id>`), booking channel = Default Channel
  `427386` (PayPal), and the Google eligibility attestation ticked. The Custom Link to `/prenota` stays
  unused: Bókun's crawler can't see our JS-injected iframe.
- **Rocinha + Vidigal** passed on the first try (29/09) and were **sent to Google on 02/10 07:42**.
- **Tavares + Un Giorno** kept failing with *"does not meet Google product eligibility requirements"*
  (`policyBreachFlagged`). It was **not** the tiered pricing, as we had guessed. Google's first-round
  check is automated and also trips on wording. **Bókun chat support approved both by hand** (02/10),
  and both are now Enabled. They are waiting for the next feed run to show "Sent to Google".
- Support also enabled the internal not-for-sale package by mistake. It was **disabled again** right
  away and must never be on Google.
- ⚠️ **Any edit to a product (price, text, photos) sends it back through the automated check.** After
  editing Tavares or Un Giorno, re-check *Sales tools → Google Things to do*. If the red error is
  back, ask Bókun chat to approve it again.
- Goal: Google shows Francesco's own 0%-commission booking next to the Viator/Priceline prices that
  were already on his Google profile.

## 2026-10-01 — Prices +8.7% to absorb PayPal + Bókun fees 💶

Francesco found ~8% of each online PayPal booking goes to PayPal + Bókun. New price = old ÷ 0.92,
rounded UP to R$10 (so his net never drops). Applied on every channel except Civitatis (frozen).

- **Site (`c2b0a1d`):** `data/tours.ts` BRL 300→330, Un Giorno tiers 1200/900/780 → 1310/980/850;
  EUR twins €52→€58, €207/156/136 → €229/171/149, plus every hardcoded € in `i18n/{it,en}.ts`,
  the 10 blog posts, `llms.txt`. € = new R$ ÷ Viator's live ~5.743 BRL/€, rounded UP — a plain
  "€ × 1.08" (€57) would have undercut Viator's €57.46.
- **Off-repo:** Bókun default price row **and** price schedule `2026-09-01 – ∞` (both, or the
  schedule silently keeps the old price) → Viator syncs from Bókun · GYG Rocinha + Tavares by
  hand · Airbnb Vidigal (R$330, private min R$1310) + Un Giorno (R$1310, private min R$2620).

## 2026-09-29 — PayPal switch: 100% online payment on the site calendar 💳

Francesco approved the PayPal plan (`Context Knowledge/Bokun Caricamento/PIANO - PayPal Online su Bokun (360) 26-09-2026.md`).

- **Bókun (done in the back office, not in this repo).** Payment provider **PayPal PPCP** (Complete
  Payments — PayPal *or* card) connected to Francesco's business account and assigned to Default
  Channel `427386`. Checkout → Payment methods = **Full payment only** (deposits and pay-on-arrival
  now locked). Channel payment currency = **BRL**, "allow any currency" OFF — every booking is
  charged in reais whatever the widget displays.
- **Widget currency `EUR` → `BRL`** (`lib/bokun.ts`). Client decision: favour Francesco — he settles
  in R$, so charging € would cost him PayPal's conversion spread. The calendar note now says the
  payment is in reais.
- **`PaymentRedirect` + receipt** (`scripts/bokun.ts`). Until today the site ignored the widget's
  `PaymentRedirect` (no payments were taken). Now it does what `BokunWidgetsLoader` does: a hidden
  form (method/url/parameters from the message) submitted from the top page. Every frame now carries
  `hostUrl` (this page) so the provider sends the visitor back here with `?bookingId&bookingHash`;
  `openReceipt()` then shows `/booking-receipt/<id>/<hash>?loadReceipt=true` in the shared modal and
  strips the params. Read from the loader bundle (`static.bokun.io/BokunWidgets.<sha>.js`).
- **Copy (IT + EN):** `bookPage.metaDescription`, `booking.calendarLead`, `booking.calendarNote` no
  longer say "no online payment / pay on the day". FAQ "rain or cancel" = the new policy in two
  blocks: *you cancel* (>48h 100%, ≤48h 75%, no-show 0%) · *we cancel* (new date or 100%, your choice).
- ✅ **Verified live (same day):** paid test booking with a 99% promo code (since deleted, promo
  codes switched off again) → Bókun audit "Confirming booking after payment callback" → Sticky closed
  the overlapping slots on the other tours → refund from Bókun (**Cancel does NOT refund: then
  Payments → Refund**) went back through PayPal and reopened the slots. An abandoned checkout left no
  ghost booking. Email #1 was sent to a fake address → its delivery is still unchecked.
- **Bókun legal pages:** T&C + Privacy rewritten for online payment (PayPal as processor) and
  translated to **IT and PT-BR** (Settings → Translations). Not in this repo.
- **Google Things to Do still blocked (for a later session).** With PayPal connected, Bókun now
  rejects the toggle for other reasons. The real reason is in the `mappingResult` of the
  `/google-things-to-do-config` response, not in the toast:
  - A **Custom Link** to `/prenota?tour=…` fails with *"No applicable Bókun widgets found in the
    supplied URL"*. Bókun crawls the page, and our iframe is injected by JS.
  - The **Bókun product page** fails with *"does not meet Google product eligibility requirements"*
    (`policyBreachFlagged`) on Tavares and Un Giorno.

  If the Custom Link route is chosen later, `/prenota` must expose a widget Bókun can detect in its
  static HTML.

## 2026-09-26 — New page: `/prenota` · `/en/prenota` (Book), one very large calendar 📅

Leo asked for a page that is just the Bókun calendar, very big, on brand, linked from the middle of
the nav and from the footer, built only from what already exists.

- **Shape.** `PageHero` (kicker *Prenota*, *Scegli il tour, scegli il giorno.*, sub =
  `booking.calendarLead`) → a 4-tile tour picker → ONE large calendar card → the shared
  `BokunDialog` (needed: the widget's "Prenota" opens the checkout there) → `Footer`. All ink. Page
  composition in `components/pages/BookPage.astro`; no new reusable component.
- **One frame, a picker, not four calendars.** Bókun has no multi-product calendar (each tour is
  `experience-calendar/<bokunId>`). The tiles (`data-bokun-pick`) re-point a single stage frame;
  `scripts/bokun.ts` → `initPicker()`. The choice is mirrored as **`?tour=rocinha|vidigal|tavares|giorno`**,
  so a tour page, a WhatsApp message or an ad can link straight to one calendar. Same session id
  as the rest of the page, so the cart survives a switch.
- **"Very big" is a zoom, not a wide frame.** Read live: the widget caps its own content at
  **496px inside the iframe**, so a wide iframe is a narrow column in white. `styles/bokun.css`
  (`.vp-bokun-frame[data-stage]`) lays the widget out at `32rem` and applies CSS **`zoom`** ×1.25 (md)
  / ×1.5 (lg, ≈768px card). `zoom` grows the layout box, so iframe-resizer's height is still right
  (1255px content → 1882px card), and the type stays crisp. Phones: full width, no zoom.
- **Mounts at every width** (`data-bokun-always`) — the rail's `min-width: 64rem` gate stays for
  tour pages only; here the calendar is the page.
- **Motion, all existing:** PageHero scramble + char rise, `data-stagger` rise on the tiles, and a
  CSS rise-in of each calendar on `is-loaded` (reduced-motion guarded). The spinner floor covers a
  tour switch.
- **Nav + footer:** *Home · Tour · **Prenota** · Blog · La guida · Contatti* (EN *Book*), the booking
  link in ouro. Also added to `llms.txt` and `llms-full.txt`. New i18n: `nav.book`, `bookPage.*`.
- **Verified (Playwright, dev server):** IT + EN mount with the right `lang`; the card measures 768px at
  a 1280px viewport; tile switch + `?tour=giorno` deep link; real mouse flow day 30/09 → 11:00 →
  Prenota → dialog on the checkout contact form (same `bokunSessionId`, `isModal=true`), nothing
  submitted; 375px: full-width calendar, 2×2 tiles, drawer shows *Prenota*; `npm run build` green.
- ⚠️ **Test trap:** Playwright's `locator.click()` into the zoomed iframe lands on the wrong element (it
  ignores `zoom` when mapping coordinates). Real mouse input is correct: click with `page.mouse` at
  `frameBox + innerRect × 1.5`.
- Deployed 26/09 (commit `03266bf`), verified live on riovidapiena.com.

## 2026-09-13 — Nobody could book on the site: stuck at "Vai al carrello" 🛒

Leo reported that clicking **Go to cart / Vai al carrello** in the calendar did nothing: no name,
email or phone form, ever. The 06/09 claim that "a plain iframe is enough" was wrong. It had only
been checked with the widget opened standalone, not embedded.

- **First fix (commit `3cae013`) was necessary but not sufficient.** The widget runs behind
  iframe-resizer and expects the parent to size the frame, so we added the iframe-resizer host. The
  frames now grow and scroll. The button still did nothing.
- **The real cause, traced in a real browser.** "Prenota" adds the tour to a server-side cart keyed
  by `bokunSessionId`, then sends the parent page
  `OpenModalRequest { src: "/<channel>/checkout", openFrom: "checkoutButton" }` and waits for
  Bókun's loader to open its checkout modal. We don't run the loader, so nothing answered. Every
  "Vai al carrello" click re-sent the same unanswered message.
- **Two more conditions, both found by testing.** The checkout only sees the cart when it is loaded
  with the **same `bokunSessionId`** and with **`isModal=true`**. Leave out either one and it shows
  "Il carrello è vuoto".
- **Fix.** `src/scripts/bokun.ts` now creates one session ID per page view and adds it to every
  widget frame (rail and modal share one cart). It handles `OpenModalRequest` by opening the
  `isModal=true` checkout in our own `<dialog>`, and also handles `CloseModalRequest` and
  `OpenPopupModal`. We still don't load Bókun's script: its modal would sit behind our native
  `<dialog>` (top layer) and be unclickable.

## 2026-09-06 (3) — The booking is instant, not a request: the copy said otherwise ✉️

Leo asked a plain question — *what actually happens after someone clicks through the Bókun widget?*
Answering it properly turned up a promise the site could not keep.

- **The site was telling visitors a fiction.** `booking.calendarLead` and `calendarNote` said *"send
  me the request, I confirm it personally"*. Read from the public widget API, all four experiences are
  `capacityType: LIMITED` — plain instant confirmation — and the channel's **"pay on arrival"** switch
  only removes the card step; it adds no supplier approval. The seat is taken the moment checkout
  finishes and Francesco finds out afterwards; he cannot accept or decline, only cancel. Bókun's own
  On-request mode exists, but its docs are explicit that on-request products **cannot stay connected
  to Viator/GetYourGuide/Expedia** — so the fix was the copy, not the configuration. Both dictionaries
  now say the place is confirmed straight away and paid in person on the day.
- **The `+45` on the checkout phone field is not a bug.** The checkout chunk's phone component takes
  `defaultCountry` / `disableCountryByIp` and resolves the country **from the visitor's IP**; our own
  egress reads `loc=DK, colo=CPH`. Italian visitors already see +39, Brazilians +55. Nothing to fix,
  and nothing reachable from outside a cross-origin iframe anyway.
- **Back office (Bókun, not this repo, recorded here because it shapes the funnel):** four bilingual
  auto messages now exist where there were none — confirmation, 24 h reminder, post-tour review
  request, abandoned cart. The company **logo was missing entirely** and is now uploaded, so the
  confirmation email and the checkout finally carry the brand. Booking cutoffs were harmonised to
  **24 h on the favelas, 48 h on Un Giorno** (Tavares was already 48 h — Francesco's own stated
  preference — and was deliberately left alone), verified through the public widget API rather than
  the product page.
- **One thing is deliberately parked.** The abandoned-cart message is saved but **inactive**: Bókun
  refuses to arm it without a Privacy Policy and Terms & Conditions, and this site has neither. That
  is legal text for a real business handling EU customers' data, so it is a separate job, not a
  guess.

## 2026-09-06 (2) — The calendar becomes a booking rail, and a popup on the home page 📅

Leo asked for three things: the Bókun calendar **beside** each tour (mobile-safe), the widget
**smaller and in our palette**, and a **calendar icon on the home cards** that opens it as a popup.
Two of the three are ours to give. The third is not, and the session started by proving that.

- **The widget cannot be recoloured — checked, not assumed.** It is a cross-origin iframe on
  `widgets.bokun.io`, so no CSS of ours reaches inside it. Read live from its bundle: it is Tailwind
  with a full token scale (`--primary-*`, `--tertiary-*`, `--accent`) but the tokens are **baked into
  three hard-coded white-label themes** — `[data-theme="bokun" | "jtb" | "bookTravel"]` — selected by
  an attribute we cannot set. No vendor colour API, no theme query parameter. So the brand work is
  everything *around* the frame.
- **The two levers that DO cross the boundary: `lang` and `currency`.** Verified live —
  `?lang=it` renders the whole widget in Italian ("Partecipanti / Scegli una data / Settembre 2026")
  and `?currency=EUR` quotes in €. Both are now passed from the page locale
  (`src/lib/bokun.ts`), so the calendar finally speaks the visitor's language and the site's currency
  instead of English + BRL. ⚠️ The widget's € is a LIVE conversion of the product's BRL price while
  the site's € is the fixed authored twin in `tours.ts` — they agree only while Bókun carries the BRL
  price the site was priced from (**today it does not: R$360 vs the site's €52 ≈ R$300** — being
  handled in a separate session).
- **BokunWidgetsLoader.js is gone.** Verified the widget URL works standalone end to end — calendar →
  time slot → booking summary → `/checkout/main-contact` — so a plain `<iframe>` is enough. That drops
  a third-party script from every tour page, removes the floating cart bubble it injected, and hands
  us the frame's size. **Zero bytes are fetched from bokun.io until the visitor asks**: audited the
  built HTML — 0 iframes shipped, 4 triggers, 1 dialog, and the whole controller inlines at 1.8 KB.
- **`BookingRail.astro` (new)** replaces the inline calendar: a sticky ink panel beside the description
  carrying price + tiers, the essentials, the WhatsApp CTA and the live calendar. Ink on the paper
  section on purpose — the widget paints its own white, and a dark frame turns that white into a
  deliberate inset instead of a foreign block.
- **"Smaller" is a scale, not a squeeze.** The iframe is laid out at `100% / 0.84` and scaled back
  down (`transform-origin: top left`), so the widget *composes* at a wider CSS width than it occupies.
  The window is then capped against the viewport — `clamp(19rem, calc(100svh - 28rem), 34rem)`, and a
  tighter pair for tiered tours — with the widget scrolling inside it. Those numbers are **measured,
  not guessed**: the rail must stay shorter than the screen or `position: sticky` is worthless. Rocinha
  808 px and Un Giorno 805 px against 816 px of room at 900 px tall.
- **Mobile gets the modal, never the inline frame.** Below `lg` the rail is a plain card and the
  calendar opens as a full-screen sheet; `bokun.ts` enforces the same breakpoint, so nothing is fetched
  for a frame that is not displayed. 1300 px of foreign iframe inline on a phone is not a booking flow.
- **`BokunDialog.astro` (new)** — one native `<dialog>` per page, re-pointed per tour, so a home page
  with four cards still ships one frame. Native on purpose: focus trapping, Esc, inertness and focus
  restoration are the platform's job. `CalendarCta.astro` is the trigger; on the home cards it is
  **icon-only** (a calendar glyph with a verde "free day" dot) because three labelled pills wrap to two
  rows on every card, and this is the secondary "have you got the 14th?" move, not a headline.
- **The scroll lock reads the dialog's own `[open]`**, via `html:has(dialog.vp-dialog[open])`, not a
  class our script toggles. Esc has no JS hook other than the `close` event, and a missed event would
  leave the page permanently unscrollable; the worst case here is a page that scrolls behind the modal.
- **The tour page lost its duplicated price block.** The price now lives in the rail, so the
  "Informazioni pratiche" section gives its right-hand column to *Incluso nel prezzo* instead of
  quoting the price a third time. Heading outline verified on the built page.
- **🪤 Trap worth an hour: never put a bare `<` in an Astro frontmatter comment.** The compiler quietly
  drops the component's `Props` binding, every prop becomes `any`, and the failure surfaces as
  unrelated implicit-any errors further down the file. Bisected from a `≥ lg` / `< lg` note in
  `BookingRail.astro`'s doc block.
- **Verified:** `astro check` clean, `npm run build` green with all verify-build guards passing.
  Live in the dev server: rail sticky at 352 px and inside the viewport on both tour shapes; mobile
  rail static, inline frame `display:none`, never mounted, no horizontal overflow at 375 px; modal
  opens with the right per-tour id and `lang`/`currency`, title and WhatsApp prefill swap per tour, one
  iframe reused across tours, close via button + backdrop, `overflow-y` locking and unlocking with
  `[open]`; card action row back to one line at 48 px. Loading label darkened to 65 % ink (55 % on
  white measures ~4.2:1 at 11.5 px).
- **Not pushed.**

## 2026-09-06 — "Stampa" becomes a rail of external mentions 🗞️

Leo found a second external page that talks about Francesco and wanted it on the homepage "in a smooth
way": [Wanderboat AI](https://wanderboat.ai/local-businesses/brazil/regi%C3%A3o-geogr%C3%A1fica-imediata-do-rio-de-janeiro/vidapiena/81cLVeXvQt24YIjF4nHCRA),
the AI trip-planning assistant, has indexed **VIDAPIENA** as a local business in Vidigal. Rather than
bolt a second band onto the page, the single-quote Press section became **a scrollable rail of mention
cards, each card a call to action** that opens its source.

- **What Wanderboat actually is** (read off the live page, since it 403s to plain fetch and its SPA
  redirects a cold visit to the homepage — the HTML had to be pulled from inside the origin): a
  `LocalBusiness` listing with `aggregateRating` **5.0 / 132 reviews**, address, phone, hours, nearby
  places, and 7 pages of reviews mirrored from Google. **No editorial blurb of its own**, so the card
  makes no claim Wanderboat did not make: it shows the figure and says what the platform is.
- **Two card shapes, chosen by the data, not by a prop.** An entry in the new `src/data/mentions.ts`
  that carries a `rating` renders as a **stat card** (the big gold figure); one without renders as a
  **quote card** (its pull-quote). So Voglio Vivere Così keeps its headline and Wanderboat leads with
  5,0 — same optical weight, no invented quote.
- **Three-file contract for the next mention:** URL → `SITE.press`, facts → `data/mentions.ts`,
  localized chrome → `dict.press.items` (same key in all three). `Press.astro` never needs touching.
  The IT/EN copy moved from a flat block to `items`, so `Dict = typeof it` still enforces the pair.
- **The rail.** `flex: 1 0 min(85%, 21rem)` — cards may grow to fill a wide row but never shrink, so
  **two mentions still read as a composed band** (2×528 px at 1440) and the strip only becomes a
  scroll-snap rail once they stop fitting. Verified: overflow 0 at 1440 with the ‹› buttons
  `display:none`; overflow 251 px at 390 with the buttons on, `next` scrolling one card and the
  disabled states flipping correctly. Works with **no JS at all**.
- **Whole card is the hit target** via a stretched `::after` on the CTA — which is why `.press-cta`
  must stay `position: static` (the overlay's containing block has to be the card). The sweep underline
  therefore lives on an inner `.link-sweep` span. Hit-tested at centre/top-left/bottom-right of both
  cards; focus ring re-drawn on the card with `:has()`; the outlet is repeated `sr-only` so the link
  name is "Apri la scheda, Wanderboat AI", not a bare "Apri la scheda".
- **Rail controls sit OUTSIDE the motion gate** (`main.ts` skips every module for reduced-motion /
  Save-Data visitors). Scrolling a rail is navigation, not decoration: the buttons work for everyone
  and simply jump instead of gliding.
- Band tint set to `azzurro`, so the dark cluster now grades ouro → azzurro → verde down the page.
- **Deliberately not done:** no `Review`/`AggregateRating` JSON-LD for the Wanderboat figure (same
  self-serving-markup reasoning as Testimonials), and the listing stays **out of `PERSON_SAMEAS`** —
  it is a third-party directory entry, not a profile Francesco owns.

- **`llms-full.txt` gained an `## Independent coverage` section** (Leo's follow-up ask), sitting between
  Trust and Tours. Built from the SAME two sources as the rail — `MENTIONS` + the EN dictionary — so the
  citation surface can neither claim coverage the site does not show nor fall behind when a mention is
  added. Hard facts only: outlet, kind, date, the interview headline, the 5.0/132 figure, the URL. The
  dictionary's `lead` is deliberately NOT emitted — it is written in Francesco's first person for the
  card and would break this file's third-person voice.
- `llms.txt` (the index) is untouched: its tour prose is hand-written by design, and the deep reference
  is where an assistant goes for corroboration.

`astro check` 0 errors; `npm run build` green (only the usual local placeholder-origin note). IT and EN
both verified in the browser — the figure formats as **5,0** in Italian and **5.0** in English from one
`Intl.NumberFormat` — and the coverage block checked in the built `dist/client/llms-full.txt`.

**✅ Committed and DEPLOYED 06/09** (`3b199c6`) — re-verified on riovidapiena.com: both cards render,
each is clickable across its whole surface, the arrows stay hidden at desktop width, and
`/llms-full.txt` carries the coverage block.

## 2026-09-05 (later) — "Un Giorno" goes back to tiered pricing 💶

Leo's call: **the price tiers have to be real, not flat** — this reverses the 22/08 decision that
collapsed "Un Giorno" to a single R$1200. The platforms were never flat (Bókun `1248148` and the OTA
table in `note tours.md` both run 1200 / 900 / 780), so publishing one price was itself the parity break.

- **`priceTiers` was already wired** into `TourPage.astro`, `JsonLd.astro` and `llms-full.txt.ts` and
  simply never populated. Filling it in on `giorno` was enough to light up the whole path.

  | Group | R$ (Bókun / OTA) | € on the site |
  |---|---|---|
  | 2–3 | 1200 | **€207** |
  | 4–6 | 900 | **€156** |
  | 7–15 | 780 | **€136** |

  The € twins are **rounded UP** at the same ~5.77 BRL/€ rate as every other price in `tours.ts`, so no
  tier lands under the platforms' live conversion.
- **Which number leads is a rate-parity decision.** Viator's public page for this tour shows
  **"From €207.05"** (checked live 05/09). So the **shop window stays €207** — tour-card headline, page
  headline, meta description — and €136 appears only inside the table, the long copy and the price FAQ.
- **Fixed a real bug in `llms-full.txt.ts`:** it emitted `from €{tour.priceEUR}`, i.e. it advertised the
  most EXPENSIVE band as the entry price. It now prints the table with no "from" claim at all.
- **JSON-LD:** the `Offer` gains `priceSpecification { minPrice: 136, maxPrice: 207 }` whenever a tour has
  tiers, instead of the old `priceIsFrom`-only branch that quoted a single number.
- IT + EN dictionaries updated in step (meta description, long copy, price FAQ) — `Dict = typeof it` is
  CI-enforced, so both move together.

`npm run build` green; the three tier rows verified rendered **and visible** in both locales, and
`llms-full.txt` + the JSON-LD block checked in the built output.

**✅ Committed and DEPLOYED 06/09** (`747ff59`) — live on riovidapiena.com: €207 / €156 / €136 all render
on the tour page and the Offer carries `minPrice: 136, maxPrice: 207`.

## 2026-09-05 — Bókun booking calendar on the 4 tour pages 📅

Leo paid for **Bókun Start** ($49/mo +1.5%, card on file — the free trial was already spent), which
unlocks the booking widget. Goal for the session: get a live availability calendar onto the site.

- **Mode: request-to-book, not checkout.** Pay-on-site would have stacked Bókun's 1.5% on top of a
  Stripe-Brazil gateway (~4.5–5.5% on the international cards tourists use) ≈ **~6% per booking** —
  precisely the commission the 19/08 direct-booking pivot existed to remove. Bókun Pay is also closed
  to new signups, so it would have meant a whole gateway project. Instead the **Default Channel
  (`427386`)** was set to `Full Payments` OFF · `Deposits` OFF · **`Pay on Arrival` ON**, with no
  payment provider and currency already **BRL**. The visitor picks a date and sends a *request*;
  Francesco confirms and collects the money directly.
- **New `BokunCalendar.astro`** — the loader script carries **`is:inline`**, or Astro tries to bundle a
  cross-origin URL (same pattern as the Turnstile script in `admin/entra.astro`). There is no CSP
  anywhere in this project, so nothing blocks `widgets.bokun.io`. Embed shape:
  `https://widgets.bokun.io/online-sales/<channelUUID>/experience-calendar/<experienceId>` —
  deterministic, so all 4 widgets are built from the tour data rather than by running the wizard
  4 times. The channel UUID is a public identifier (it ships in the HTML of every Bókun embed).
- **`tours.ts`** gains a `bokunId` field — the same experience ids the close-out scripts use.
- **Placement:** inside `TourBooking.astro`, *below* the WhatsApp CTA. WhatsApp deliberately stays the
  primary button; the calendar is the self-serve twin of the same direct model, not a replacement.
- **Verified:** `npm run build` green (`astro check` clean, all verify-build guards pass — the channel
  UUID does not trip the IBAN regex, which requires uppercase). All **8** built pages (4 tours × 2
  locales) carry their own experience id, and loading each widget URL live confirms the mapping:
  `1251056` Rocinha · `1244607` Vidigal · `1243795` Tavares Bastos · `1248148` All Inclusive.
  Real availability renders (September 2026, BRL, closed dates greyed out).
- **⚠️ DEPLOYED 06/09** (`a102ca7`, on Leo's explicit instruction to commit and push). The 05/09 session
  had closed all three blockers before stopping; re-checked against the live public widgets on 06/09,
  **one of them did not actually stick**:
  1. ⚠️ **PRICE MISMATCH IS LIVE on Rocinha and Vidigal, and it is a Bókun-side inconsistency — NOT a
     price anyone can re-enter.** Investigated in the live account on 06/09 (Chrome, logged in as
     Vidapiena 142183):
     - **Bókun's product record is already correct.** Rocinha `1251056` → `Pricing` shows
       **Adult 300 / Infant 180**, `Save prices` **disabled** (nothing pending), a single Default rate
       `#2486112`, and **no** price schedule selected. Re-typing 300 over 300 leaves Save disabled —
       there is genuinely nothing to save. The raw `/activities/editor/activity-options?id=1244607`
       payload for Vidigal **contains no `360` at all**.
     - **Bókun's own public booking API serves 360.** `widgets.bokun.io/widgets/<channel>/activity/<id>`
       returns `nextDefaultPrice: 360` for Rocinha and Vidigal, and `600` for Tavares — which is right,
       because the Tavares widget defaults to **2** adults (2 × 300) while the other two default to 1.
     - **Everything that could legitimately add 60 was ruled out:** `bookableExtras: []` and
       `activityPriceCatalogs: 0` on all three (so the channel's *"include prices of extras and pickup
       that are preselected"* setting has nothing to include), no price schedule, one rate each, and the
       availability records (`/availability-calendar/<id>`) carry **capacity only, no prices**.
     → The product record and the booking channel disagree inside Bókun. **This is a Bókun support
     ticket**, not a repo change and not a re-save. Verify any fix on the public widget URL
     (`nextDefaultPrice`), never on the product page — the product page is what made this look done on
     05/09.
  2. ✅ **16/09** renders greyed out and unbookable — the close-outs pushed on 05/09 held.
  3. ✅ **"Infant (0–11)" is correct and must stay** — it carries the child rate (R$180 on Rocinha);
     deleting the category would delete the child price.
- **⚠️ The original three, as written on 05/09** — see
  `Context Knowledge/Bokun Caricamento/Widget Sito - Piano 05-09-2026.md`:
  1. **Price mismatch:** the widget shows **R$360**, the site shows **€52** (`priceBRL: 300`, per the
     01/09 decision). Both would appear on the same page.
  2. **16/09/2026 is still bookable** in the widget — the 7 un-pushed Ciro Pipoli close-outs, now
     publicly exposed rather than just an internal risk.
  3. **"Infant (Age 0–11)"** shows as a participant category; its removal had been deferred to Bókun.

## 2026-09-03 — TikTok promoted to a first-class social exit 🎵

Leo: *"put the TikTok logo with the link more visible"*. TikTok existed only as a 20px hairline
glyph in the footer plus one button on `/contatti/` — Instagram had a homepage band, a CTA, a
drawer link and `sameAs`. Now the two networks are billed equally everywhere.

- **New `SocialGlyph.astro`** — both marks in one component (`network="instagram" | "tiktok"`,
  optional `label` for the accessible name, `em`-based sizing so a glyph inside a `.btn` scales with
  the button, exactly like the old inline `.ig-glyph`). The Instagram path was duplicated in three
  files and the footer's TikTok path was an off-brand thin approximation — replaced with the
  official note-and-tail mark, which is what actually reads as "TikTok" at small sizes.
- **Instagram band (homepage):** the lone CTA became a two-button row — Instagram `btn-primary`
  (unchanged) + TikTok `btn-ghost`, same "verb + glyph + · @handle" shape. New i18n key
  `instagram.tiktokCta` (it *"Guardami su"* / en *"Watch me on"*).
- **Final CTA:** fourth exit `finalCta.tiktokLabel` (it/en), and both social buttons now carry their
  glyph. **Nav drawer:** Instagram + TikTok side by side at the drawer foot (the most-seen menu on
  mobile), with glyphs and ouro hover. **Footer:** bare icons → bordered labelled pills
  (`.social-pill`); `shrink-0` on the group keeps pills + IT/EN on one row at desktop.
  **`/contatti/`:** glyphs added to the existing pair.
- **SEO/GEO:** `SITE.tiktok` added to `PERSON_SAMEAS` — an owned profile of the same entity, so it
  belongs in the Person/operator `sameAs` graph alongside Instagram (unlike `SITE.press`, which is
  third-party coverage and stays out).
- **Verified:** `npm run build` green (`astro check` 0 errors, all verify-build guards pass).
  Dev-server DOM audit: 8 social anchors render with real box sizes and an inline `<svg>` — drawer
  ×2, band ×2, final CTA ×2, footer ×2. Playwright screenshots at 1280 and 390 confirm the band
  row, the four-button close, the drawer pair and the footer pills in both widths.
  **Committed and deployed 03/09** (`3d21f7b`) — status corrected 06/09; the entry was written before
  the push.

## 2026-09-01 — Press feature (Voglio Vivere Così) + guide photo → Christ 📰

Francesco was interviewed by the Italian magazine **Voglio Vivere Così** (voglioviverecosi.com,
"francesco-brasile.html", April 2026) about leaving Milan for a life in Rio. Leo asked to (1)
surface it on the homepage, (2) add a blog post with a CTA, and (3) swap the guide photo.

- **Guide photo → Christ the Redeemer.** Overwrote `src/assets/photos/guide-francesco.jpg`
  (was the Dois Irmãos / Ipanema selfie) with `media/…/Francesco-christ.jpeg` (2316×2794).
  One asset key drives both the homepage `Guide.astro` section AND the `AboutPage` (`/la-guida/`),
  so the single file swap updates both. `guide.photoAlt` (it+en) now names the Cristo Redentore.
  Old photo recoverable from git history.
- **New `Press.astro` homepage band** — ink `bg-ink`, `id="stampa"`, slotted in `Landing.astro`
  **between `InstagramBand` and `Testimonials`** (proof ladder: follow → featured-in → reviews →
  book). No `RouteMark` (descent sequence untouched); declarative reveals (`data-scramble`
  eyebrow, `data-reveal-heading` pull-quote). Features the interview headline as a pull-quote,
  outlet + date caption, and a `target=_blank` CTA to the article.
- **i18n:** new `press` block in `it.ts` + `en.ts` (eyebrow/quote/outlet/date/lead/cta) — EN shows
  the quote translated. `astro check` (`typeof it` contract) passes. Interview URL lives once in
  `SITE.press.voglioVivereCosi` (site.ts) — third-party coverage, deliberately NOT in
  `PERSON_SAMEAS`.
- **New bilingual blog post** `intervista-voglio-vivere-cosi` (it+en, both non-draft → passes the
  hreflang-parity guard). First-person recap of the interview (Francesco IS the subject, so his own
  anecdotes are his to retell), `relatedTour: vidigal` (auto-wires the "Dal blog" block + sibling
  Vidigal posts), `cover: marquee-5`, inline `giorno-01`, links to the external interview + the
  Vidigal tour + Instagram. No price stated (stays clear of the R$/€ question).
- **Verified:** `npm run build` green — 552 image variants, all guards pass incl. *"every published
  article is twinned it⇄en"*. Dev-server DOM checks: homepage press band + both guide photos =
  2316×2794 Christ; blog index lists the post newest-first; EN tour link resolves to `/en/tour/…`.
  **NOT pushed / NOT deployed** (push = deploy). Note: working tree already had the prior session's
  R$→€ price switch (site now shows "€52"); untouched here.

## 2026-08-22 — Testimonials band: real Google reviews as social proof ⭐

Francesco's Google Business Profile (VIDAPIENA) has **5.0★ over 209 reviews**; Leo asked to
surface them on the site. Chose the **curated static "Layer 1"** (no third-party runtime
script, no API dependency — fits the self-contained Cloudflare Workers site and ships today).

- **New `Testimonials.astro`** homepage band, slotted in `Landing.astro` **between
  `InstagramBand` and `FinalCta`** (proof right before the final ask). Ink band
  (`bg-ink` + `band-tint-verde`), `id="recensioni"`, no `RouteMark` so the 60m→0m descent
  sequence is untouched. Reveals are the declarative hooks (`data-scramble` eyebrow,
  `data-reveal-heading` h2, `data-stagger` cards) — no new JS.
- **6 hand-picked, VERBATIM 5★ reviews** live in new `src/data/reviews.ts` (locale-independent —
  real customers' words, first name + initial, not translated). `GOOGLE_REVIEWS` holds the
  aggregate (5.0 / **209**, snapshot 22 Aug) + a stable Maps link (`?cid=18401636343902061049`).
  The count is a **manual snapshot** — bump it in `reviews.ts` as reviews grow.
- **i18n chrome** added as `testimonials` in `it.ts` + `en.ts` (eyebrow/heading/sub/`rated(n)`/
  source/cta) — the review array itself is NOT in the dicts, so no it⇄en duplication.
  `astro check` (the `typeof it` contract) passes.
- **Deliberately NO Review/AggregateRating JSON-LD.** Google treats a business's own review
  markup as "self-serving" — ineligible for star rich-results and a spam-flag risk — so the
  signal is the visible quotes + the outbound link to the live Google profile (the
  authoritative source), not schema.
- **Verified:** `npm run build` green (only the expected local placeholder-origin warning);
  both `/` and `/en/` built HTML carry the heading, aggregate, CTA, quotes and the cid link;
  `.bg-paper/5` + `.border-paper/10` card utilities compiled. **NOT pushed / NOT deployed**
  (push = deploy). Optional future **Layer 2**: Featurable's free JSON API fetched at build
  time (like the Instagram feed) to auto-refresh the set — needs Francesco to connect the GBP
  + a `FEATURABLE` CI secret.

## 2026-08-22 — Prices matched to the platforms (rate parity), then R$-only 💱

Follow-up to the 19 Aug pivot. Two client decisions (Francesco + Leo):

**1. Site prices = platform prices (commit `ac466f8`).** A customer had seen the site
cheaper than GetYourGuide and got confused; and a publicly cheaper-than-Viator price
breaches Viator's lowest-price clause. Read the live platform prices (GYG/Viator/Airbnb,
all 4 tours) and set the site **at/above the lowest platform** (Viator is the binding floor):

- Favelas: R$270 → **R$360** (verified live: GYG €62/R$360, Viator €61.23, Airbnb €60).
  Rocinha child R$180 kept (= GYG's exact child rate €30.99), €30→€31.
- Un Giorno: was "from R$780" tiered → **flat R$1200** (GYG €207/R$1200, Viator €204.09).
  The group-discount tiers (R$900/R$780) were **removed from the public site** — they
  undercut Viator. Francesco can still reward large direct groups privately on WhatsApp.
- Touched `tours.ts` + it/en dictionaries + 10 blog posts + `llms.txt`; JSON-LD and
  `llms-full` derive from `tours.ts`. Built HTML verified: 0 stale R$270/R$780.

**2. Currency: R$ for everyone — euro display removed (this commit).** The geo toggle
(BaseHead `/cdn-cgi/trace` script + `global.css .cur--*` rules) is deleted; `Price.astro`
renders R$ only. Rationale: R$ is the real charge currency, one currency keeps the pages
static, and a *fixed* euro figure could drift *below* the platforms' *live* euro as FX
moves and silently undercut them (re-creating the very problem we just fixed). `tour.priceEUR`
stays in `tours.ts` as dormant data so the € display can be switched back on trivially.
Built HTML: 0 `€` (only binary image bytes), 0 `/cdn-cgi/trace`.

## 2026-08-19 — Direct-booking pivot: OTA links out, WhatsApp in, geo currency 💬

A customer found the site, was quoted R$270, then bounced to GetYourGuide showing
~€64 and got confused. Root cause is two-fold (currency: R$270≈€43; and the OTA
bakes its ~25-30% commission into the retail price). Client decision: convert the
site's own traffic to **commission-free direct booking**, and fix the currency
confusion for European visitors. This reverses the 21 Jul "no WhatsApp" decision.

- **All OTA booking links removed from the marketing surface.** `PlatformBadges.astro`
  lost its link path entirely (now a structural invariant — it can only render
  unlinked proof). TourCard, TourBooking, Hero, TrustBadges, Contact all render the
  four marks as unlinked "also on these platforms" proof. `otaLinks` stays in
  `tours.ts` only for JSON-LD `sameAs`. Result (built HTML): **0** OTA `<a href>`,
  **0** `sponsored`; OTA URLs survive only inside `ld+json` (44).
- **WhatsApp is the primary booking channel** (`WhatsAppButton.astro`, `SITE.whatsapp`,
  per-tour + per-locale prefill), Instagram secondary. CTAs on TourBooking, TourCard,
  Hero, FinalCta, Contact (24 `wa.me` links built; IT prefill on IT pages, EN on the
  twins). The number is Francesco's business line — deliberately published; the raw
  digits live only in `site.ts`.
- **`verify-build.mjs` allow-lists that one number** (stored split so the file can't
  trip its own scan) while every *other* Brazilian number still fails. Negative-tested:
  a different fake BR number still fails the guard.
- **Geo currency** (`Price.astro` + `global.css` + inline `BaseHead` script): prices
  carry BOTH R$ and €; a CSS class toggle (`html.cur-eur`) set from Cloudflare
  `/cdn-cgi/trace` shows **R$ by default and for every Brazilian, € only for European
  visitors**. Zero Worker CPU (pages stay static). JSON-LD + prose stay BRL. EUR values
  authored fixed in `tours.ts` (favelas €45, child €30, giorno tiers €200/150/130 —
  confirm with Francesco).
  - ⚠️ **CSS trap learned:** the EUR span must NOT use the HTML `hidden` attribute.
    Tailwind v4 preflight ships `[hidden]{display:none!important}` in `@layer base`,
    and because `!important` *inverts* cascade-layer order, that layered rule beats any
    unlayered reveal — the price rendered blank for EU visitors until switched to a
    class-only (`.cur--eur`) hide. Caught in the browser, not the build.
- **Copy:** "how do I book" FAQ, contact page, `badges.heading` ("Mi trovi anche su" /
  "Also on"), and both `llms*.txt` booking lines rewritten to WhatsApp + Instagram
  (OTAs = "also listed on").

**Verified:** `astro check` 0/0/0, `astro build` + `verify-build` clean (guard passes
with the number in `site.ts`; PLACEHOLDER-origin is the usual local-only warning).
Browser (dev): EU mode → € shown, R$ hidden; BR/default → R$ shown, **0 euro signs on
the page**; JSON-LD still BRL; booking section = WhatsApp + Instagram + 4 unlinked
badge spans; homepage 0 OTA anchors, 6 `wa.me` links. **Not pushed** (push = deploy).

## 2026-08-05 (later) — Second-pass audit of the SEO/GEO article feature

Independent review of the entry below. The `relatedTour` flow itself came back clean —
traced set / cleared / re-opened / published, confirmed the id is never translated, and
checked the cross-links against the built HTML. Seven fixes, all inside that surface:

- **`/admin/api/assist` parsed an unbounded body.** Every cap (8 000 / 4 000 chars) ran
  *after* `request.json()` while the client sent the whole article — on 10 ms of CPU that
  is an error 1102 `wrangler dev` can never reproduce. Capped client-side + a
  `content-length` 413, as in `bozza.ts`.
- **verify-build §4 never compared `relatedTour` across twins** — a one-locale hand-edit
  shipped two pages linking to different tours. Now fatal. Added warnings for an
  `EXTRA_TOUR_POSTS` slug matching no file, and for the EN description length.
- **The tour-id list lived in three places.** `content.config.ts`'s enum is now derived
  from `TOURS`; drift would have silently stripped the field on the next publish
  (`sanitiseDraft` drops an unknown id, and the missing-value check only warns).
- **`unchanged()` in `bozza.ts` was key-order sensitive** — `en` and the two shas are
  re-added in the opposite order after a publish, so a no-op autosave spent a KV write.
  Now a fixed-order tuple (*not* a `JSON.stringify` replacer array, which would also
  filter nested block keys).
- **`visitare-una-favela-e-sicuro` was an internal-link dead end:** pointed at by three
  tour pages, pointing back at nothing. New `toursForPost()` + a `BlogPostPage` fallback;
  it now heads «I tour di questo racconto» with all three favela tours (new plural i18n
  key `blog.relatedTours`).
- **Housekeeping:** `postsForTour` capped at 4; `liveArticles()`, duplicated verbatim in
  both llms surfaces, moved into `related.ts`.

**Verified:** `astro check` 0/0/0 (123 files), build + verify-build clean with no soft
warnings. Publish simulation with a temp `zzz-test` twin pair → both llms files, top of
"Dal blog" on the Rocinha page, back-links in both locales; temp files removed and
rebuilt clean. Negative tests: divergent twin fails, missing EN twin still fails, both new
warnings fire. Editor client chunk still 21 KB, no `slugForTitle` / `checkDraft` leakage,
no `dist/client/admin`.

## 2026-08-05 — Back-office articles are SEO/GEO-ready on publish

Closed the gap where an article Francesco writes in `/admin` renders + gets sitemapped fine
but is **invisible to the AI-citation files** and **orphaned from tour internal-linking**
until code is hand-edited. Principle: SEO/GEO-readiness is now **structural, not authorial** —
he supplies one dropdown choice; the system manufactures the rest.

- **New `relatedTour` frontmatter field** (enum of the 4 tour ids), threaded through the whole
  publish pipeline: schema (`content.config.ts`), serializer (`frontmatter.ts`), draft model +
  sanitiser (`draft-store.ts`, validated against `TOURS`), the editor `<select>`
  (`scrivi.astro` + `admin-editor.ts`), the publish commit (`pubblica.ts` → **both** it+en
  twins, never translated), and the re-open path (`parse-markdown.ts` + `articolo.ts`).
- **Internal linking now DERIVES from frontmatter.** `src/data/related.ts` rewritten from the
  hand-maintained `TOUR_TO_POSTS`/`POST_TO_TOUR` maps into `getCollection`-backed helpers
  (`postsForTour`, `tourLink`) + a small `EXTRA_TOUR_POSTS` override for the cross-cutting
  safety post. `BlogPostPage.astro` reads the tour from the post's own `data.relatedTour`
  (works in either locale, one fewer query); `TourPage.astro` uses `postsForTour`. Backfilled
  `relatedTour` into the 5 existing twins so cross-links are byte-identical to before.
- **AI-citation files self-maintain.** `llms.txt` + `llms-full.txt` blog lists now derive from
  the EN-twin collection (async GET) instead of a hard-coded 5-item array.
- **Build guard** (`verify-build.mjs` §4): FATAL if a live article's twin is missing/`draft:true`
  or a live twin has an empty description — checked **both directions** (it⇄en); WARNS on
  SEO-softness (no `relatedTour`, description outside 50–200).
- **In-editor coaching** — a live "Pronto per Google" checklist (`seo-checklist.ts`, sharing
  thresholds with `publish-check.ts`) grades title/description/subtitle/tour-link/cover/alt as
  he types; guidance only, never a block.
- **AI-assist** — a "✨ Suggerisci un riassunto" button (`assist.ts` + `api/assist.ts`) drafts a
  meta description from the article via the free Workers AI binding, for him to accept/edit.

Verified: full `npm run build` green; a temp article proved end-to-end auto-wiring (appears in
`llms.txt` + on its tour page, links back) with zero code edits; backfill parity exact. A
4-dimension adversarial review flagged 2 latent bugs (the internal-link lookup + the build
guard were both one-directional on the it/en twin) — **both fixed** and the guard fix
confirmed with a negative test. **Not committed / not pushed** (push = deploy). Open prereqs
from the 04/08 sprint still stand (OTA profile URLs, GSC/Bing vars, IndexNow toggle).

## 2026-08-04 — Fix wrong photo in "is it safe to visit a favela" post

Francesco spotted (WhatsApp) that the blog post **`visitare-una-favela-e-sicuro`** showed a
**Vidigal** photo (`tour-vidigal.jpg`, caption "the favela over the sea where I live")
directly above the CTA **"discover the Rocinha Favela Tour"** — photo and link contradicted
each other. Swapped both twins (IT + EN) to `tour-rocinha.jpg` (the Brazil-flag-painted
staircase in Rocinha — unambiguously Rocinha, not used in any other post) and rewrote the
alt/caption to match the tour the section links to. Not pushed.

**Rule going forward:** in any blog/tour copy, the inline photo must match the place its CTA
links to — don't caption a Vidigal shot and then link Rocinha. Faces in photos are fine
(client confirmed — no "no faces" rule for the public site).

## 2026-08-03 — Domain cutover: riovidapiena.com is live

Bought and wired the real domain. `vidapiena.com` turned out to be squatted (registered
2024-03 via GoDaddy, parked) and `vidapiena.tours` was $48/yr, so we took the on-brand
`.com` modifier **`riovidapiena.com`** on Cloudflare Registrar (~$10.46/yr, auto-renew on).

- Attached `riovidapiena.com` + `www.riovidapiena.com` as Custom Domains on the `vidapiena`
  Worker; certs provisioned in minutes.
- Added a Redirect Rule `www.*` → apex (301, preserve query) — verified: `www` 301s to the
  naked domain keeping path + query.
- Flipped the `SITE_ORIGIN` repo variable to `https://riovidapiena.com` and re-ran the
  deploy so every canonical / hreflang / og:url / sitemap / robots.txt / llms.txt emits the
  new origin.
- Disabled the `vidapiena.leonardo-rodo.workers.dev` subdomain so the site isn't indexed
  twice.
- Refreshed [`HOSTING.md`](HOSTING.md) cutover section (the old "hand-edit robots/llms" step
  was obsolete — those are generated from `SITE.origin` now).

Ownership: Leo is registrant + payer; Francesco reimburses. No handover of domain / CF
account / repo yet. Email unchanged — Francesco keeps `vidapiena-riotours@outlook.com`.

## 2026-07-31 (later) — Back-office: exit navigation + unsaved-changes guard; drop the "no faces" rule

Leo, on Francesco's behalf: once you tap **«Scrivi un articolo»** there is no way
back — the editor is a long form whose only exit is the small header link, which
this client never finds. Ask: (1) a real "back" control, and if you leave with
unsaved work, be **asked whether to save**; (2) the same fix on the photo-upload
page; (3) delete the on-screen rule telling him **not to upload photos with faces**
— guests have agreed to appear, so the rule is no longer true.

- **Exit guard in [`admin-editor.ts`](../src/scripts/admin-editor.ts).** Every way
  out of the editor now runs through one `esciVerso(url, chiedi)`. The *exits*
  (a new `‹ I tuoi articoli` back link, plus the shell's home + logout links,
  wired from `document` since they live outside the editor root, and "Come si fa?")
  are `chiedi: true`: with unsaved work they open a small three-choice modal —
  **Salva ed esci · Esci senza salvare · Annulla** — styled with the shared `.btn`
  tokens (not `window.confirm`, which can't offer three answers). The forward steps
  (**Anteprima**, **Pubblica**) are `chiedi: false`: they save first, so the next
  page reads the current text instead of a stale KV copy. A failed save keeps him
  on the page with the reason already shown.
- **Honest "Esci senza salvare".** The editor auto-saves to KV on `pagehide`; that
  path now checks a `scartaAllUscita` flag so "don't save" actually leaves the
  server copy where it was. localStorage still holds the text (the phone-crash net,
  not a publish), so nothing is lost on the device. A `beforeunload` net covers
  reload/tab-close/hardware-back on desktop; it is a no-op on iOS Safari, where the
  existing `pagehide` beacon is the real safety, which is exactly why intercepting
  the in-app links is what makes iPhone safe.
- **[`foto.astro`](../src/pages/admin/foto.astro):** added the same `‹ I tuoi
  articoli` back link (photos + descriptions already save as they upload, so
  leaving loses nothing), and a `beforeunload` guard that only fires while a batch
  is still uploading, so a half-finished upload isn't abandoned mid-flight.
- **Removed the "no faces" disclosure.** Deleted the boxed «Una regola sola:
  niente foto in cui si riconoscono i visitatori in volto» notice in `foto.astro`,
  and reworded the *"Che foto posso usare?"* answer in
  [`aiuto.astro`](../src/pages/admin/aiuto.astro) to name no prohibition. ⚠️ The
  origin of that rule — `docs/DESIGN.md` §"Privacy rule … No identifiable guests"
  and its public-site photo-curation stance — was left untouched; that's a policy
  doc that also governs marquee/hero curation, so flag to Leo whether it should
  change too.
- **CF-types trap:** `.append(...children)` fails the build (the worker `Element`
  shadow types it as 1–2 args) — used `appendChild` per node, as the rest of the
  file does. Dropped the deprecated `event.returnValue`; modern `preventDefault()`
  alone raises the desktop prompt.
- **Verified** on the running dev server (minted a session cookie from the local
  `SESSION_SECRET`, since login is cookie-only): editor renders with the back link,
  the modal shows all three buttons with correct copy + computed styling (fixed,
  z-50, ink box, gold primary), **Annulla** stays, **Salva ed esci** saved and went
  to `/admin`, **Esci senza salvare** went to `/admin`; foto + aiuto confirmed
  clean of the faces text; no console errors. `astro check` clean (0/0/0, 114
  files). (An unrelated Vite `optimizeDeps` staleness error on `astro:content`
  pages showed up in the *shared* dev server after `astro check` re-synced content
  — environmental, self-heals on restart; build/deploy unaffected.)
- Local only, not pushed (push = deploy).

## 2026-07-31 (late) — OTA trust strip: drop the cream panel, drift the marks in white

Leo didn't like the home page's closing "Prenota Vidapiena anche su" section on
a front-end level: the floating cream panel felt heavy, and the logos sat still.
Ask: kill the background, make the marks auto-scroll horizontally, keep only the
logos. Two calls were his to make, so I asked — he chose **all-white/monochrome
marks** and **keep the heading**.

- **[`TrustBadges.astro`](../src/components/TrustBadges.astro) rewritten.** The
  `.badge-panel` (cream `bg-paper` card + box-shadow) is gone; the section is now
  a bare `bg-ink` band, so it merges seamlessly with FinalCta above and the ink
  Footer below — one continuous dark region instead of a boxed panel with two
  seams. Heading kept, recolored `text-ink/55` → `text-paper/55` for the dark bg.
- **The auto-scroll was already built** — the row has always carried the
  `data-marquee-*` hooks that [`marquees.ts`](../src/scripts/marquees.ts) drives
  (constant base drift + scroll-velocity boost, CSS `mq-drift` floor). It only
  *looked* static because it sat inside the centred panel and the pane forces
  reduced-motion. Made the row full-bleed (heading stays in `max-w-5xl`), so the
  strip drifts edge-to-edge behind the existing 8%/92% edge mask.
- **Legibility problem the panel was hiding.** On `#10150f`, Civitatis (pure
  `#000`) is invisible and Viator (dark-teal raster, no white master) near-so.
  Per Leo's choice, one uniform tint solves all four: `filter: brightness(0)
  invert(1)` collapses each mark to solid black (alpha kept) then lifts it to
  white — identical result on the inline SVG fills (Airbnb/GYG/Civitatis) **and**
  the transparent Viator PNG — at `opacity: 0.82` so it reads as a partner row,
  not a shout. This is a *whitening filter*, not a recolor of the source art;
  Airbnb/GYG/Civitatis all publish official reversed variants, Viator is the only
  bend. Component header comment + trademark note updated to say so honestly (the
  old comment claimed "no filters are ever applied to these marks").
- **Verified in the live DOM** (pane forces reduced-motion, so I drove it by
  hand): panel gone, section `rgb(16,21,15)`, all four marks
  `brightness(0) invert(1)` @ 0.82, heading present in off-white. Forced
  `.motion-ok` → all 4 sequences show, `mq-drift` runs, track translates left
  `0 → −99 → −296px` over the loop (2012px track = 4×503px seq → seamless).
  `astro check` clean (0/0/0, 114 files).
- Local only, not pushed (push = deploy).

## 2026-07-31 (night) — Photos go into the article from the phone, where he is standing

Client asked for a photo to be addable **inside the editor**, not only pickable
from a library filled on the separate /admin/foto page.

Reading the code first turned up why the ask exists: the two surfaces were never
connected. /admin/foto uploads against **its own draft id**, kept in localStorage
under `vp:bozza-foto`, while the editor's picker lists photos stored against the
**article's** draft id. Those are different KV prefixes, so nothing uploaded on
that page could ever appear in an article — and the editor's empty state said
*"Vai su «Foto» e caricane qualcuna"*, which sent him to do exactly the thing that
does not work. A new article's picker was therefore always empty, permanently.

- **Upload control in the photo block.** One `controlloCarica()` — a plain
  `<input type="file" accept="image/*">` inside a `<label>` (no contenteditable,
  no custom picker; on iOS that is what reliably opens the camera roll and offers
  "Scatta una foto"), 50 px tall, 16 px text so Safari does not zoom on focus. It
  runs the **existing** pipeline unchanged: `processPhoto` on the phone →
  `processAndUpload` → `POST /admin/api/foto`. Upload sits **above** the library
  grid and *is* the empty state; the grid and its "oppure scegli una foto che hai
  già caricato" heading only appear once there is something to choose from.
- **After upload:** the photo joins the shared `foto` array (so *every* block's
  picker refreshes), is auto-selected on the block, and the card is scrolled back
  under his thumb. The thumbnail renders from an **object URL of the bytes we just
  sent**, not a round-trip to the Worker — instant, and it saves ~400 KB of Rio
  mobile data per photo. `fotoUrl()` now resolves three kinds of photo (local
  blob → `pub:` committed → staged in KV) in one place.
- **The cover too.** Its `<select>` is server-rendered, so a photo added after
  page load was invisible to it — and on a *new* article the only way to get a
  cover was to make a photo block, upload, then delete the block. Same control now
  sits under the cover field, and new uploads are appended to the list.
- **One upload at a time**, editor-wide: two 24 MP decodes at once is how a phone
  runs out of memory, and on iOS `drawImage` fails *silently*. The second tap gets
  a sentence, not a queue.
- **/admin/foto is no longer a dead end.** Once a photo is stored it offers
  «Scrivi un articolo con queste foto» → `/admin/scrivi?bozza=<that same id>`, so
  the batch lands in an article's picker; the handoff clears `vp:bozza-foto` so
  the next visit starts a fresh batch instead of dragging every photo he ever
  uploaded into the next article (and eventually hitting the 40-photo cap).
- **Descriptions persist.** The block's description used to live only on the
  block, so the cover list went back to reading "Foto 1, Foto 2, Foto 3" on the
  next load — and a `<select>` has no thumbnails, so picking a cover was
  guesswork. One PATCH on blur (the route already skips the write when nothing
  changed, so an untouched field costs a read), plus `keepalive` on both this and
  /admin/foto's existing alt save — he types the last description and taps the
  next button in the same gesture, and a plain fetch dies with the navigation.
- Copy that had gone stale: the Foto block's hint ("Una delle foto che hai
  caricato" → "Una foto: la carichi qui dal telefono") and a new first Q&A in
  /admin/aiuto.

**Two bugs the walkthrough caught, both in the cover control** — the one control
that is created once and never redrawn, so unlike a photo block it cannot be
cleaned up by a repaint: a stale error (and its «Entra di nuovo» button) survived
under a cover that had since uploaded fine, and after a *successful* upload the
line sat there reading "La sto caricando…", which reads as stuck. Both fixed with
an explicit `pulisci()` on entry and on success.

**Verified** under `wrangler dev` on an isolated port + `--persist-to` (another
session held 8787), with a minted dev cookie, at a 375×812 viewport, driving the
real pipeline with real 900 KB+ archive photos: new article written with heading,
bold + italic, list and a directly-uploaded photo → "Vedi com'è" rendered
`p/h2/strong/em/ul/li/figure/figcaption` → `/admin/pubblica` reported *"L'articolo
è a posto"* (so publish-check accepts an in-editor upload end to end) · Rocinha
reopened via **Modifica** with `publishedSlug` frozen, the note reading
`/blog/rocinha-come-visitarla/`, the button reading **Aggiorna**, a paragraph
edited, and a `pub:` photo **swapped for a fresh upload** while the other kept its
`pub:` id · uploaded bytes confirmed 1200×1600 / 386 KB / EXIF-free and
byte-identical on the server · a WhatsApp-sized 640×480 rejected with the Italian
sentence in red, the block keeping its existing photo · double-tap refused with
"Sto ancora caricando l'altra foto" · /admin/foto handoff carried its batch *and*
its descriptions into a new article. `astro check` 0 errors · full `npm run build`
green (verify-build passes).

**Then merged to `main` and deployed — this was the Pages → Workers cutover.**
`main` had been running the *GitHub Pages* workflow all along (it had no
`wrangler.jsonc` at all); the Workers deploys until now were manual `cf:deploy`
runs off this branch. Merging replaced `deploy.yml`, so a push to main now builds
and deploys the Worker. Note `gh run list` shows the *current* name for a workflow
path against *old* runs, so those earlier "Deploy to Cloudflare Workers ✓" rows on
main were really Pages runs — misleading if you are reconstructing the history.

⚠️ **New CI trap, cost one red build.** The first CI build with `wrangler.jsonc`
present died before rendering a page: *"Failed to start the remote proxy session
… necessary to set a CLOUDFLARE_API_TOKEN"*. `ai` is a **remote-only** binding —
Workers AI has no local emulation — so the adapter's prerenderer opens a remote
proxy session against the real account *at build time*. The token was scoped to
the deploy step only. It passes on a dev machine regardless, because
`wrangler login` leaves an OAuth token in the keyring that the session picks up:
the same shape as every other trap here — it only fails where nobody is watching.
Fixed by giving the Build step `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`.

Live and verified on `https://vidapiena.leonardo-rodo.workers.dev`: homepage 200 ·
`/admin` **as a navigation request** 302s to `/admin/entra` (the asset-router trap
is not biting) · `/admin/api/*` returns the 401 Italian JSON when logged out ·
canonical/hreflang carry the real origin · blog page and sitemap 200.

🔑 **Open — Francesco has no login yet (almost certainly).** The local `.dev.vars`
holds exactly one account, Leo, and `push-secrets.mjs` is what pushed
`ADMIN_USERS` to the Worker, so production is Leo-only. It cannot be read back to
confirm (secrets are write-only, and the login is deliberately timing-safe, so
probing an address tells you nothing). Creating his account is one local run —
see docs/HOSTING.md; it must include **both** people, since the secret is the
whole array and pushing Francesco alone would lock Leo out.

⚠️ Note for whoever tests next: the Browser pane never has document focus, so
**focus/blur events do not fire there at all** (`document.hasFocus()` is false).
Anything blur-driven — both alt-save paths — has to be exercised by dispatching
the event directly; a real tap was not reproducible in the pane.

## 2026-07-31 (even later) — Back office: WordPress/Gutenberg-style article editing

Client liked the block editor and asked for it to feel more like WordPress: open
an **already-online article and edit it**, per-card **action icons** (modify /
delete / update), a **live preview** to see changes as in WordPress, and richer
**inline formatting** ("bold, numbers… study the Gutenberg"). Confirmed two
directions first: keep the phone-reliable **textareas** (styled blocks + live
preview, *not* contenteditable — the iOS reason still holds), and make delete of a
live article a **reversible "take offline"**, not a destroy.

Four phases, all on `cloudflare-migration`, none pushed:

- **Edit existing articles.** New `parse-markdown.ts` — `markdownToBlocks`, the
  exact inverse of `blocksToMarkdown`, so any published `.md` (incl. the five
  hand-written seeds) reopens in the editor. New `POST /admin/api/articolo`
  `apri-modifica` seeds a draft from the collection entry's raw `body` + `data`,
  freezes `publishedSlug` (→ the flow is "Aggiorna", same URL), and dedupes by slug
  so re-opening never piles up drafts. Committed photos come back as a **`pub:<key>`
  sentinel** `fotoId`: served for display by new `foto-pubblicata.ts` (GitHub raw
  media, no base64 decode → within the 10 ms CPU budget), and at publish they
  **pass through by key with no blob upload**, with new staged photos numbered
  *past* any existing `blog-<slug>-NN` so they can't collide. `sanitiseDraft` /
  `publish-check` / `pubblica` all learned the sentinel.
- **Card icons + take-offline.** `index.astro` rebuilt: every card has an SVG icon
  toolbar (`IconaAzione.astro`). Drafts: Continua / Anteprima / **Elimina** (wired
  the existing DELETE). Online: **Modifica** (→ `apri-modifica` → editor) /
  Guardalo online / **Metti offline**. Offline = `articolo.ts` `ritira` flips
  `draft: true` on **both twins** and commits (build drops it from the collection,
  so page + index + hreflang vanish together — no dangling hreflang); `ripristina`
  flips it back. Stale "publish button not finished" note removed.
- **Gutenberg inline formatting.** Added `_italic_` → `<em>` to `inline()` and
  `inlineHtml()` in lockstep, gated on a shared `isEmphasisBoundary` (CommonMark's
  no-intraword-underscore rule) so the emitted markdown is something **remark
  actually emphasises** — verified byte-identical to the published page (incl.
  `dall'_alba_` yes, `re_almente_` literal). Toolbar is now Grassetto / **Corsivo**
  / **Collega** (general `https://`) / Tour, on **every** text block incl. headings
  and lists, with `pointerdown` preventDefault so a tap doesn't blur away the
  selection it wraps.
- **Styled blocks + live preview.** Block textareas now echo the output (h2 big,
  quote indented italic). New **"Scrivi ↔ Vedi com'è"** toggle renders the article
  client-side via `blocksToPreviewHtml` (pure fn, no KV write). Extracted the
  duplicated `.article-body` CSS into one shared `src/styles/article-body.css` used
  by `BlogPostPage`, `anteprima`, **and** the live preview — the three can no
  longer drift.

**Verified.** `astro check` 0 errors · full `npm run build` green (verify-build:
no prerendered `/admin`, no client PII) · a bundled round-trip test — synthetic
blocks + **all 5 seed articles** parse idempotently (`blocks→md→blocks` stable) ·
italic parity **byte-identical** to remark's real output · runtime walkthrough
under `wrangler dev` with a minted dev session (no password used): dashboard shows
the new actions, **Modifica** on Rocinha parsed it back into a fully populated
editor (title, summary, `pub:tour-rocinha` cover, 10 blocks, photo alt text,
"Aggiorna"), and the live preview rendered `p/h2/img/blockquote/ul/strong/a`. New
API routes return the middleware's 401 JSON unauthenticated (registered + guarded).
`ritira`/`foto-pubblicata` need `GITHUB_TOKEN`, so their happy path is deploy-only.
`wrangler.jsonc` gained a `GITHUB_REPO` **var** (adapter auto-syncs the public env
var on build). Not pushed (push = deploy).

## 2026-07-31 (later still) — Tour galleries: vertical sticky deck → horizontal swipe deck

Client asked for the per-tour photo gallery to stop being an infinite vertical
scroll and become **a deck of cards flipped horizontally** — one photo stacked on
top of the next, swiped through like a physical pile.

Rebuilt `TourGallery.astro` + `deck.ts` around the site's **dual-form contract**
(one markup tree, two presentations — same discipline as the marquees' `.is-js`):

- **Static / no-JS / reduced-motion / failed-init:** a horizontal CSS
  **scroll-snap strip** — cards side by side, swipe or scroll sideways, captions
  visible, fully keyboard-reachable, zero JS. This is the readable baseline.
- **JS-live:** `deck.ts` adds `.is-live` to the section **as its last step**, and
  only then does CSS restyle those exact nodes into an **absolute pile** — front
  card + a peek of the two behind (scale/offset/rotate + a dimming shade), lifted
  with a soft shadow. A throw before `.is-live` leaves the strip intact; a failed
  init is a strip, never a stranded pile.

Interaction: **drag/fling** the top card either way → next (GSAP `Draggable` +
`InertiaPlugin`, both already free in 3.15); **‹ ›** buttons; **←/→/Home/End**
keys on the focusable `role="group"` stage; a live `aria-live` "Foto N di T"
status; progress **dots**; a mono live counter. The deck **loops** (past the last
wraps to the first, and backward from the first wraps to the last). Captions hide
in the pile — the counter/dots carry position.

**No ScrollTrigger** (unlike the old vertical deck) → the sticky-rect measurement
caveat is gone entirely. Height is `clientWidth × 0.75` (4:3) via a
**ResizeObserver**, so it's correct even when first measured in a hidden pane.
Initial/instant layout uses `gsap.set` (synchronous) not zero-duration `gsap.to`,
so the first paint is already the laid-out pile — no seeded-hidden flash. Motion
budget respected: transform/opacity only; `onDrag` writes, never reads layout.

i18n: added `galleryPrev` / `galleryNext` / `galleryPosition` (a `%c`/`%t`
template, rendered in Astro and re-templated in TS via `data-status-tpl`) /
`galleryHint` to **both** `it.ts` and `en.ts`.

**Verified:** `astro check` 0 errors · full `npm run build` green (Draggable +
InertiaPlugin bundle, verify-build gates pass) · static strip confirmed with JS
off · live state machine driven by hand through the frozen-ticker preview —
next / prev / backward loop-wrap / dot `goTo` / ArrowRight all keep counter, front
card and active dot in sync. Not visually screenshotable (preview pane runs
hidden), so peek offsets / shadow / drag physics are code-reasoned, not pixel-seen.
Not pushed (push = deploy).

**Adversarial review — 28 agents (4 dimensions × double-verify), 0 errors.** Two
findings survived; both were real a11y bugs I'd introduced and both are now fixed:

- **`aria-hidden="true"` on `.deck-nav`** wrapped the focusable ‹ › buttons — in
  the live pile that's a WCAG 4.1.2 "aria-hidden-focus" trap (keyboard/SR user
  tabs onto controls the tree announces as empty). Removed it; `display:none`
  already keeps them out of the static form. *Verified:* buttons now expose their
  `aria-label`s, no aria-hidden ancestor.
- **The static/reduced-motion strip had no keyboard-focusable scroller** —
  keyboard-only users couldn't reach photos 2…N (WCAG 2.1.1). Gave `.deck-track`
  `tabindex="0"` + `aria-label`; it's now the single keyboard entry in both forms
  (its keydown bubbles to the pile handler in live mode), so the stage's JS
  `tabIndex` was dropped. *Verified:* track focusable, ArrowRight from it still
  advances the pile.

Also folded in a rejected-but-fair note: `onDrag` no longer reads layout —
the drag threshold is sampled once on press. Everything else the review raised
(`overflow:hidden` on the frame, `is-live` ordering, the ~80 ms `busy` release,
`will-change`) was double-refuted as a non-defect. Re-checked: `astro check` 0,
full build green.

## 2026-07-31 (later) — Stage 3 could never have worked · stages 4 and 5 built

### 🔴 The photo upload was 100% broken in production, and every local test passed

`String.fromCharCode(...)` + `btoa` on a 400 KB photo costs **30 ms of CPU in
workerd**, against the free plan's **10 ms** per request. Every upload would have
returned error 1102. `wrangler dev` does not enforce the limit, which is why it
looked perfect — **the identical trap PBKDF2-at-100k fell into on the login.**
Fixed with the runtime's native `Uint8Array.toBase64()`: **1 ms**, byte-identical
output, confirmed *inside workerd* (`hasToB64: true, nativeMs: 1, legacyMs: 30`).
Had the iPhone test run first, all of it would have failed with an English
Cloudflare error page.

### Stage 3 verified for real, in a browser, on 24 MP originals

Previously only simulated with sharp. Now: EXIF rotation matches `sharp.rotate()`
at **3.31** mean pixel difference (every wrong orientation scores 71–76); the KV
round-trip reads back `exif: 0, xmp: 0, orientation: null`; base64 is byte-exact
(408 399 in, 408 399 out); uploads 201 with a live session. Still untested and
iPhone-only: **HEIC decoding**.

Ten defects found and fixed, the two worst being client-facing:

- **A dropped connection was reported as a broken photo** — *"Non riesco ad
  aprire questa foto. Provane un'altra."* Poor signal in Rio is the likeliest
  failure of all, and the message sent him hunting through his camera roll.
- **An expired session rendered the raw reason code `non-autenticato`**, beside a
  thumbnail that made it look saved.

Also: every uploaded photo was unreachable (id discarded, no index, draft id
regenerated per page load → a reload orphaned everything for 30 days) · a 60×40
image uploaded as "Pronta" · `larghezza=-99999&altezza=1e9` stored verbatim (now
read from the JPEG's own SOF marker) · any session could write into any draft ·
the 24 MP bitmap leaked on every throw path · the quality search did 4 encodes
and discarded 3 (now ≤3; the 9.7 MB photo went 6.4 s → 4.0 s **and** kept
1218×1600 instead of dropping to 975×1280).

### Adversarial review — 73 agents, 0 errors

Only 2 findings survived double refutation, both the base64 bug. The five stale
claims from last session were re-verified:

- **Rate-limiter KV exhaustion: REAL, high.** Worse than claimed — KV's 60 s read
  cache plus a non-atomic increment meant concurrent attempts all wrote the same
  value, and the `catch {}` swallowed the over-quota error, so it **failed open
  exactly when drained** while photo uploads and drafts stopped saving. → moved
  to the **Rate Limiting binding**: edge-local, zero KV writes, checked *before*
  PBKDF2, IPs folded to /64. Verified: blocks at 8/60 s, **0 `login-fail:` keys
  written**.
- **IPv6 bypass: partly real** — mechanically true, but brute force is refuted by
  the 62-bit passphrase; the real harm was the write drain, now gone.
- **`esci` GET: partly real** — cross-site `<img>` and link previews both refuted
  (SameSite-Lax blocks the cookie *write*), but a same-site prefetch survives →
  gated on Sec-Fetch metadata.
- **Cache-Control: partly real** → `no-store, private` on the whole admin area,
  set beside the guard so a new route cannot ship cacheable.
- **GitHub's 60-day cron: partly real but worse.** All three triggers shared ONE
  workflow file, so auto-disabling would have taken `push` down with it — silently
  killing stage 5's publish path during exactly the quiet period the project
  timeline predicts. `schedule:` removed (it is a no-op today anyway: no
  `BEHOLD_FEED_ID`).

Also fixed: **six EXIF-detection bypasses** (a single `0xFF` fill byte made a
GPS-bearing photo read clean — 18/18 assertions now pass) · Content-Length was
`Number(header ?? '0')`, so *omitting* it waved an unbounded body through · the
unauthenticated login POST parsed its body before any check.

### Two new build gates, both negative-tested

`npm run build` now fails if **anything under /admin was prerendered** — that is
a total auth bypass, since a prerendered page is served by the asset router in
front of the Worker and `src/middleware.ts` never runs — or if **client personal
data** appears in tracked source. And `npm run cf:deploy` refuses a build
carrying the placeholder origin: the config guard only fires under CI, and this
session's first local deploy was about to publish `https://vidapiena.workers.dev`
(a hostname nobody owns) into every canonical, hreflang and sitemap entry.

### ⚠️ Client data in the public repo

Francesco's mobile number was live in this file on `main`; redacted and pushed.
His business email is still reachable in history at `aa85a21` — a rewrite is a
force-push decision, deliberately deferred.

### Stage 4 — the block editor ✅

Seven block types and nothing else, so an article cannot render unstyled.
Textareas throughout (contenteditable fights the iOS keyboard); bold and tour
links wrap the selection and are re-parsed and escaped server-side.

**The preview is provably exact.** `BlogPostPage.astro` cannot render a draft
(`render()` needs a committed collection entry, and remark in the Worker would
eat the CPU budget), so the blocks render directly — and a build test drives the
same blocks down *both* paths and diffs them. The only divergence it found was
SmartyPants (`dall'alba` → `dall’alba`); with that mirrored the outputs are
**IDENTICAL** across all twelve blocks.

Autosave is **localStorage first, KV second** — 1,000 writes/day is shared with
everything else, so a save-on-timer would spend it in an afternoon and then fail
silently on the one feature whose job is not losing his work. KV gets a push once
a minute, on `pagehide` via `sendBeacon`, and on demand; a no-op save is refused
server-side. Verified: `L'alba: Rocinha dall'alto 🌅` round-trips and yields
`l-alba-rocinha-dall-alto`; unknown block kinds are dropped; oversized input is
clamped not rejected; `owner` is server-side; `../login-fail:1.2.3.4` as a draft
id gets a fresh one. Ownership 403s on every surface and leaks no text.

Plus the **in-app Italian help** and the **optional photo caption**
(figure/figcaption, keeps Astro's asset pipeline) — both Leo's 30/07 decisions.

### Stage 5 — the publish loop ✅ (token not yet wired)

Pre-flight validation → IT→EN via **Workers AI** (free, no second account) → **one
atomic commit** (blobs→tree→commit→ref, so the IT file, the EN twin and every
photo land together and trigger exactly one build) → honest progress → revert.

Photos go to GitHub as the base64 already in KV — no decode, no re-encode, which
is what keeps the commit inside the CPU budget. Phased so that **once the commit
lands, closing the phone is safe** and the screen says so. A translation failure
ships the Italian in the twin rather than stranding a half-publish: a missing EN
file is a live hreflang link to a 404, which is strictly worse.

Verified: an empty article, broken photo references, and a **duplicate of a real
published slug** are all caught with specific Italian messages; a valid article
passes; with no token the answer is an honest "not active yet, not your fault".

**Decisions taken with Leo:** fine-grained PAT scoped to this repo only
(Contents+Actions) — never a classic PAT, whose `repo` scope covers every
repository on the account · Workers AI to start, switchable.

**Not done:** the iPhone/HEIC test (Leo's, live now at `/admin/foto`) · the
`GITHUB_TOKEN` secret · merging to `main`.

## 2026-07-31 — DEPLOYED 🚀 + the review that caught a showstopper

**The site is live on Cloudflare Workers at <https://vidapiena.leonardo-rodo.workers.dev>** and
the back office works end-to-end: Leo logged in on a real phone and stayed logged in.

### 🔴 The back office was unreachable from every browser — and the test that hid it

`assets.not_found_handling: "404-page"` let Cloudflare's asset router answer *navigation*
requests itself. A request carrying `Sec-Fetch-Mode: navigate` that matched no static asset
got `dist/client/404.html` instead of falling through to the Worker — and there is no
`dist/client/admin`, so `/admin` and `/admin/entra` both returned the public 404. The Worker
never ran. **Nobody could ever have logged in.**

It passed verification last session because plain `curl` sends no navigation headers, and
without them the request *does* fall through and the login works perfectly. Any future check
of an on-demand route must use
`curl -H 'Sec-Fetch-Mode: navigate' -H 'Accept: text/html'`. Fixed with
`not_found_handling: "none"` — the Worker still renders the branded 404 with a real 404
status, so nothing is lost. ⚠️ **`run_worker_first: ["/admin/*"]` is NOT the fix**: once set,
anything not matching is handled by the asset router and never reaches the Worker, which
breaks the adapter's own prerender server (it POSTs to collect static paths; assets answer
POST with 405) and fails the **build**. Tried it, it failed, reverted.

### Other findings from the adversarial review (13 agents; 5 verifiers + the critic died on a usage limit, so ~50 raw claims remain UNVERIFIED and were not acted on)

- **Turnstile could not be activated as documented, and doing so locked the only user out.**
  The site key is `import.meta.env.PUBLIC_TURNSTILE_SITE_KEY`, inlined at *build* time, and
  `deploy.yml` never forwarded it (proved: `dist/server/chunks/entra_*.mjs` contained
  `const turnstileSiteKey = void 0;`). The secret is *runtime*, so setting it alone made every
  login fail `robot` against a form with no widget. Workflow now passes the variable;
  `missing-token`/`unreachable` get their own Italian message and no longer count toward the
  15-minute lockout, so a flaky Rio connection can't lock him out.
- **No session revocation.** `renewSession` rebuilt identity from the expiring token
  (`hash: ''` was the tell), so a session re-signed itself every ~65 days forever and rotating
  a password — the documented remedy — revoked nothing. The token now carries a truncated
  SHA-256 of the password hash and the guard re-checks membership against live `ADMIN_USERS`.
  **Verified**: rotating only the hash (same `SESSION_SECRET`, so the signature still
  verifies) kills the old cookie while the new passphrase logs in.
- **`SITE_ORIGIN`'s fallback is a hostname nobody owns** — Workers serve at
  `<worker>.<subdomain>.workers.dev`. CI now fails rather than ship it.
- **`robots.txt` + `llms.txt` shipped 9 dead absolute URLs**, live, from the first deploy —
  leftovers of the Pages era. `llms.txt` is the GEO/AI-citation surface, so this was silent
  and expensive. Both are now **generated from `SITE_ORIGIN`** (`src/pages/*.txt.ts`,
  prerendered), which also deletes them from the vidapiena.com cutover checklist.
- Lower severity, all fixed: `SESSION_SECRET` had no length floor (`importKey` accepts a
  1-byte HMAC key — a truncated paste was a silent downgrade) · the 100k PBKDF2 verify ceiling
  could only produce a 1102, never a login → 25k · `parseUsers` accepted a malformed hash, so a
  corrupt secret read as "wrong password" forever with **zero** log output · non-canonical
  base64url cookies verified identically (`token=`, `token%20`) → strict parsing, so future
  revocation can key on the cookie · `?errore=valueOf` rendered a function · a non-form POST
  500'd · **unauthenticated `/admin/api/*` returned a 302 to HTML that `fetch()` follows
  transparently — the stage 4/5 editor would have reported a successful save of an article
  that was never saved** → now 401 JSON.
- Checked and NOT a problem: Astro 7.1.3 defaults `security.checkOrigin: true`, so the CSRF
  origin check is live; `dist/server/.dev.vars` exists but `assets.directory` resolves to
  `../client`, so it is not in the published tree.

### Setup gotchas worth remembering

- The `workers.dev` subdomain is **not** offered until the first Worker exists — it was
  auto-assigned as `leonardo-rodo`. So `SITE_ORIGIN` cannot be set until after deploy #1,
  which means deploy #1 always bakes the placeholder. Deploy, then set it, then rebuild.
- **`wrangler secret put` must be run with the NAME only**, then the value pasted at the
  `Enter a secret value:` prompt. Passing the value positionally stores it as the *name* —
  which happened, putting `SESSION_SECRET`'s value where names are visible. Credentials were
  rotated. Deleting those malformed secrets is far easier in the dashboard than fighting
  PowerShell quoting over a JSON array.
- The Worker must exist before `wrangler secret put` (HOSTING.md had the order backwards).
- `admin-credentials.mjs` now takes **any number of `<email> <name>` pairs** and emits one
  `ADMIN_USERS` array and one `SESSION_SECRET`. Two runs produced two secrets and two arrays
  needing a hand-merge — the most breakable step in the setup, failing silently as "wrong
  password".

### Decisions taken with Leo

Analytics = **Cloudflare Web Analytics** + a "letto da N persone" figure inside `/admin` ·
Francesco-facing help = **in-app Italian help** inside the panel · photo captions = **build the
optional field now** (cheap during the block editor, expensive after) · **pt-BR still deferred**.
The first three override the approved plan's "explicitly out" list.

### Verified live

27 pages, IT+EN, tours, blog, article, 404 (real 404 status), sitemap (26 URLs, correct host,
`/admin` excluded), all 12 `llms.txt` URLs resolve 200. `/admin` 302s with
`X-Robots-Tag: noindex, nofollow` while public pages carry none. A wrong password gets the
Italian error and **no cookie**; an unknown email is byte-identical to a wrong password (no
enumeration); **no 1102**, so PBKDF2 at 20k fits the 10 ms free-plan CPU budget in production.

**Not done**: stages 3–5 (photo pipeline, block editor, publish loop). Turnstile deliberately
still OFF until Francesco has logged in once. Branch `cloudflare-migration`, **not pushed, not
merged** — `main` still points at GitHub Pages, and CI has never run this workflow.

## 2026-07-30 — Phase 3 begins: hosting moved to Cloudflare Workers ✅

- **Why**: the back office (`/admin`) that VISION §2 promised needs a server runtime — login, sessions, photo uploads, commits. GitHub Pages has none, so `output: 'static'` on Pages was a hard ceiling. Astro 7 is now maintained by Cloudflare (they acquired the team in Jan 2026) and `@astrojs/cloudflare` v14 targets Workers with KV-backed sessions on the free plan, so the host moved. Every public page is **still prerendered** — `output` stays `'static'`; only `/admin/*` sets `prerender = false`.
- **Decisions taken with Leo this session**: custom back office (not Decap/Sveltia/Keystatic — they all authenticate against GitHub and Francesco has no GitHub account) · whole site on Cloudflare Workers · the mandatory EN twin is **machine-translated at publish** · the editor is a **block editor**, Gutenberg-style, because that is both what "WordPress-like" means now and the most reliable thing on a mobile keyboard.
- **Installed**: `@astrojs/cloudflare@14.1.7` + `wrangler@4.115.0` (dev). `typescript` untouched at `^6` — 7.x still breaks `@astrojs/check`.
- **⚠️ `imageService: 'compile'` is mandatory** in the adapter options. The adapter's default changed to `'cloudflare-binding'`, which moves image transformation to **runtime Cloudflare Images** — a billable service and a different pipeline from the build-time AVIF/WebP derivatives sharp already produces. `'compile'` preserves the existing behaviour.
- **`base` is now `/`** (was `/vidapiena`). A Worker serves at the root of its hostname, and the adapter maps the assets directory onto `base` — a non-root base makes the served paths and the emitted asset URLs disagree. It also stopped the adapter writing a synthesized `wrangler.json` **inside** the served asset tree (`.assetsignore` only covers the assets root), which would have exposed it at `/vidapiena/wrangler.json`.
- **Origin de-duplicated**: `src/data/site.ts` now reads `import.meta.env.SITE` instead of repeating the origin, so `site` in `astro.config.mjs` is the single source. That config value reads `process.env.SITE_ORIGIN` — **`||`, not `??`**, because an unset GitHub Actions variable arrives as an empty string and `??` would let `site: ''` through and break the build. The vidapiena.com cutover is now: set the `SITE_ORIGIN` repo variable, and edit the absolute URLs in `public/robots.txt` + `public/llms.txt`.
- **Deploy**: `deploy.yml` keeps its triggers (push to `main`, `workflow_dispatch`, daily `cron '0 6 * * *'` for the Instagram refresh) and the `astro check` gate; the two Pages steps became one `npm run build` + `cloudflare/wrangler-action@v3` job. Deliberately **dropped `cancel-in-progress`**: a run started by the back office is publishing a real article and must not be cancelled half-way. Needs two new repo secrets (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) and optionally the `SITE_ORIGIN` variable.
- **`compatibility_date` is `2026-07-29`, not today**: the adapter prerenders *inside* the Workers runtime, so a date newer than the installed `workerd` binary supports fails the **build**, not just `wrangler dev`. Bump it only together with wrangler.
- **Verified** against the pre-migration baseline (27 pages / 594 `_astro` files): now **27 pages / 589 files**, fully explained — **−6** because the `<Picture>` `src` fallback is now deduped to reuse its 1200w `srcset` file instead of emitting a byte-identical twin (confirmed: `src` appears inside `srcset`), **+1** for the admin page's CSS chunk. All **553** HTML asset references resolve, **0** missing. Format counts identical (181 webp / 177 avif / 11 js / 3→4 css / 15 woff2). `astro check` → 0 errors. `wrangler deploy --dry-run` → 330 KB worker, 653 assets, bindings `env.SESSION` (KV) + `env.ASSETS`. On `wrangler dev`: every route 200, unknown path 404 via the real `404.astro`, `/admin` returns a **different timestamp per request** (genuinely on-demand), canonical + hreflang + sitemap on the new origin with no `/vidapiena` prefix anywhere, all **11** JS chunks serve 200 and `gsap@3.15.0` + `ScrollTrigger` import and apply a transform from the Worker.
### Stage 2 — the login (`/admin/entra`) ✅

- **Guard in `src/middleware.ts`**, not per page, so a new route under `/admin` cannot ship unprotected; it also sets `X-Robots-Tag: noindex` for the whole area. Verified the public site is untouched and gets no such header.
- **⚠️ The single hardest constraint here is CPU, not crypto choice.** The Workers *free* plan allows **10 ms of active CPU per invocation** and `crypto.subtle` counts against it. Measured: one PBKDF2-SHA-256 derive costs **~19 ms at 100,000 iterations** (workerd's hard cap), ~9 ms at 50,000, **~3.7 ms at 20,000**. The first implementation used 100,000 *because* it is the cap — it passed locally only because `wrangler dev` does not enforce the limit, and would have failed **every production login** with error 1102. Now **20,000**. This costs nothing: the strength is the **~62 bits of generated entropy**, not the hash cost. `verifyPassword` still accepts any stored count up to 100,000 so a differently-minted hash authenticates rather than reading as a wrong password, and the unknown-email decoy hash had to move to 20,000 too — left at 100,000 it would both blow the budget and make "unknown email" measurably slower than "wrong password", reintroducing the timing leak it exists to prevent.
- **`scripts/admin-credentials.mjs`** generates the passphrase, `ADMIN_USERS` and `SESSION_SECRET`, and writes nothing to disk. It is self-verifying: entropy is computed from the real word-list length, it **dies on a duplicate word**, and it **refuses to run below a 60-bit floor**. The first draft produced **31 bits** (5 words from a 72-word list) — fine online, but crackable in an afternoon offline if `ADMIN_USERS` leaked. Now 278 unique accent-free Italian words + a digit group = **62 bits**.
- **Session**: self-contained HMAC-signed cookie, not a KV record — the free plan allows 1,000 KV writes/day and a per-request write would be the first ceiling hit. One year, sliding renewal, HttpOnly + SameSite=Lax, `Secure` only over https (a Secure cookie on plain-HTTP localhost is dropped silently and looks exactly like a broken login).
- **Fails closed everywhere**: missing `SESSION_SECRET` or unparseable `ADMIN_USERS` → no users → nobody gets in, so a misconfigured deploy is a locked door not an open one.
- **Rate limit** in KV, written only on failures (10 per IP per 15 quiet minutes). Turnstile is wired but inactive until keys exist. Astro's CSRF origin check turned out to reject POSTs with no `Origin` header for free.
- **Verified on `wrangler dev`**: unauthenticated `/admin` redirects; wrong password sets no cookie and shows the Italian error; correct password issues the year-long cookie with the right attributes; the dashboard lists all 6 articles with the draft marked `Bozza`; **a flipped signature, a garbage token, an expired-but-validly-signed token and a payload swap reusing a valid signature are all rejected**; the limiter blocks on the 11th attempt (and then correctly blocked my own subsequent valid login — the fix was clearing local KV, not the code).

### Design review (13 agents) — what it changed

Ran after stages 1–2 were built. It voted **2–1 for the architecture we chose**, and most of what it flagged against the working tree was already fixed mid-session (`getKV`'s signature, the base-path asset layout). Four findings survived:

- **`updated` → `dateModified`** in the Article JSON-LD plus an "Aggiornato il" line. Flagged as un-retrofittable: the editor's whole purpose is revision, and without this an edit is indistinguishable from first publication to Google and AI crawlers, defeating the freshness half of the SEO/GEO strategy. Additive and optional, so the ten existing articles stay valid. Verified the IT article emits it and the EN twin without the field claims nothing.
- **In-app-browser warning on the login.** A link sent over WhatsApp opens in WhatsApp's WebView, which has its own cookie jar and no keychain access — he would log in there and appear permanently logged out in Safari, defeating the one-year session entirely.
- **`?email=` prefill + a real `mailto:` recovery link.** Typing an address exactly right on a phone is pure friction on a single-user portal, and a typo is deliberately indistinguishable from a wrong password.
- **`cacheDir` moved out of `node_modules` + an `actions/cache` step.** `npm ci` wipes `node_modules/.astro`, so CI was re-encoding all 545 derivatives every run — most of the 6–7 minute build Francesco waits through after tapping Pubblica.

Still open from the review, for the stages ahead: pt-BR is designed out of the data model while VISION requires it; no image captions; no analytics (VISION's own #1 risk is that he abandons the blog); nothing Francesco-facing exists on disk yet; blog index has no pagination; and `unlisted` cannot be excluded from the sitemap via the synchronous `filter` callback.

- **Not done yet**: **stages 3–5** — photo pipeline, block editor, publish loop. And nothing is deployed: that needs Leo's Cloudflare account and the two repo secrets. On branch `cloudflare-migration`, **not merged, not pushed**; `main` still deploys to GitHub Pages, so the fallback is intact.

## 2026-07-22 (later 4) — Type-check gate: the i18n contract is now enforced ✅

- **Why**: `en.ts` is typed against `it.ts` (`export const en: typeof it`), but `build` was plain `astro build` and neither `typescript` nor `@astrojs/check` was installed — a missing translation key only surfaced at prerender **if** that key happened to be called; a missing plain string shipped silently as `undefined`.
- **Fix**: installed `typescript@^6.0.3` + `@astrojs/check@^0.9.9` (dev). ⚠️ **`typescript` must stay on 6.x** — bare `npm i -D typescript` resolves to **7.0.2** (native compiler), which doesn't expose the programmatic API `astro check` needs (hard error at startup). Added `"check": "astro check"` and made `"build": "astro check && astro build"` — since `withastro/action@v3` in `deploy.yml` runs the package `build` script, CI is gated with no workflow change.
- **Also**: fixed the 8 `astro check` hints — `z` re-exported from `astro:content` is deprecated in Astro 7 → `content.config.ts` now imports `z` from `astro/zod` (Astro's own recommended replacement).
- **Verified**: `npm run check` → 0 errors / 0 warnings / 0 hints (72 files). Negative test: deleting `meta.ogAlt` from `en.ts` → exit 1, `ts(2741) Property 'ogAlt' is missing` (then restored). Full `npm run build` green end-to-end (check + 27 pages + sitemap). **NOT pushed.**

## 2026-07-22 (later 3) — Tour photo decks (every original on-page) + first 5 blog posts ✅

- **Why**: Leo asked for (a) **every** image from each tour's `media/` folder on its tour page as a stacked "deck of cards" — one card riding over the previous as you scroll — and (b) **5 short sample blog posts** in Francesco's voice with real photos, template-conforming so they migrate 1:1 to the phase-3 CMS back office.
- **Photos**: `photo-manifest.json` +29 entries (`rocinha-01…12`, `vidigal-01…15`, `tavares-01…05`, `giorno-01…09` — key = tour prefix + source file number, so every key traces to its original; already-processed originals keep their `zone-*`/`marquee-*`/`tour-*` keys, never re-encoded). `maxW` 2000, dropped to 1600 for the 20 dense shots; 46 photos, 21 MB total (some dense favela scenes still exceed the 400 KB advisory — source-only weight, browsers get AVIF/WebP). `tours.ts` galleryKeys now carry the full sets: rocinha 12, vidigal 16 (incl. formerly-orphaned `zone-2-lajes`), tavares 7, giorno 9 — hero `[0]` + deck order.
- **The deck** (`TourGallery.astro` rewrite + new `scripts/deck.ts`, registered in `main.ts`): dual-form per §4 — static/reduced-motion = plain 4/3 photo column with mono captions + "N fotografie"; `.motion-ok` = the **`li.deck-item`s themselves go sticky** (containing block = the `ol`, so each card pins at `nav+2.75rem` while the next rides over it — later siblings paint on top, no z-index), sticky deck-head with live `01 / NN` counter (`tabular-nums`, aria-hidden; static total swaps in via CSS). `deck.ts` scrubs only transform/opacity: covered card settles to `scale .94` + `.deck-shade` dims to `.3` (`trigger: next`, `top bottom→top 25%`), counter via per-item toggle at 55%. **Measurement caveat (review-caught)**: stuck sticky rects report pinned offsets, so `refreshInit`/`refresh` listeners un-stick items for every measurement pass + one corrective `refresh()` after creation — verified stable: `ScrollTrigger.refresh()` fired with 6 cards stuck leaves starts byte-identical. Cards have paper bg (covered captions can't ghost through); heights all viewport-derived (zero CLS, no stale triggers from lazy loads).
- **Blog**: 5 IT+EN pairs (same slug = hreflang pair — EN twin is **required**, BaseHead emits alternates unconditionally), `draft:false`, frontmatter = exactly the schema (CMS contract): `visitare-una-favela-e-sicuro` (22/07, flagship safety keyword) · `rocinha-come-visitarla` (15/07) · `vidigal-al-tramonto-come-arrivare` (08/07) · `tavares-bastos-la-favela-piu-tranquilla` (01/07) · `cosa-vedere-a-rio-in-un-giorno` (24/06). Template: Francesco first-person intro → H2s → blockquote in his voice → "I numeri" citable-facts list (GEO) → 2 inline images (`../../../assets/photos/<key>.jpg`, IT/EN alts; marquee alts reused from Community.astro) → relative CTA `../../tour/<slug>/` (verified resolving in both locales). **`cover` now renders**: post hero 16:9 (`BlogPostPage`, + og:image + Article JSON-LD image) and index thumbnails (`BlogIndexPage` 3-col row). `modello-articolo.md` documents cover/inline-image/link patterns for Francesco.
- **Ultra-review (13-agent workflow) confirmed 8 findings, all fixed**: sticky-rect measurement (above) · blanket `will-change` removed (was promoting up to 15 viewport-size layers) · 12px captions `ink/55→ink/65` (3.97:1→5.5:1 AA) · `galleryCount` n=1 pluralization · blog facts: "max 19 sempre"→"max 19–20" (Tavares is 20), community-fee overclaim for Tavares reworded, "auto privata"→"auto o van privato" per note tours (site's own giorno copy has the same imprecision — flagged as separate task, not touched here). Refuted: sunset-timing, a11y photo-count, one fact claim.
- **Verified**: `npm run build` green (27 pages, 545 image derivatives); dist deck counts 11/15/6/8 per tour ×2 locales; hreflang pairs + Article JSON-LD + og:image on all 10 posts; deck driven by hand in the preview (pane reports `prefers-reduced-motion: reduce` → motion gate correctly never boots there; forced `.motion-ok` + replicated init via `?vpdebug=1` GSAP): pin at 108px exact, mid-scrub interpolation, counter ticks, paint order, last-card full-scale, clean section exit. **NOT pushed** (push = deploy; Francesco should read the 5 IT posts first).
- **Note**: `.claude/launch.json` (parent, local) gained `vidapiena-preview-4322` — serves `dist/` on 4322 when another session holds 4321 (Astro dev is single-instance).

## 2026-07-22 (later 2) — Floating-island nav + hero fit + badge seal ✅

- **Why**: Leo disliked the top nav ("not modern"), and on opening the landing "didn't see everything" — the hero content was cramped against the bar and the circular badge was cut off on the right. Asked for a more modern/professional, **"spatial"** nav and a hero that fits one screen.
- **Diagnosis (measured at 1280×720, the hidden pane can't screenshot so geometry via `getBoundingClientRect`)**: the old full-width solid bar read generic/dated; the bottom-anchored headline block was **663px tall** in a 720 viewport, so its top (the eyebrow) sat at y=57 **under** the nav (ended y=65) — the collision Leo felt; the `h1` alone was **317px** because `clamp(…5.5rem)`+`max-w-[16ch]` wrapped line 1 into 3–4 lines; and `.vp-sticker` spanned y=648→**788** (68px below the fold) → bisected.
- **Nav → floating glass island** (`Nav.astro`, DESIGN.md §11): the bar became a frosted-ink **pill** (`radius 999px`, `backdrop-filter: blur(16px) saturate(1.15)`, hairline `paper/12` + a soft elevation shadow + one inset top highlight — depth, not glow) detached from every edge, centred, capped `75rem` (aligns to the `px-10` gutters at laptop widths, floats free wider). `.site-nav` is now the click-through frame (`0.75rem` top gap, `pointer-events:none`); only `.nav-island` catches events. The **`--nav-h` (4rem) contract is preserved** — `0.75rem` gap + `3.25rem` island = 4rem to the pill's bottom — so every anchor offset / drawer padding is unchanged. Three states verified: static/subpages/reduced-motion = solid `ink/0.68`; motion-path over the hero = light `ink/0.32`; scrolled-past-hero = condenses to `ink/0.68`. `@supports not (backdrop-filter)` → near-opaque fallback. `scripts/nav.ts` untouched (the overlay→solid flip and the `vp:intro-done` entrance animate `[data-nav]`, still correct).
- **Hero → fits one screen** (`Hero.astro`): `h1` re-sized to a clean **two lines** — `clamp(1.85rem,4.5vw,3.4rem)` + `max-w-[60rem]` (line 1 measures 696–745px per locale, well inside the 960px cap; dropped `max-w-[16ch]` + `text-balance`). Content now clears the nav with ~170px to spare at every width. Hero stays a full `100svh`, so the **intro→poster handoff contract (§5) is intact**.
- **Badge → fully-visible seal** (`Landing.astro`): lifted `.vp-sticker` (`top:-8.25rem` / `md:-11.75rem`) so the whole badge + its `-24%` orbit ring sit inside the hero's lower-right instead of being bisected by the fold. It's no longer a seam-straddle (impossible without shrinking the hero, which §5 forbids). **Hidden `<768px`** where the bottom-anchored headline fills the lower two-thirds and leaves no clear corner; the brand still rides in the nav + footer. DESIGN.md §6 + §12 amended.
- **Verified** across 375 / 768 / 1024 / 1280 (DOM geometry, not screenshots): headline is 2 lines at every width, eyebrow clears the island everywhere, badge fully in-view ≥768 (orbit bottom 706 ≤ 720) with **no** overlap of any content box, hidden `<768`, no horizontal overflow, **0 console errors**, subpage `solid` variant + PageHero clear the pill. Overlay `ink/0.32`↔`0.68` targets confirmed by toggling `.motion-ok`/`.is-scrolled` with transitions off (the frozen-clock pane leaves CSS transitions mid-interpolation otherwise).
- **NOT pushed** (push auto-deploys — Leo triggers). Untested live: the actual scroll-flip animation and the intro entrance, since the hidden pane freezes rAF/CSS clocks; the CSS mirrors the previously-working pattern.

## 2026-07-22 (later) — Logo fix + carousel hardening + the continuum redesign ✅

- **Why**: Leo reported (1) Viator+Airbnb badges broken sitewide, (2) the "A comunidade" animated carousel apparently deleted, (3) the official circular badge (`visual-references/new-logo.jpeg`) missing from the site, (4) the landing reading as stacked bands — asked for a seamless "spatial" continuum, stronger text/image contrast, and a more visible Italy↔Brazil palette.
- **Safety first**: the whole 22-page redesign was untracked → committed as baseline `be31aa8` before touching anything; one commit per phase since. **NOT pushed** — push auto-deploys via Actions; Leo triggers when ready.
- **Logo fix (root cause was never the files)**: all four marks valid; broken icons = stale cached HTML referencing hashed asset URLs another build no longer emits, plus `airbnb.svg` hashing differently local (CRLF) vs CI (LF) with no `.gitattributes`. Fixed: `.gitattributes` pins eol (airbnb.svg re-checked out LF, 3454B = the committed blob); new `OtaLogo.astro` inlines the 3 SVG marks at build time (inline SVG cannot 404) with viewBox-derived `aspect-ratio` reservation; Viator stays PNG. `platforms.ts` slimmed to `{key,name}`; Hero's duplicate import set removed. Users must hard-refresh once (Ctrl+F5).
- **Carousel**: never deleted — never committed, and fragile: all six inits shared one rAF callback, so any earlier throw stranded the marquee frozen in `.motion-ok` layout (reads exactly as "deleted"). Now: per-init try/catch in `main.ts` + inside `text-reveals.ts`; CSS `mq-drift` base loop under `.motion-ok` (server-rendered even sequence counts 2/2/4, duplicates `.mq-dupe` hidden statically) so the band **always** visibly scrolls; `marquees.ts` adopts the CSS position (`DOMMatrix.m41` → `.is-js`) for a seamless takeover. `?vpdebug=1` → `window.__vp` harness hook.
- **Official badge**: `BrandBadge.astro` (circle crop, 4% overscan → the yellow ring is the edge) — nav 34px every page, footer 56px, hero sticker 140/92px straddling the hero seam with a 35-char orbit textPath ring (rotates under `.motion-ok` only). JSON-LD `logo`/`image` → `icon-512.png`; `scripts/make-icons.mjs` regenerated favicon / apple-touch / icon-512 from the badge.
- **Continuum** (the descent 304m→0m returns as the page's spine — DESIGN.md §12): `.scrim-b` raised-floor scrim (hero) · zone washes `band-tint-*` (azzurro/verde/ouro, ≤13%) · FinalCta re-plumbed ink→notturno→ink · verde duotone at rest on community photos (lifts on hover with the grayscale) · rosso spray-stroke under "in italiano." + rosso stat dot (rosso points, never fills) · `MorroDivider.astro` stepped favela rooflines on both ink↔paper edges · Guide portrait straddles the seam (`md:-mt-24`) · `RouteMark.astro` descent rail with waypoints 304/180/120/60/0 (≥1440px, scrubbed in `spatial.ts`) · TrustBadges panelized (ink band, floating paper panel). No hard seams left on the landing.
- **Docs**: DESIGN.md amended (Forbidden gradients doctrine, §6 badge rules, new §12 continuum + marquee resilience).
- **Verified** (dist via `vidapiena-preview`, DOM/computed-style proofs — screenshots impossible in the hidden pane): 0 console errors · all assets 200, zero OTA-SVG requests (22 inline `<svg>` marks) · CSS drift deterministic (x = 0 → −535.33 → −1606 px at 0/8/24s of the 48s loop, via `getAnimations().currentTime`) · static path clean (dupes `display:none`, swipeable snap strip, wrapped words) · JS handoff: after manual init all 3 rows `is-js`, keyframe loop off, words row adopted at exactly −50% (−2989.31px) · rail scrub live (segments 1/0.42/0/0/0 mid-page under the manual `gsap.updateRoot` clock), curtain lifted · mobile 375px: sticker 92px, rail hidden, images 260px, no straddle · EN locale mirrors IT (localized orbit ring, "0 M · sea level"). **Caught & fixed in verification**: Astro's scoped `.mq-seq[data-astro-cid]` (0,2,0) outranked the global `.mq-dupe` hide rule by bundle order → static path showed doubled content; hide rule now `.mq-dupe.mq-dupe` (0,3,0).

## 2026-07-22 — Verified OTA deep-link rendering end-to-end ✅

- **Why**: Leo asked to connect the 4 tours to the real OTA booking links from `Context Knowledge/OTA-LINKS.md`. Inspection showed the wiring was **already complete on disk** — all 11 URLs match `src/data/tours.ts` `otaLinks` verbatim and are consumed by the cards, `TourBooking` and JSON-LD — so the task became a **rendering verification**, no code changes.
- **Method**: `npm run dev` (`vidapiena-dev`, :4321), then DOM extraction (`javascript_tool`) of every `a[rel~="sponsored"]` per surface. This is the reliable proof because the preview pane runs hidden — screenshots time out and the tours-grid reveal animation stays frozen, but the badge `href`s are in the DOM regardless of paint state.
- **Home tours grid**: 11 deep-link badges, grouped **2/3/2/4** (Rocinha · Vidigal · Tavares · Un Giorno), each with the exact expected URL, `rel="noopener noreferrer sponsored"`, `target="_blank"`.
- **4 tour detail pages** (`#prenota`): correct per-tour badges (2/3/2/4), all on the `hasLive` branch ("Prenota su una di queste piattaforme:"), **0** unlinked/"coming soon" spans.
- **Negative checks**: on `/` the only 11 deep links live inside `#tour`; the Hero mini-row + `TrustBadges` (8 marks) and the `/contatti/` trust row (4 marks) render **unlinked**, as intended. A missing platform renders no badge (never a placeholder).
- **EN locale**: `/en/tour/un-giorno-a-rio/` shows the same 4 deep links under English copy ("Book on one of these platforms:") — locale-invariant slugs + shared `otaLinks` confirmed.
- **Verified**: no dev-server build errors; **0** console errors on home + tour pages. Screenshot capture blocked by the hidden-pane compositing limit → the DOM-extracted `href` tables are the proof artifact.
- ⚠ **Left as-is (out of the "verify only" scope this session)**: the two `airbnb:` comments in `tours.ts` still read *"calendar closed / Sold out as of 21/07"*, whereas OTA-LINKS.md's 22/07 update says both listings are now bookable — comment-only, the links themselves are correct. Pre-existing open items unchanged (GYG €64 vs R$270; Civitatis IT-only badge on both locales).

## 2026-07-21 (later 4) — Multi-page redesign: nav + 4 tour pages + OTA booking, WhatsApp out 🧭

- **Why**: Leo reviewed the live one-pager and asked for a structural redesign — (1) the native white Windows scrollbar clashed with the ink page; (2) the tours had to be **all visible at once**, not a one-at-a-time fly-through; (3) **WhatsApp out** as booking channel: bookings go through the OTA platforms; (4) a **navigation menu + real pages** (blog, contact, the guide); (5) an **Instagram section** on the landing; (6) the 5-zone descent, the tagline and the sea-level CTA **removed** ("I like the idea, but I don't see the point"); (7) keep the 3D spatial feel. Decisions confirmed via 4 questions: grid all-visible · **4 tour detail pages now** (SEO) · descent removed entirely · real OTA deep links.
- **Site is now 22 pages** (was 3): `/` + `/tour/<4 slugs>/` + `/blog/` + `/la-guida/` + `/contatti/`, each ×IT/EN, + 404. Slugs are **locale-invariant** (only the `/en` prefix differs) so `@astrojs/sitemap`'s prefix-swapped hreflang alternates stay valid by construction.
- **Plumbing** (`i18n/index.ts`, `BaseHead`, `Base`, `LangSwitch`, `Footer`): new `pagePath(locale, path)` helper; one `path` prop threaded everywhere makes canonical/hreflang/og:url per-page and the **language switch land on the same page** instead of bouncing to the other homepage. `Base` grew `title/description/ogImage/nav` props + a `head` slot (JSON-LD moved out to per-page graphs); hero-poster preloads are landing-only.
- **Nav** (`Nav.astro` + `scripts/nav.ts`): fixed header on every page — wordmark, 5 links, LangSwitch, hamburger. Landing = `overlay` variant (transparent over the hero, turns solid past 60% of it via ScrollTrigger; **static path forces it solid from first paint** — the flip needs JS). Drawer: full-screen ink panel *under* the bar (bar stays usable), a11y state machine in an **ungated** component script (aria-expanded, Escape, scroll lock, focus moves), open/close choreography = pure CSS transitions staggered by `--i`, guarded by `prefers-reduced-motion`. On first visit the nav rides in on `vp:intro-done`. Footer carries the same 5 links (no-JS fallback + crawler path).
- **Tours grid** (`ToursGrid.astro` + `tours-grid.ts`, replacing `ToursDeck` + `tours-deck.ts`): all 4 cards in a 2-col grid (1-col mobile), natural height — **≈1900svh of scroll runway deleted** across deck+descent. What survives of the 3D: a once-only entrance (cards rise from `z:-420` with stagger; pre-hide in JS so a failed init can never blank the grid) and a ±3° `quickTo` hover tilt on fine pointers (rect cached on pointerenter — no layout reads per move). Card CTA → the tour's detail page; small per-card platform icons render only for live `otaLinks`.
- **Tour pages** (`components/tour/TourPage.astro` + `TourBooking` + `TourGallery` + `Breadcrumbs` + `pages/tour/[slug].astro` ×2): breadcrumb bar → photo hero (galleryKeys[0], eager/high — the page's LCP) → mono facts strip (durata·gruppo·lingue·prezzo) → narrative + highlights → gallery → practical `<dl>` + includes → prices (**tier table for Un Giorno a Rio**, tabular-nums) → booking section → sibling links. All copy in the dicts under `tourPage` (facts verified against `note tours.md`), full `TouristTrip` JSON-LD + `BreadcrumbList` per page; the landing `ItemList` slimmed to name+URL summaries pointing at the pages (Google's list→detail split).
- **OTA booking wired with the real links** from `Context Knowledge/OTA-LINKS.md` (collected earlier today): Viator 4/4 · GYG 4/4 · Airbnb 2 (Vidigal, Giorno — ⚠ calendars still "Sold out") · Civitatis 1 (Giorno — ⚠ per-group, Italian-only). Rendering per that doc's rules: per-tour badges show **only live platforms** (Rocinha/Tavares honestly show 2), `rel="noopener noreferrer sponsored"`, `target="_blank"`; the global `TrustBadges` marquee stays **unlinked**; marquee clones now also get `tabindex="-1"` (aria-hidden alone left cloned links tab-reachable). JSON-LD `sameAs` picks all 11 URLs up automatically.
- **WhatsApp fully removed** (dist grep = 0 hits): hero ghost → "Contatti", card buttons → detail pages, final CTA → tours + Instagram, `site.ts` number+helper deleted, `llms.txt` booking wording now platform-first + Instagram DM. Instagram is the one direct channel (contact page, booking fallback, footer, final CTA).
- **Removed**: `components/descent/` (4 files), `scripts/descent.ts`, `scripts/backdrop/` (the `FrameSequenceBackdrop`/M7 seam went with it — the 5-clip canvas-scrub plan is retired with the section), `data/zones.ts` (`ALTITUDE_TOP` inlined into `IntroLoader`, which keeps its 304→0 altimeter), `Tagline.astro`, dict blocks `descentIntro`/`zones`/`tagline`/`cta`. Zone photos stay as gallery/Instagram material — **except the AI-generated `zone-5-asfalto`, excluded from galleries and the Instagram band** (it would misrepresent as a real photo).
- **New landing order**: intro → hero → **tours grid** → community → guide (+ "La mia storia →" link) → **Instagram band** (6 real curated tiles + follow CTA — static, no embed script) → minimal final CTA ("Pronti a scoprire la vera Rio?") → trust badges → footer.
- **Scrollbar fixed**: `color-scheme: dark` + standard `scrollbar-color` (+ `::-webkit-scrollbar` for classic-scrollbar Safari) — no more white strip on ink; the page is also massively shorter, so the thumb reads sanely.
- **Blog scaffold**: content collection (`src/content.config.ts`, zod schema, `blog/<locale>/<slug>.md`, same slug = hreflang pair), index with an honest empty state ("Primi racconti in arrivo"), article layout with `Article` JSON-LD dormant until a post exists, one `draft: true` template file documents the format. **No invented content ships.**
- **New pages**: `/la-guida/` (bio + stat grid + portrait, `AboutPage`+`Person` JSON-LD) · `/contatti/` (Instagram DM primary, platform trust row, links to the 4 tour pages, logistics notes, `ContactPage` JSON-LD).
- **Verified**: `tsc --noEmit` + `npm run build` green at every phase boundary (17 HTML pages); dist grep for `wa.me|whatsapp` = zero; Phase-0 head diff = byte-identical baseline except the CSS hash. Full dist/browser verification pass follows in this session.
- ⚠ **Open**: Airbnb calendars closed (badges live but land on "Sold out" — drop the two `airbnb:` keys in `tours.ts` if Francesco won't open availability before launch) · Civitatis badge shows on both locales though the product is Italian-only (consider locale-gating later) · GYG favela price shows €64 vs R$270 catalog (unresolved upstream) · `giorno` min 2-vs-4 / max 15-vs-20 still unconfirmed (site ships the tier table's own bounds 2–15) · galleries are thin (2–4 photos) until a new `npm run photos` curation pass.

## 2026-07-21 (later 3) — OTA deep links collected 🔗 → `Context Knowledge/OTA-LINKS.md`

- **Why**: the site's per-tour platform badges need to deep-link each tour to *its own* booking page on each OTA, so a visitor books where they prefer. `src/data/tours.ts` shipped with four empty `otaLinks: {}` and a `TODO(Leo)` — this session closed the data gap.
- **Method**: read live from each supplier back office via Claude in Chrome (Leo already authenticated) — Airbnb Host listings, Viator Supplier Center, GetYourGuide Supply Partner, Civitatis Partners — then each public URL was opened and verified.
- **Result: 11 live booking links across the 4 tours.** Viator **4/4** (`5667099P1/P3/P4/P5`) · GetYourGuide **4/4** (`1358085 / 1356093 / 1358940 / 1375161`, all Bookable) · Airbnb **2/4** (Vidigal `7147633`, Un Giorno a Rio `7160484`) · Civitatis **1/4** (activity `54625`). Full matrix + copy-paste `otaLinks` block + badge/JSON-LD rendering notes in **`Context Knowledge/OTA-LINKS.md`** — deliberately kept **outside the repo** (it records platform approval states), so the tracked docs only reference it by name.
- **Findings worth acting on**: (a) both Airbnb listings are public but render **"No availability — Sold out"** → a badge linking there converts at zero, so open the calendar or ship without Airbnb badges; (b) Airbnb still `Declined` on Rocinha (×3) and Tavares Bastos (×2) → those two tours have no Airbnb link; (c) Civitatis carries only the full-day tour, sold **per group, Italian-only** — don't render it as a per-person price; (d) GetYourGuide shows the favela tours at **€64** vs the R$ 270 (≈€43) catalog target — verify what's configured; (e) **GYG "Un Giorno a Rio" (`1375161`) is now live** — it was last recorded as blocked on the insurance/EU attestations.
- **Next**: wire `otaLinks` into `tours.ts` + `TourCard.astro` (`rel="noopener noreferrer sponsored"`, `target="_blank"`), add the URLs to each tour's JSON-LD `sameAs`, and keep the WhatsApp fallback wherever a platform link is absent.

## 2026-07-21 (later 2) — Brazil–Italy re-theme + PROOF-grade motion layer + DESIGN.md

- **Why**: Leo brought the `PROOF/` reference site (a React + Framer Motion fashion site) and asked to port its feel — the opening video experience, the scroll-velocity "COMMUNITY" band, its text animations and spatial chrome — plus a proper design document and a colour system built on the actual Vidapiena idea: **Brazil + Italy**. PROOF is Framer Motion; we are GSAP, so nothing was copied — every effect was re-implemented on our own stack and gate.
- **Decisions taken with Leo** (3 questions): intro = **auto-playing loader**, not PROOF's click-gate (a booking site cannot put a door in front of ad traffic) · intro visual = the **existing spray-paint logo-reveal video** (already produced, on-brand, no new credits) · colour = **full re-theme**, not accents.
- **Palette (`global.css` `@theme`)** — the old dawn→dusk stops are gone. Both flags share **green**, so that is the bridge and the brand hue: `verde #0e7d3f` / `verde-scuro #0a5230`, Brazil's `ouro #f3c53d` (the working accent — buttons, focus, selection, active ticks) and `azzurro #2a66a4`, Italy's `rosso #bb2431` (rationed: dots and the loader playhead only), `notturno #14304a`, on a green-leaning `ink #10150f` and Italian ivory `paper #f7f3e8`. Contrast computed, not eyeballed — full matrix in DESIGN.md, incl. two hard bans (**ouro as text on paper = 1.47:1**, rosso small-on-ink = 3.00:1).
- **Zone grades remapped** (`zones.ts`): gold → sky → **green in the alleys** → red on the climb → dusk at sea level. The descent now tells both flags as one journey down.
- **The opening** (`IntroLoader.astro` + `intro.ts`): auto-plays once per session (`sessionStorage`), ~3s landscape / 2.5s portrait, skippable by click / tap / button / `Escape`. Logo video at `playbackRate = 2` (6.04s master → 3.02s) behind a vignette, **altimeter counting 304 → 0**, live **Rio ⇄ Roma clocks** (the Brazil–Italy duality, stated as instrumentation), red playhead sweeping a 220-tick ruler, then a `clip-path` curtain lifts onto the hero. Deliberately **outside** the motion gate — it must beat the idle boot — so it carries the same refusals inline and ships GSAP-free (~2KB, rAF only). `hero-video.ts` now stands down when `window.__vpIntroRan` (claimed at *start*, not end, because the idle boot lands mid-intro) so the reveal never plays twice; the poster it lifts onto is the video's own final frame.
- **Community band** (`Community.astro` + `marquees.ts`), placed between the descent and the guide: giant Portuguese words drifting right over a photo strip counter-flowing left, both boosted by scroll velocity. One shared `gsap.ticker` samples velocity per frame (`smoothed += (v - smoothed) * 0.12`, mapped 0–1200px/s → 0–6, **unclamped**) and drives every row; the boost is **magnitude-only**, so rows hurry but never reverse. Wrapping via `gsap.utils.wrap` over runtime clones, trailing gap held *inside* the sequence so the measured width is exactly the wrap distance and the seam never opens. Rows stop ticking off screen. Photos rest desaturated, resolve to colour over 1.6s on hover.
- **Badge strip is now a carousel** — same engine, third row, with an edge-fade mask. Trademark rules intact: **no filter is ever applied to a partner mark**, motion only translates the row.
- **Text layer** (`text-reveals.ts` + `motion-tokens.ts`): four `CustomEase` curves shared with CSS as `--ease-vp*` · masked per-character heading rises that **replay on re-entry** (SplitText `mask:'chars'`, `ignore:'.spray-stroke'` so the graffiti SVG is never split) · mono labels decode out of noise (ScrambleText) with `aria-label` pinned **before** the first glyph churns · `.link-sweep` directional underline · spray strokes paint themselves on (DrawSVG). Split runs after `document.fonts.ready`.
- **Spatial layer** (`HudCorners.astro` + `spatial.ts`): fixed corner furniture the page scrolls under, white in `mix-blend-mode: difference` so it inverts itself on ink and on paper; live dual clock that only ticks while visible; a ±5% parallax on the guide portrait inside a new clipping frame. Desktop only — phones already spend their corner budget on the altimeter.
- **Deliberate deviation from the brief**: tour-card photos were *not* given PROOF's greyscale-at-rest. Those photos are the product; desaturating them to reward a hover would cost bookings. They get a 1.04 push-in instead, and the greyscale device is spent where it is decorative — the community strip. Recorded as a rule in DESIGN.md.
- **`docs/DESIGN.md` (new)** — brand essence and the forbidden list, the palette with roles + measured contrast + the accent doctrine ("ouro works, rosso points, verde bridges"), type scale and the *mono = instrument* rule, the motion vocabulary and choreography, the motion-gate contract, the intro's poster/final-frame handoff contract, logo and spray-stroke usage, layout, components, a11y/i18n, and the photo privacy rule.
- **Photos**: 7 new marquee images curated off a contact sheet of the 36 unused originals → manifest → sharp pipeline. **Street art, mosaics and vistas only** — every group shot was rejected under the existing privacy checklist, so the band carries no identifiable guests. All under 400KB.
- **Verified**: IT + EN, 1440px and 390px · first visit plays the intro and suppresses the hero video (poster kept, seam-free); second visit in-session skips the intro and streams the hero video as before · scroll locked then restored · counter reaches 0, playhead 100% · masked reveals stagger and settle, `aria-label` preserved, spray strokes finish fully drawn (dasharray = full path length) · both community rows counter-flow, badge row idles while off screen · corner HUD blends and its clock ticks · no-JS/server HTML still ships readable headings, all 7 photos, all 4 badges, and the intro `hidden` · **production build: LCP 68ms, CLS 0, 0 console errors** — the loader-vs-LCP risk did not materialise (both videos were already `faststart`, moov at byte 36, so no re-encode was needed) · `npm run build` clean.
- ⚠ Unchanged: the 4 live OTA listing URLs are still missing, so badges remain non-links (`tours.ts` `otaLinks` empty). Pre-existing, untouched: the Bricolage preload console warning.

## 2026-07-21 (later) — Homepage rethink: tours-first hero + 3D tour deck

- **Why**: Leo's feedback on the live one-pager — a first-time visitor couldn't tell it was **a tour guide's site**, and the packages arrived far too late (4th section, after the hero + all five 150svh descent zones + the guide grid ≈ 10 screens before anything bookable). The old hero sold the *brand* (graffiti logo reveal + "La vista è solo l'inizio."); it never said what is for sale.
- **Direction chosen with Leo** (3 questions): keep the spray-paint logo video as the hero backdrop and fix the **text layer** · move the tours to **directly after the hero** · present them as a **depth fly-through** in 3D, flat grid kept as the fallback.
- **New page order**: hero → **tours** → descent → guide → tagline → CTA → trust badges → footer.
- **Hero** (`Hero.astro` + both dicts): explicit keyword-bearing H1 — *"Favela tour a Rio de Janeiro, **in italiano.**"* / *"Favela tours in Rio de Janeiro, with an Italian guide."* · sub now names Francesco, the 9 years, group size and price · kicker became the 4 product names · **two CTAs** ("Scopri i tour" → `#tour`, WhatsApp) · **mini OTA trust row** (same 4 logos/trademark rules as the bottom strip, on light chips, `fetchpriority=low` + intrinsic `width`/`height` so an above-the-fold reflow is impossible) · scroll cue reworded ("Scorri per esplorare") · decorative "304 m" removed from the hero. Poster/video/scrim untouched — **LCP element unchanged**.
- **The old poetic headline is not lost**: it now opens the descent as a short intro strip (`Descent.astro`), placed *outside* `#descent` on purpose — anything inside would skew the p→zone band math and the altimeter with it.
- **`ToursDeck.astro`** (replaces `Tours.astro`): one markup tree, two presentations — same trick as the zone figures. Default CSS = the readable 2-col grid (no-JS / reduced motion / Save-Data / 2G); `.motion-ok` turns those exact nodes into a 480svh (440 mobile) track with a `position: sticky` 100svh stage, `perspective` 1200/900px and `transform-style: preserve-3d`. `TourCard` reused unchanged.
- **`tours-deck.ts`**: the descent's own architecture — a paused timeline scrubbed by a proxy-`p` tween so every consumer reads the same eased progress, `gsap.matchMedia()` (desktop scrub 0.6 / mobile direct / reduced-motion registers nothing). One card per timeline unit: holds front for 65% of its unit, then accelerates past the camera while the next rises from z −1400, both landing exactly on the unit boundary. **`autoAlpha`, not opacity** — off-stage cards get `visibility: hidden`, so their WhatsApp buttons leave the tab order and the a11y tree. No blur/filters anywhere: depth is perspective scale + opacity only, which is what keeps it cheap on phones. Mobile gets the fly-through too (descent precedent), with shallower depth and no tilt.
- Both scrub sections are **CSS-sticky, never GSAP-pinned** → no pin-spacers, no start/end reconciliation; descent triggers are element-relative so the reorder can't disturb them. Also made `descent.ts`'s single `ScrollTrigger.refresh()` `readyState`-aware (idle boot can land after `load`, in which case the old listener would never have fired).
- **Verified** (dev server, IT + EN): DOM order · new H1/CTAs/badges · flat-grid fallback (the preview pane reports `prefers-reduced-motion: reduce`, so the static path got exercised for real — no `.motion-ok`, no GSAP) · 3D path driven through p = 0…1: exactly one card front at every sample (544px), exited cards at 888px = the z+460 scale, incoming at 251px = the z−1400 scale, counter/ticks flipping on each boundary, last card holding for a full beat · **focus test at mid-scroll: only the front card's button accepts focus, the other three refuse it** · `#tour` anchor lands exactly on the pin start · hero fits 375×667 with 67px clearance · no horizontal overflow · JSON-LD `@graph` + hreflang untouched, `#tour` deep links still valid · IT/EN dicts typecheck shape-identical (`tsc --noEmit`; note `astro check` needs an interactive install and can't run headless) · `npm run build` clean.
- ⚠ Unchanged from before: 4 live OTA listing URLs still missing (hero chips and bottom badges are both non-links) · WhatsApp number to confirm · "Un Giorno a Rio" max-pax conflict (15 vs 20). Optional follow-up: `TrustBadges.astro` logos have no intrinsic `width`/`height` either — same one-line CLS fix if a field measurement ever shows shift there.

## 2026-07-21 — One-pager BUILT & LIVE 🚀 (M0–M6)

- **The cinematic one-pager is live** at <https://leoitaly.github.io/vidapiena/> (IT) + `/en/` (EN) — GitHub Pages via Actions, auto-deploy on every push to `main`.
- **Decisions locked with Leo** (2 question rounds): scope = one-pager only · stack = **Astro (v7) + GSAP ScrollTrigger + Tailwind 4** · locales = **IT default + EN**, hreflang cluster · descent = **photo/gradient parallax now**, 5-clip canvas scrub post-renewal via a clean `BackdropRenderer` seam (`src/scripts/backdrop/`) · hero = existing logo-reveal video, poster-first · direction = premium base + graffiti accent (spray-stroke underline device), dawn→dusk palette · deploy = GH Pages.
- **Built**: hero (poster = LCP, video streams after, held final frame pixel-matches poster) · 5 sticky descent zones + fixed altimeter HUD 304m→0m (PT labels + locale gloss) · guide stat-grid · 4 tour cards (prices verified vs `note tours.md`) · tagline · "Meet me at sea level" CTA (WhatsApp prefilled per locale) · OTA trust-badge strip · footer. All content readable no-JS; reduced-motion/Save-Data/2G never load GSAP (~46KB gz idle-loaded otherwise).
- **Photos**: all 54 originals reviewed against a privacy checklist (agent pass; **zero high-risk picks used** — pure scenery + Francesco only; guest-consent note left for group shots). 9 curated → `scripts/photo-manifest.json` → sharp pipeline (EXIF/GPS stripped, mozjpeg). **Zone 5 (sea-level sunset with Dois Irmãos) didn't exist in the archive → generated with Nano Banana (2 cr, 5 left)**, source saved in `visual-references/exports/zone-5-asfalto-source.png`.
- **SEO/GEO**: per-locale meta/OG/Twitter/canonical/hreflang · JSON-LD `@graph` (TourOperator+LocalBusiness, WebSite, ItemList of 4 TouristTrip with BRL Offers) fed from `src/data/tours.ts` · `robots.txt` + `llms.txt` (semi-inert at subpath until custom domain) · sitemap with i18n alternates.
- **Perf (Lighthouse mobile, simulated slow-4G)**: **92 · CLS 0 · TBT 0ms · LCP 3.3s lab** (AVIF posters 96–108KB; real-device 4G expected < 2.5s — optional LQIP upgrade listed below).
- **Credits fact-check**: balance API says **7 → 5 credits** (100 trial granted 20/07, 103 spent on logo package) — the docs were right. The 5-clip shoot (~360–450 cr) needs the Plus renewal (~23 Jul).
- **⚠ Open data (TODOs in `src/data/`)**: 4 live OTA listing URLs (badges are non-links until then) · confirm the client's WhatsApp number for publication (kept in the local-only client profile — this repo is public) · "Un Giorno a Rio" max pax (site says 15, capacity row says 20) · guest consent if any group photo is ever used.
- **Next**: let Plus renew → 5-clip Seedance shoot → implement `FrameSequenceBackdrop` (M7, seam ready) · custom domain (one-commit switch documented in astro.config) · optional: LQIP poster placeholder, PSI field check after some traffic.

## 2026-07-20 (evening) — Logo animation COMPLETE ✅

- Leo activated the 3-day Plus trial (100 credits + 8 residual). Generated and verified the full logo-animation package: **16:9 hero reveal** (Seedance 2.0, 1080p, 6s) + **9:16 vertical** (1080×1920, 5s) + both wall-composite poster frames. All in `visual-references/exports/`, specs + job IDs + the working recipe in `LOGO-ANIMATION-BRIEF.md`.
- Verified frame-by-frame in the browser: bare wall → progressive spray-paint reveal → final frame pixel-matches the composite on both aspect ratios.
- Credits: 103 spent total, **7 left** — ⚠️ trial auto-renews to Plus €49/mo on ~23 Jul unless cancelled ("cancel auto-renewal" in a Higgsfield-connected chat). The 5-clip 3D-scroll shoot (~400–600 cr) needs the paid month anyway.
- Next: visual direction + hero prototype (Phase 1) — the intro video is ready to drop in.

## 2026-07-20 (later 2) — Platform trust-badge logos ✅ + hero video generated

- **Platform logos collected** into `visual-references/platform-logos/` (per Leo's request — "Vidapiena is on these platforms" badge section, desktop + mobile): Viator (official Partner Resources PNGs, 1000/480/300), Airbnb (official SVG + 800/400/200 PNGs), GetYourGuide (official SVG current + alt + 800/400/200 PNGs), Civitatis (official site SVG black + white PNG variant + 800/400/200 PNGs). Sources, usage and trademark caveats in the folder README. Documented in ASSETS-MAP + VISION (social-proof block).
- **Trial activated** (100 credits) → hero logo-reveal video generated: Seedance 2.0 std, 1080p, 16:9, 6s, `end_image` = wall composite (54 credits). Verification + 9:16 vertical: see next entry.

## 2026-07-20 (later) — Logo animation: composite ✅, video plan-gated ⛔

- Ran step 1 of the logo animation via Higgsfield MCP: logo imported (from the repo's raw GitHub URL) → **wall composite generated with Nano Banana Pro** (2 credits) — the exact "VIDA PIENA" wordmark spray-painted on a sunlit favela wall, high fidelity. Saved to `visual-references/exports/logo-wall-composite-16x9.png` (poster frame + `end_image` anchor for the reveal video).
- **Video generation blocked**: free Higgsfield plan can't run video jobs (`403 job_minimum_basic_plan_required`), independent of credits. Balance: 8 credits left of 10.
- Preflighted all costs (see LOGO-ANIMATION-BRIEF): hero 1080p 6s Seedance = 54 cr; full logo deliverable ≈ 125–180 cr; future 5-clip 3D-scroll shoot ≈ 400–600 cr → one Plus month (1,000 cr) covers both. Learned: 9:16 verticals should be **regenerated (54)**, not reframed (60).
- Reusable IDs saved in the brief (logo media_id, composite job_id). Next: Leo picks trial/Plus → run production generation.

## 2026-07-20 — Phase 0: environment & documentation ✅

- Created the repo boundary: **only `vidapiena-website/` is tracked** → [github.com/LeoItaly/vidapiena](https://github.com/LeoItaly/vidapiena) (parent project folder stays local — contains sensitive client data).
- Wrote the documentation set: `README.md`, `VISION.md` (product vision + SEO/GEO strategy + stack constraints + roadmap), `REFERENCES.md` (Hubert à Paris analysis, galleries, skills/MCP inventory), `ASSETS-MAP.md` (logos, `media/` photo folders, `Context Knowledge/` sources, public tour facts), `LOGO-ANIMATION-BRIEF.md` (Higgsfield spray-paint reveal — ready to run), `PROMPT-3D-SCROLL.md` (cinematic scroll site prompt, Vidapiena edition).
- Fetched and analyzed Francesco's content reference **hubertaparis.com** (Paris guide, 2CV tours) → borrow/do-better notes in `REFERENCES.md`.
- **Imported design skills** into `VidaPiena-Project/.claude/skills/` (outside repo): Anthropic `frontend-design` + GreenSock's 8 official GSAP skills (`gsap-scrolltrigger` et al.). Confirmed available in-environment: `ui-ux-pro-max`, `frontend-design-pro`, Higgsfield MCP, magic/21st.dev MCP, context7, browser tooling.
- Decisions recorded: stack **deliberately TBD** (bounded by prerendering/i18n/CWV constraints in VISION) · back office = phase 3 · booking via OTA links + WhatsApp for now.
- Next: **logo animation** (brief ready, needs go for credits) → visual direction → hero prototype.
