// Email signup forms (src/components/EmailCapture.astro → netlify/functions/subscribe.ts).
//
// Events:
//   section_viewed            – section = email_capture_<location> (the form scrolled into view)
//   email_capture_submitted   – `location`
//   email_capture_succeeded   – `location`, `new` (false if they were already on the list)
//   email_capture_failed      – `location`, `reason` (email/server/network)
//   email_subscribed          – sent by the server, so it counts even if the page closes; `source`, `ref`, `new`, `provider_synced`
// Every event also carries `is_subscriber`. The email address itself is never sent to analytics.
import { distinctId, setSuperProps, track } from './analytics';

export const SUBSCRIBED_KEY = 'subscribed'; // also read by the inline script in Base.astro

export function initEmailCapture() {
  const forms = document.querySelectorAll<HTMLFormElement>('[data-email-form]');
  if (!forms.length) return;
  const shownAt = Date.now();
  const lang = document.documentElement.lang;
  const messages = JSON.parse(document.getElementById('email-messages')?.textContent || '{}') as Record<string, string>;

  forms.forEach((form) => {
    const box = form.closest<HTMLElement>('[data-email-capture]')!;
    const location = box.dataset.emailCapture!;
    const error = box.querySelector<HTMLElement>('[data-email-error]')!;
    const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const input = form.querySelector<HTMLInputElement>('input[name="email"]')!;

    const fail = (reason: string) => {
      error.textContent = messages[reason] || messages.server || '';
      error.hidden = false;
      button.disabled = false;
      track('email_capture_failed', { location, reason });
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      error.hidden = true;
      if (!input.checkValidity()) return fail('email');
      button.disabled = true;
      // Same "where they came from" tag the checkout uses (src/scripts/support.ts)
      let source = 'direct';
      try {
        source = localStorage.getItem('support-source') || 'direct';
      } catch {
        /* private mode */
      }
      form.querySelector<HTMLInputElement>('input[name="ref"]')!.value = `${lang}_${source}`.replace(/[^\w-]/g, '-').slice(0, 200);
      form.querySelector<HTMLInputElement>('input[name="elapsed"]')!.value = String(Date.now() - shownAt);
      const data = new FormData(form);
      const visitor = distinctId();
      if (visitor) data.set('ph_id', visitor);
      track('email_capture_submitted', { location });

      let res: Response;
      try {
        res = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      } catch {
        return fail('network');
      }
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; new?: boolean; error?: string };
      if (!res.ok || !body.ok) return fail(body.error === 'email' ? 'email' : 'server');

      try {
        localStorage.setItem(SUBSCRIBED_KEY, new Date().toISOString());
      } catch {
        /* private mode */
      }
      setSuperProps({ is_subscriber: true });
      track('email_capture_succeeded', { location, new: body.new ?? null });
      box.querySelector<HTMLElement>('[data-email-form-wrap]')!.hidden = true;
      const thanks = box.querySelector<HTMLElement>('[data-email-thanks]')!;
      thanks.hidden = false;
      thanks.querySelector<HTMLElement>('a, h2')?.focus?.();
      // Other signup boxes on the page aren't needed any more
      document.querySelectorAll<HTMLElement>('[data-email-capture]').forEach((other) => {
        if (other !== box) other.hidden = true;
      });
    });
  });
}
