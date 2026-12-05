// Share menu (src/components/ShareSheet.astro). Every element with data-share="<url>" opens it.
// Optional: data-share-title (what's being shared), data-share-location (for analytics).
// With data-share-content="<selector>" the first option is "Copy full text": that element's text, with
// data-share-name (and data-share-heading, e.g. "Chapter 4") on top and a link back at the end. It's
// copied both formatted (paragraphs, italics: for Docs, Substack, Notion, email) and as plain text
// (for WhatsApp, Notes, captions); wherever it's pasted picks the one it understands.
//
// Events:
//   share_menu_opened – `url`, `location`, `has_text`
//   shared            – `url`, `location`, `method`: copy_text, copy, whatsapp, sms, telegram, facebook, x,
//                       email, native; `words` for copy_text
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

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The full text, formatted and plain, ready to paste anywhere */
function fullText(trigger: HTMLElement, source: HTMLElement, url: string, book: string) {
  const name = trigger.dataset.shareName || trigger.dataset.shareTitle || document.title;
  const heading = trigger.dataset.shareHeading;
  // Formatted: the text's own HTML, minus the site's classes, tracking attributes and controls
  const clone = source.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('button, script, style, svg, summary, [hidden], [aria-hidden="true"]').forEach((n) => n.remove());
  clone.querySelectorAll('*').forEach((n) => {
    const href = n.getAttribute('href');
    for (const attr of Array.from(n.attributes)) n.removeAttribute(attr.name);
    if (href) n.setAttribute('href', new URL(href, location.href).toString());
  });
  const html =
    `<h1>${esc(name)}</h1>` +
    (heading ? `<p><em>${esc(heading)}</em></p>` : '') +
    clone.innerHTML +
    `<p>— ${esc(book)}: <a href="${esc(url)}">${esc(url)}</a></p>`;
  // Plain: what's on screen, one blank line between paragraphs
  const body = plainText(source).replace(/\n{3,}/g, '\n\n').trim();
  const plain = [name, ...(heading ? [heading] : []), '', body, '', `— ${book}: ${url}`].join('\n');
  return { html, plain, words: body.split(/\s+/).filter(Boolean).length };
}

// innerText skips what isn't on screen, like the closed "…" of a shortened chapter (details.fold),
// so the text is read paragraph by paragraph, and a hidden paragraph by its textContent.
function plainText(source: HTMLElement): string {
  if (!source.querySelector('details:not([open])')) return source.innerText;
  return Array.from(source.children)
    .flatMap((el) => (el.tagName === 'DETAILS' ? Array.from(el.children).filter((c) => c.tagName !== 'SUMMARY') : [el]))
    .map((el) => (el as HTMLElement).innerText.trim() || (el.textContent ?? '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n\n');
}

async function copyRich(html: string, plain: string, near: Element): Promise<boolean> {
  try {
    if ('ClipboardItem' in window && navigator.clipboard?.write) {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plain], { type: 'text/plain' }),
        }),
      ]);
      return true;
    }
  } catch {
    /* refused: try the older way */
  }
  // Older browsers and in-app browsers: select a hidden formatted copy and use the copy command
  try {
    const box = document.createElement('div');
    box.contentEditable = 'true';
    box.innerHTML = html;
    Object.assign(box.style, { position: 'fixed', left: '-9999px', top: '0', opacity: '0' });
    near.after(box); // inside the dialog, because the page behind an open dialog can't be selected
    const range = document.createRange();
    range.selectNodeContents(box);
    const sel = getSelection()!;
    sel.removeAllRanges();
    sel.addRange(range);
    const ok = document.execCommand('copy');
    sel.removeAllRanges();
    box.remove();
    if (ok) return true;
  } catch {
    /* fall through to plain text */
  }
  return copyText(plain, near);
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
  const textBtn = sheet.querySelector<HTMLButtonElement>('[data-share-channel="copy_text"]')!;
  const textLabel = sheet.querySelector<HTMLElement>('[data-share-copy-text-label]')!;
  const nativeItem = sheet.querySelector<HTMLElement>('[data-native-only]')!;
  // Instagram's browser has no working share sheet
  nativeItem.hidden = !navigator.share || !!inAppBrowser();

  let current = { url: '', title: '', location: 'page' };
  let trigger: HTMLElement | null = null;
  let source: HTMLElement | null = null;
  let closeTimer = 0;

  const open = (el: HTMLElement) => {
    const url = new URL(el.dataset.share || location.href, location.href).toString();
    current = { url, title: el.dataset.shareTitle || document.title, location: el.dataset.shareLocation ?? 'page' };
    trigger = el;
    const found = el.dataset.shareContent ? document.querySelector<HTMLElement>(el.dataset.shareContent) : null;
    source = found?.innerText.trim() ? found : null;
    what.textContent = current.title;
    urlField.value = url;
    copyLabel.textContent = sheet.dataset.copy!;
    copyBtn.classList.remove('is-done');
    textLabel.textContent = sheet.dataset.copyText!;
    textBtn.classList.remove('is-done');
    textBtn.hidden = !source;
    sheet.querySelectorAll<HTMLAnchorElement>('a[data-share-channel]').forEach((a) => {
      a.href = channelHref(a.dataset.shareChannel!, url, current.title);
    });
    clearTimeout(closeTimer);
    sheet.showModal();
    (source ? textBtn : copyBtn).focus();
    track('share_menu_opened', { url, location: current.location, has_text: !!source });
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

  textBtn.addEventListener('click', async () => {
    if (!source || !trigger) return;
    const { html, plain, words } = fullText(trigger, source, current.url, sheet.dataset.book!);
    if (await copyRich(html, plain, textBtn)) {
      textLabel.textContent = sheet.dataset.textCopied!;
      textBtn.classList.add('is-done');
      clearTimeout(closeTimer);
      closeTimer = window.setTimeout(() => sheet.close(), 1400);
      track('shared', { url: current.url, method: 'copy_text', location: current.location, words });
    } else {
      textLabel.textContent = sheet.dataset.copyFailed!;
    }
  });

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
