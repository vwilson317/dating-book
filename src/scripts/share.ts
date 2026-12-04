// Share menu (src/components/ShareSheet.astro). Every element with data-share="<url>" opens it.
// Optional: data-share-title (what's being shared), data-share-location (for analytics).
//
// Events:
//   share_menu_opened – `url`, `location`
//   shared            – `url`, `location`, `method`: copy, whatsapp, sms, telegram, facebook, x, email, native
// Links sent through an app carry ?utm_source=<app>&utm_medium=share, so visits from shares show up in
// PostHog. A copied link stays clean.
import { track, inAppBrowser } from './analytics';

async function copyText(text: string, near: Element): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard access is unreliable in in-app browsers, so fall back to the older copy command
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    near.after(field); // inside the dialog, because the page behind an open dialog can't be selected
    field.select();
    const ok = document.execCommand('copy');
    field.remove();
    return ok;
  }
}

const tagged = (url: string, app: string) => {
  const u = new URL(url, location.href);
  u.searchParams.set('utm_source', app);
  u.searchParams.set('utm_medium', 'share');
  return u.toString();
};

function channelHref(id: string, url: string, title: string): string {
  const link = tagged(url, id);
  const e = encodeURIComponent;
  switch (id) {
    case 'whatsapp':
      return `https://wa.me/?text=${e(`${title}\n${link}`)}`;
    case 'sms':
      return `sms:?&body=${e(`${title} ${link}`)}`;
    case 'telegram':
      return `https://t.me/share/url?url=${e(link)}&text=${e(title)}`;
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${e(link)}`;
    case 'x':
      return `https://x.com/intent/post?text=${e(title)}&url=${e(link)}`;
    case 'email':
      return `mailto:?subject=${e(title)}&body=${e(`${title}\n\n${link}`)}`;
    default:
      return '#';
  }
}

export function initShare() {
  const sheet = document.getElementById('share-sheet') as HTMLDialogElement | null;
  if (!sheet) return;
  if (matchMedia('(pointer: coarse)').matches) document.documentElement.dataset.phone = '';
  const urlField = sheet.querySelector<HTMLInputElement>('[data-share-url]')!;
  const what = sheet.querySelector<HTMLElement>('[data-share-what]')!;
  const copyBtn = sheet.querySelector<HTMLButtonElement>('[data-share-channel="copy"]')!;
  const copyLabel = sheet.querySelector<HTMLElement>('[data-share-copy-label]')!;
  const nativeItem = sheet.querySelector<HTMLElement>('[data-native-only]')!;
  // Instagram's browser has no working share sheet
  nativeItem.hidden = !navigator.share || !!inAppBrowser();

  let current = { url: '', title: '', location: 'page' };
  let closeTimer = 0;

  const open = (el: HTMLElement) => {
    const url = new URL(el.dataset.share || location.href, location.href).toString();
    current = { url, title: el.dataset.shareTitle || document.title, location: el.dataset.shareLocation ?? 'page' };
    what.textContent = current.title;
    urlField.value = url;
    copyLabel.textContent = sheet.dataset.copy!;
    copyBtn.classList.remove('is-done');
    sheet.querySelectorAll<HTMLAnchorElement>('a[data-share-channel]').forEach((a) => {
      a.href = channelHref(a.dataset.shareChannel!, url, current.title);
    });
    clearTimeout(closeTimer);
    sheet.showModal();
    copyBtn.focus();
    track('share_menu_opened', { url, location: current.location });
  };

  document.addEventListener('click', (e) => {
    const trigger = (e.target as Element).closest<HTMLElement>('[data-share]');
    if (!trigger) return;
    e.preventDefault();
    open(trigger);
  });

  copyBtn.addEventListener('click', async () => {
    const ok = await copyText(current.url, copyBtn);
    if (ok) {
      copyLabel.textContent = sheet.dataset.copied!;
      copyBtn.classList.add('is-done');
      closeTimer = window.setTimeout(() => sheet.close(), 1400);
      track('shared', { url: current.url, method: 'copy', location: current.location });
    } else {
      // Couldn't copy: select the link so they can copy it by hand
      copyLabel.textContent = sheet.dataset.copyFailed!;
      urlField.focus();
      urlField.select();
    }
  });
  urlField.addEventListener('focus', () => urlField.select());

  sheet.querySelectorAll<HTMLAnchorElement>('a[data-share-channel]').forEach((a) =>
    a.addEventListener('click', () => {
      track('shared', { url: current.url, method: a.dataset.shareChannel, location: current.location });
      // mailto: and sms: open another app in place of the page; give them a moment, then tidy up
      closeTimer = window.setTimeout(() => sheet.close(), 600);
    }),
  );

  sheet.querySelector('[data-share-channel="native"]')?.addEventListener('click', async () => {
    try {
      await navigator.share({ title: current.title, url: tagged(current.url, 'native') });
      track('shared', { url: current.url, method: 'native', location: current.location });
      sheet.close();
    } catch {
      /* cancelled */
    }
  });

  sheet.querySelector('[data-share-close]')!.addEventListener('click', () => sheet.close());
  // tapping the dark area around it closes it
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) sheet.close();
  });
}
