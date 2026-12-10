/**
 * "Guadagna con Vidapiena" — the partner application form, server side.
 *
 * Pure functions (no platform, no network) so the rules can be read in one
 * place: what a valid application is, what counts as a bot, and the exact text
 * Francesco receives on Telegram. The endpoint is src/pages/api/candidatura.ts.
 *
 * The fields are the ones promised in the partner proposal (Pacchetto 3): name,
 * email, phone, what they do and where they meet tourists, area of Rio, how they
 * want to be paid, privacy consent. Nothing else is collected.
 */

export const PAYOUTS = ['pix', 'paypal', 'wise'] as const;
export type Payout = (typeof PAYOUTS)[number];

export interface Application {
  nome: string;
  email: string;
  telefono: string;
  attivita: string;
  zona: string;
  pagamento: Payout;
  /** Page language the form was sent from — tells Francesco which language to answer in. */
  lingua: 'it' | 'en';
}

export type Field = 'nome' | 'email' | 'telefono' | 'attivita' | 'zona' | 'pagamento' | 'privacy';

export type Verdict =
  | { kind: 'ok'; application: Application }
  /** Honeypot filled or sent faster than a person can type: answer "ok", send nothing. */
  | { kind: 'bot' }
  | { kind: 'invalid'; fields: Field[] };

/** Below this many milliseconds between page load and submit, it was not a person. */
export const MIN_FILL_MS = 3000;

/** Upper bound on the raw body, checked before JSON.parse. */
export const MAX_BODY_BYTES = 8 * 1024;

const LIMITS: Record<Exclude<Field, 'pagamento' | 'privacy'>, [number, number]> = {
  nome: [2, 80],
  email: [6, 120],
  telefono: [6, 30],
  attivita: [10, 800],
  zona: [2, 80],
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9 ().-]{6,30}$/;

/** Trimmed, control characters removed, runs of spaces collapsed (newlines kept in attivita). */
function clean(value: unknown, multiline = false): string {
  if (typeof value !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  const noControls = value.replace(multiline ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, ' ');
  return multiline
    ? noControls.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
    : noControls.replace(/\s+/g, ' ').trim();
}

function within(value: string, [min, max]: [number, number]): boolean {
  return value.length >= min && value.length <= max;
}

/** Decide what a submitted JSON body is. Never throws. */
export function judgeApplication(body: unknown): Verdict {
  const input = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;

  // Bots first, and quietly. `sito` is the honeypot: hidden from people, a field
  // name bots love to fill. `ms` is how long the page was open before submit,
  // measured in the visitor's browser (no clock skew to worry about).
  if (clean(input.sito) !== '') return { kind: 'bot' };
  const ms = typeof input.ms === 'number' ? input.ms : Number.NaN;
  if (!Number.isFinite(ms) || ms < MIN_FILL_MS) return { kind: 'bot' };

  const nome = clean(input.nome);
  const email = clean(input.email).toLowerCase();
  const telefono = clean(input.telefono);
  const attivita = clean(input.attivita, true);
  const zona = clean(input.zona);
  const pagamento = clean(input.pagamento) as Payout;
  const lingua = input.lingua === 'en' ? 'en' : 'it';

  const bad: Field[] = [];
  if (!within(nome, LIMITS.nome)) bad.push('nome');
  if (!within(email, LIMITS.email) || !EMAIL_RE.test(email)) bad.push('email');
  if (!within(telefono, LIMITS.telefono) || !PHONE_RE.test(telefono)) bad.push('telefono');
  if (!within(attivita, LIMITS.attivita)) bad.push('attivita');
  if (!within(zona, LIMITS.zona)) bad.push('zona');
  if (!PAYOUTS.includes(pagamento)) bad.push('pagamento');
  if (input.privacy !== true) bad.push('privacy');
  if (bad.length) return { kind: 'invalid', fields: bad };

  return { kind: 'ok', application: { nome, email, telefono, attivita, zona, pagamento, lingua } };
}

const PAYOUT_LABEL: Record<Payout, string> = { pix: 'Pix', paypal: 'PayPal', wise: 'Wise' };

/**
 * The Telegram message, in Italian (Francesco's working language with Leo).
 * Plain text, no parse_mode: applicant input goes in verbatim and must never be
 * read as Markdown or HTML.
 */
export function telegramText(a: Application): string {
  return [
    '🤝 Nuova candidatura partner (dal sito)',
    '',
    `Nome: ${a.nome}`,
    `Email: ${a.email}`,
    `Telefono: ${a.telefono}`,
    `Zona di Rio: ${a.zona}`,
    `Vuole essere pagato con: ${PAYOUT_LABEL[a.pagamento]}`,
    `Pagina in: ${a.lingua === 'en' ? 'inglese' : 'italiano'}`,
    '',
    'Cosa fa e dove incontra i turisti:',
    a.attivita,
    '',
    'Decidi tu se farlo entrare. Se sì, manda nome ed email a Leo: crea lui il partner su Bókun con link e QR.',
  ].join('\n');
}
