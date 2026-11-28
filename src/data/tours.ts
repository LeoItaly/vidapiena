/**
 * The tour catalog (5 since 03/11/2026) — operational facts only (no copy; copy lives in src/i18n/).
 * Source of truth: `Context Knowledge/note tours.md` (verified 21 Jul 2026); the Fulni-ô facts come
 * from `Context Knowledge/Imersao Fulni-o/Imersao Fulni-o - Testi Pubblicati e Decisioni.md` (03/11/2026).
 * Prices: BRL is the real on-the-ground settlement currency; the site DISPLAYS
 * the EUR twin for every visitor (client decision 01/09/2026 — reverses the
 * 19/08 R$-only display, and drops the three favela tours from R$360 to R$300).
 */

export type TourId = 'rocinha' | 'vidigal' | 'tavares' | 'giorno' | 'fulnio';

export interface Tour {
  id: TourId;
  /** URL slug — locale-invariant (only the /en prefix differs between locales). */
  slug: string;
  /** ISO-8601 duration for JSON-LD (PT3H = 3 hours) */
  isoDuration: string;
  /** Human duration is locale-formatted in the dictionaries (dict.tours.hours) */
  durationHours: number;
  /**
   * Multi-day trip: when set, every duration label renders "N giorni / N days"
   * (dict.tours.days via durationLabel() in src/i18n) instead of hours.
   * `durationHours` then just records the total and is never shown.
   */
  durationDays?: number;
  minPax: number;
  maxGroup: number;
  /** Adult retail price per person, BRL — aligned to the OTA displayed price (rate parity, 19/08/2026). */
  priceBRL: number;
  /**
   * Adult retail price per person, EUR — a FIXED authored display value (not a
   * live conversion). Since 01/09/2026 this is what the site shows EVERY visitor
   * (prices, prose, JSON-LD Offer, llms.txt). BRL stays the real on-the-ground
   * settlement currency (Francesco charges R$); see src/components/Price.astro.
   * ⚠ Fixed twin → keep it AT/ABOVE the platforms' live €-conversion of the BRL
   * price so the site never undercuts the OTAs (rate parity).
   */
  priceEUR: number;
  priceIsFrom: boolean;
  /** Confirmed only for Rocinha (≤12 years) */
  childPriceBRL?: number;
  /** EUR twin of childPriceBRL (fixed display value). */
  childPriceEUR?: number;
  /** Per-person price by group size — `giorno` only. BRL + fixed EUR display twin. */
  priceTiers?: { minPax: number; maxPax: number; priceBRL: number; priceEUR: number }[];
  /**
   * Bókun experience id — the product this tour maps to in the channel manager.
   * Drives the booking-calendar widget (`experience-calendar/<bokunId>`), and is
   * the same key the close-out scripts use in `Context Knowledge/Bokun Caricamento/`.
   * Verified against the live Bókun account 05/09/2026.
   */
  bokunId: number;
  meetingPoint: string;
  /**
   * City of the meeting point for the JSON-LD itinerary address and llms-full.txt.
   * Defaults to Rio de Janeiro — set only for a trip that starts elsewhere.
   */
  meetingCity?: string;
  /**
   * `false` keeps the shared favela/Rio FAQ block (dict.tourPage.faqCommon) off this
   * tour's page — the tour then shows only its own `faq`. Default: shared block on.
   */
  sharedFaq?: boolean;
  /** Photo key into src/assets/photos/ (filled by the M1 manifest) */
  image: string;
  /**
   * Gallery keys (src/assets/photos), same provenance rules as every photo on
   * the site. [0] doubles as the detail page's hero image; the rest are the
   * tour deck, in deck order. Every original from the tour's media/ folder
   * appears exactly once (hero or deck).
   */
  galleryKeys: string[];
  /**
   * Live public listing URLs (collected + verified 21 Jul 2026 — full matrix
   * and caveats in `Context Knowledge/OTA-LINKS.md`, local-only). Only live
   * platforms carry a key: a missing platform renders no badge, never a
   * placeholder. Booking sections, card icons and JSON-LD sameAs all read
   * this one map.
   */
  otaLinks: {
    viator?: string;
    getyourguide?: string;
    civitatis?: string;
    airbnb?: string;
  };
}

