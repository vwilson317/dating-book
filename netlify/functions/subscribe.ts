// POST /api/subscribe: the "Chapter 1 + new chapters by email" forms (src/components/EmailCapture.astro).
//
// Every signup is kept in the Netlify Blobs store "subscribers" (one entry per email address), so none
// are lost even before an email service is set up. With MAILERLITE_API_KEY and MAILERLITE_GROUP_ID
// set, each signup is also added to that MailerLite group, which is where the welcome email (with the
// Chapter 1 PDF) and later follow-ups are sent from. See README → Email list.
import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';
import { captureEvent } from '../lib/analytics';

export const config = { path: '/api/subscribe' };

const LANGS = ['en', 'pt', 'es'] as const;
type Lang = (typeof LANGS)[number];
const isLang = (v: unknown): v is Lang => typeof v === 'string' && (LANGS as readonly string[]).includes(v);
// Deliberately loose: the email service does the real check. This just keeps junk out.
const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;
const clean = (v: FormDataEntryValue | null, max = 100) =>
  typeof v === 'string' ? v.replace(/[^\w.:/#?=&-]/g, '').slice(0, max) : '';

interface Subscriber {
  email: string;
  lang: Lang;
  source: string; // which form: chapter_end, home, journal, subscribe_page, footer…
  page: string;
  ref: string; // where they first came from, e.g. "instagram_reel-carnival" (same tag as checkout)
  subscribedAt: string;
}

/** Adds them to MailerLite. Returns whether it worked; a failure never loses the signup (it's in Blobs). */
async function syncMailerLite(sub: Subscriber): Promise<boolean | null> {
  const key = process.env.MAILERLITE_API_KEY;
  // One group, or one per language (MAILERLITE_GROUP_ID_PT, MAILERLITE_GROUP_ID_ES) for welcome emails in each language
  const group = process.env[`MAILERLITE_GROUP_ID_${sub.lang.toUpperCase()}`] || process.env.MAILERLITE_GROUP_ID;
  if (!key || !group) return null;
  try {
    const res = await fetch('https://connect.mailerlite.com/api/subscribers', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify({
        email: sub.email,
        groups: [group],
        opted_in_at: sub.subscribedAt.replace('T', ' ').slice(0, 19), // a record of when they agreed
      }),
    });
    if (!res.ok) console.warn(`mailerlite rejected a signup: ${res.status} ${(await res.text()).slice(0, 200)}`);
    return res.ok;
  } catch (err) {
    console.warn('mailerlite failed:', err instanceof Error ? err.message : err);
    return false;
  }
}

export default async (req: Request) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const wantsJson = (req.headers.get('accept') ?? '').includes('application/json');
  const reply = (status: number, body: Record<string, unknown>, back?: string) =>
    wantsJson || !back
      ? Response.json(body, { status })
      : new Response(null, { status: 303, headers: { Location: back } }); // works without JavaScript too

  const form = await req.formData().catch(() => null);
  if (!form) return reply(400, { ok: false, error: 'invalid' });
  const page = clean(form.get('page'), 200) || '/';
  const back = (hash: string) => `${page.startsWith('/') ? page : '/'}${hash}`;

  // Bots fill in the hidden "website" field and submit instantly. Tell them it worked and move on.
  const elapsed = Number(form.get('elapsed') || 0);
  if (form.get('website') || (elapsed > 0 && elapsed < 1500)) return reply(200, { ok: true }, back('#subscribed'));

  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const lang = form.get('lang');
  if (email.length > 254 || !EMAIL.test(email)) return reply(400, { ok: false, error: 'email' }, back('#subscribe-error'));
  if (!isLang(lang)) return reply(400, { ok: false, error: 'invalid' }, back('#subscribe-error'));

  const sub: Subscriber = {
    email,
    lang,
    source: clean(form.get('source'), 40) || 'unknown',
    page,
    ref: clean(form.get('ref'), 200),
    subscribedAt: new Date().toISOString(),
  };

  const store = getStore({ name: 'subscribers', consistency: 'strong' });
  const id = createHash('sha256').update(email).digest('hex');
  let isNew = false;
  try {
    ({ modified: isNew } = await store.setJSON(id, sub, { onlyIfNew: true }));
  } catch (err) {
    console.error('subscribe: could not save', err instanceof Error ? err.message : err);
    return reply(500, { ok: false, error: 'server' }, back('#subscribe-error'));
  }

  // Signing up twice is fine: they get the same thank-you, and the email service isn't asked again
  const synced = isNew ? await syncMailerLite(sub) : null;
  await captureEvent('email_subscribed', clean(form.get('ph_id'), 200) || `subscriber_${id.slice(0, 16)}`, {
    lang,
    source: sub.source,
    ref: sub.ref,
    new: isNew,
    provider_synced: synced, // null when no email service is set up
  });
  return reply(200, { ok: true, new: isNew }, back('#subscribed'));
};