export const TOURS: Tour[] = [
  {
    id: 'rocinha',
    slug: 'favela-tour-rocinha',
    isoDuration: 'PT3H',
    durationHours: 3,
    minPax: 2,
    maxGroup: 19,
    priceBRL: 330,
    priceEUR: 58,
    priceIsFrom: false,
    bokunId: 1251056,
    meetingPoint: 'São Conrado',
    image: 'tour-rocinha',
    galleryKeys: [
      'tour-rocinha',
      'zone-3-becos',
      'rocinha-01',
      'rocinha-02',
      'rocinha-03',
      'rocinha-04',
      'rocinha-05',
      'rocinha-06',
      'rocinha-07',
      'rocinha-08',
      'rocinha-10',
      'rocinha-12',
    ],
    otaLinks: {
      viator:
        'https://www.viator.com/tours/Rio-de-Janeiro/Favela-Tour-Rocinha-a-Rio-de-jainero/d712-5667099P3',
      getyourguide:
        'https://www.getyourguide.com/rio-de-janeiro-l9/rio-de-janeiro-rocinha-favela-guided-tour-with-mototaxi-t1356093/',
    },
  },
  {
    id: 'vidigal',
    slug: 'favela-tour-vidigal',
    isoDuration: 'PT2H30M',
    durationHours: 2.5,
    minPax: 2,
    maxGroup: 19,
    priceBRL: 330,
    priceEUR: 58,
    priceIsFrom: false,
    bokunId: 1244607,
    meetingPoint: 'Vidigal',
    image: 'tour-vidigal',
    galleryKeys: [
      'tour-vidigal',
      'zone-1-mirante',
      'marquee-2',
      'zone-2-lajes',
      'vidigal-01',
      'marquee-1',
      'vidigal-03',
      'vidigal-04',
      'marquee-4',
      'vidigal-10',
      'vidigal-11',
      'marquee-6',
      'vidigal-14',
      'vidigal-15',
      'marquee-7',
      'zone-4-ladeira',
    ],
    otaLinks: {
      viator:
        'https://www.viator.com/tours/Rio-de-Janeiro/Favela-Tour-Vidigal-a-Rio-de-Janeiro/d712-5667099P1',
      getyourguide:
        'https://www.getyourguide.com/rio-de-janeiro-l9/rio-de-janeiro-vidigal-favela-tour-with-local-guide-t1358085/',
      /* ⚠ live but calendar closed ("Sold out") as of 21/07 — see OTA-LINKS.md */
      airbnb: 'https://www.airbnb.com/experiences/7147633',
    },
  },
  {
    id: 'tavares',
    slug: 'favela-tour-tavares-bastos',
    isoDuration: 'PT2H30M',
    durationHours: 2.5,
    minPax: 2,
    maxGroup: 20,
    priceBRL: 330,
    priceEUR: 58,
    priceIsFrom: false,
    bokunId: 1243795,
    meetingPoint: 'Catete',
    image: 'tour-tavares',
    galleryKeys: [
      'tour-tavares',
      'marquee-3',
      'tavares-01',
      'tavares-02',
      'tavares-03',
      'tavares-04',
      'tavares-05',
    ],
    otaLinks: {
      viator:
        'https://www.viator.com/tours/Rio-de-Janeiro/Favela-Tour-Tavares-Bastos/d712-5667099P4',
      getyourguide:
        'https://www.getyourguide.com/rio-de-janeiro-l9/rio-de-janeiro-favela-tavares-bastos-tour-with-guide-t1358940/',
      civitatis: 'https://www.civitatis.com/it/rio-de-janeiro/tour-favela-tavares-bastos/',
    },
  },
  {
    /* ⚠ maxGroup 15 vs 20 and min 2 vs 4 are unresolved in note tours.md —
       shipping the tier table's own bounds (2–15) until Francesco confirms. */
    id: 'giorno',
    slug: 'un-giorno-a-rio',
    isoDuration: 'PT8H',
    durationHours: 8,
    minPax: 2,
    maxGroup: 15,
    priceBRL: 1310,
    priceEUR: 229,
    priceIsFrom: false,
    /* Per-person price falls as the group grows — the table Francesco actually
       runs on the OTAs (`note tours.md` §"Prezzi a scaglioni", 22/06/2026) and
       the one live in Bókun `1248148` (verified 05/09/2026). Restored to the
       site 05/09/2026 on Leo's instruction, reversing the 22/08 flat R$1200:
       the platforms were never flat, so publishing a single price was the
       parity break, not the fix. EUR twins are rounded UP from the same
       BRL/€ rate as every other price here, so no tier undercuts the
       platforms' live conversion.
       01/10/2026: every BRL price raised ~8.7% (÷0.92, rounded up to R$10) to
       absorb the ~8% PayPal + Bókun fee on direct online bookings; EUR twins
       re-derived at Viator's live ~5.743 BRL/€ and rounded up. */
    priceTiers: [
      { minPax: 2, maxPax: 3, priceBRL: 1310, priceEUR: 229 },
      { minPax: 4, maxPax: 6, priceBRL: 980, priceEUR: 171 },
      { minPax: 7, maxPax: 15, priceBRL: 850, priceEUR: 149 },
    ],
    bokunId: 1248148,
    meetingPoint: 'Hotel pick-up',
    image: 'tour-giorno',
    galleryKeys: [
      'tour-giorno',
      'marquee-5',
      'giorno-01',
      'giorno-02',
      'giorno-03',
      'giorno-04',
      'giorno-05',
      'giorno-06',
      'giorno-09',
    ],
    otaLinks: {
      viator:
        'https://www.viator.com/tours/Rio-de-Janeiro/Il-Meglio-di-Rio-Cristo-Pan-di-Zucchero-e-Selaron-All-Inclusive/d712-5667099P5',
      getyourguide:
        'https://www.getyourguide.com/rio-de-janeiro-l9/rio-de-janeiro-full-day-highlights-tour-with-italian-guide-t1375161/',
      /* ⚠ live but calendar closed ("Sold out") as of 21/07 — see OTA-LINKS.md */
      airbnb: 'https://www.airbnb.com/experiences/7160484',
      /* ⚠ Civitatis sells this as private, per-group, Italian-only */
      civitatis: 'https://www.civitatis.com/it/rio-de-janeiro/tour-privato-rio-janeiro/',
    },
  },
  {
    /* Imersão Fulni-ô — 5 days / 4 nights with the Fulni-ô people in Águas Belas
       (Pernambuco), departing from Recife. Not a Rio tour: Saturday departures on
       request (date agreed with Francesco, 30+ days ahead), adults only, max 10.
       Facts: `Context Knowledge/Imersao Fulni-o/Imersao Fulni-o - Testi Pubblicati
       e Decisioni.md` §0 (03/11/2026) — several marked [IPOTESI] there, pending
       Francesco's confirmation. R$5.490 → €960 (÷5.743, rounded up). */
    id: 'fulnio',
    slug: 'imersao-fulni-o',
    isoDuration: 'P5D',
    durationHours: 120, // 5 × 24 h — label comes from durationDays
    durationDays: 5,
    minPax: 2,
    maxGroup: 10,
    priceBRL: 5490,
    priceEUR: 960,
    priceIsFrom: false,
    bokunId: 1344189, // Bókun experience created 03/11/2026 (on request, Saturdays, min 2 / max 10)
    meetingPoint: 'Aeroporto di Recife (REC)',
    meetingCity: 'Recife',
    sharedFaq: false,
    image: 'tour-fulnio',
    galleryKeys: ['fulnio-01', 'fulnio-04', 'fulnio-97', 'fulnio-99'],
    /* OTA listings are being created (03/11/2026) and are not live yet → no badges. */
    otaLinks: {},
  },
];
