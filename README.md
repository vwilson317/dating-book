# Read My Book: Misadventures of a Gringo Dating Abroad

The home for the book: chapters you can read in the browser, PDF downloads for every version, and an installable app (PWA). It's built with [Astro](https://astro.build) as a static site, uses PostHog for analytics, and deploys on Netlify. There's no database. All content lives in Markdown files.

## Quick start

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # outputs to dist/
npm run preview    # serve the production build (service worker on)
```

## Releasing a new version of the book (the easy way)

The book exists in English, Portuguese and Spanish. Each language has its own manuscript PDF, and that PDF is the source of truth for that language's chapters.

**1. Put the PDFs in the inbox folders** (PDFs here are not committed to git):

```
manuscript/
  en/  ← English manuscript PDF
  pt/  ← Portuguese manuscript PDF
  es/  ← Spanish manuscript PDF
```

You only need to drop in the language(s) you changed. If a folder has several PDFs, the newest one is used.

**2. Preview what changed**, without writing anything:

```bash
npm run release -- --dry-run
```

**3. Release:**

```bash
npm run release
```

Add `--notes "Rewrote the ending of chapter 4"` to show readers a note next to the new versions.

**4. Commit and push.** That deploys the site. The release writes the chapter text to `src/content/chapters/<lang>/` and the PDFs to `public/pdfs/<lang>/`. Those are the files that get committed.

You can also pass PDFs straight from anywhere: `npm run release -- ~/Downloads/book.pdf ~/Downloads/livro.pdf`. Each file's language is detected from its headings ("Chapter" vs "Capítulo", and the number words) and wording. Portuguese and Spanish both say "Capítulo", so the folder is the surest way to say which one a PDF is. To skip detection for a single file, add `--lang pt` or `--lang es`.

What a release does, per language:

| In the PDF… | On the site |
|---|---|
| A chapter that isn't on the site yet | New chapter page + its own PDF (`v1`) |
| A chapter whose text or title changed | Text replaced, next version added (`v2`, `v3`…) with its own PDF. Older PDFs stay downloadable |
| A chapter that's `coming-soon` | Published |
| A chapter that didn't change | Left alone |
| The whole file | New **Early Reader Edition** / **Edição Antecipada** on that language's Downloads page, featured on its home page |

Languages are versioned separately. Chapter 2 can be at `v3` in English and `v1` in Portuguese. When one language has chapters the other doesn't, the release tells you (for example, "Português is missing chapter(s) 5"). On the site, the language switcher on a chapter that isn't translated yet goes to the other language's chapter list. Spanish appears on the site (switcher, sitemap, suggestions) with its first release.

The first release in each language deletes that language's placeholder sample chapters.

**What the PDF needs:** each chapter starts on a new page, with a heading near the top:

| | English | Portuguese | Spanish |
|---|---|---|---|
| Chapters | `Chapter 3`, `CHAPTER THREE`, `Chapter 3: Title` | `Capítulo 3`, `CAPÍTULO TRÊS`, `Capítulo Vinte e Um` | `Capítulo 3`, `CAPÍTULO TRES`, `Capítulo Veintiuno` |
| Chapter 0 | `Prologue`, `Preface`, `Introduction` | `Prólogo`, `Prefácio`, `Introdução` | `Prólogo`, `Prefacio`, `Introducción` |
| After the last chapter | `Epilogue`, `Afterword` | `Epílogo`, `Posfácio` | `Epílogo` |
| Back matter (left out) | `Acknowledgments`, `About the Author` | `Agradecimentos`, `Sobre o autor` | `Agradecimientos`, `Sobre el autor` |

If the title is on its own line, set it larger than the body text. The script skips the table of contents, running headers, and page numbers. It keeps italics, bold, and scene breaks (`* * *`). The words it looks for are in `scripts/release/languages.mjs`.

**Good to know**
- **The PDF is the source of truth.** A release replaces a changed chapter's web text with what's in the PDF, so make text edits in your manuscript, not in the `.md` files. Frontmatter you add by hand (`location`, a custom `excerpt`, `slug`) is kept.
- **Chapters are matched by number**, within each language. EN, PT and ES chapter 4 are treated as the same chapter for the language switcher, so keep the numbering the same in every manuscript. If you insert a chapter in the middle and renumber the rest, every chapter after it will look changed.
- **Re-exporting with a different layout is fine.** Changing fonts or margins doesn't create new versions; only changes to the words, italics, or paragraph breaks do.

## Audiobook (narrated chapters)

Each chapter can have an audio version in English and Portuguese. You record the MP3s (for example with ElevenLabs) and put them in the repo. Chapters with audio get a player at the top of the page and a 🎧 badge on their cards. Chapters without audio show no player.

**Add audio:**

1. `npm run audio -- --export` writes each chapter's narration text to `narration/en/` and `narration/pt/` (not committed). It's the chapter text with the Markdown cleaned up (`\[T\]` becomes `T`), the title read out first ("Chapter 3. Title."), and `…` at scene breaks. Paste it into ElevenLabs.
2. Download each recording as MP3 and save it as `public/audio/en/03.mp3` (or `pt/`). Any name that starts with the chapter number works: `3.mp3`, `03-how-long.mp3`. The introduction is `00.mp3`.
3. `npm run audio` checks them: it lists each new or replaced file with its length, the chapters still without audio, and any file it can't match to a chapter. It also runs before every build, so this step is optional.
4. Commit `public/audio/` and `src/content/audio.json`.

To replace a recording, overwrite the file and commit. Readers get the new one, because the site links each file with a hash of its contents.

**After a release:** if a chapter's text changes after you added its audio, `npm run audio` (and every build) warns: "Chapter 4's text changed after its audio was added." Export again, re-record that chapter, and replace the file. The old audio keeps playing until you do.

**Getting the sarcastic tone in ElevenLabs:**
- Use the **Eleven v3** model. It's the most expressive and understands audio tags in square brackets. Add a few where they help: `[sarcastic]`, `[deadpan]`, `[sighs]`, `[dramatic pause]`, `[mock serious]`, `[laughs]`. A tag at the start of a paragraph sets its tone. Don't tag every line.
- Lower **Stability** (Creative or Natural) gives more expressive, sarcastic delivery. High stability sounds flat.
- To design a voice: *"American man in his 30s telling his own dating disasters to friends at a bar. Dry, deadpan, sarcastic, self-deprecating. Unhurried, with small pauses before punchlines."* For Portuguese: *"Homem brasileiro de uns 30 anos, sotaque carioca, contando os próprios desastres amorosos para os amigos num bar. Seco, debochado, sarcástico, autodepreciativo. Sem pressa, com pausinhas antes da piada."*
- Long chapters work best in **Studio** (Projects), which handles the whole text in one go. With the regular text-to-speech page, paste a few paragraphs at a time and join the clips.
- Download as MP3. 128 kbps is fine (about 1 MB a minute); a lower bitrate keeps the repo smaller.

**The player:** play/pause, back 15 s / forward 30 s, a seek bar, speed (1× to 2×), and an MP3 download. It remembers where each reader stopped in each chapter and their speed. While audio plays and the reader scrolls past the player, a mini player follows at the bottom of the screen. Lock-screen and headphone controls work, including next/previous chapter. When a chapter ends it moves on to the next one (readers can turn that off), and this works with the screen off. Listening to the end marks the chapter ✓ Read.

| Event | When | Extra properties |
|---|---|---|
| `audio_started` | First play of a chapter in a visit | `resumed_at` (seconds, if it picked up where they left off), `speed` |
| `audio_progress` | Passes 25 / 50 / 75 / 90% | `percent` |
| `audio_finished` | Reaches the end | `speed` |
| `audio_listened` | Summary when the reader leaves or moves to the next chapter | `seconds_listened`, `max_percent`, `speed`, `summary_number` |
| `audio_next_chapter` | Plays into the next chapter automatically | `to` |
| `audio_speed_changed`, `audio_downloaded` | Speed button / MP3 download | `speed` |

All of them include `chapter`, `lang`, `title`, `version`, `duration` and `listen_id`.

## Contributions (Stripe)

`/buy/` (and `/pt/buy/`) is a page where readers can contribute to help promote the book. The book itself is never charged for and stays free on the site. Use this page as the link in ads. There are three tiers: **$3.99** (name in the acknowledgments), **$5.99** (name + their story shared on your Instagram), and **$20** (both, plus a chance to have their story in a later edition). After paying, contributors land on `/thanks/`, which has the full-book PDF, audiobook MP3s, and WhatsApp buttons for their name and, on higher tiers, their story.

Contribute buttons post to `/api/checkout` (`netlify/functions/checkout.ts`), which opens a Stripe Checkout Session in the reader's language. Stripe then calls `/api/stripe-webhook` (`netlify/functions/stripe-webhook.ts`), which saves one record per paid session in the `contributions` Netlify Blobs store, even if the reader closed the tab. Stories come through the WhatsApp button on the thank-you page because Stripe's custom fields are short. **Live mode is a deliberate opt-in:** the functions and setup script refuse a live key unless `STRIPE_ALLOW_LIVE=true` is also set (`netlify/lib/stripe.ts`). Live keys, live Price IDs and the live webhook secret must be set together.

**Set it up locally,** with Test mode on in the Stripe dashboard and the [Stripe CLI](https://docs.stripe.com/stripe-cli) installed:

1. Copy `.env.example` to `.env` and set `STRIPE_SECRET_KEY` (Developers → API keys).
2. Run `npm run stripe:setup` and paste the three `STRIPE_PRICE_*` lines it prints into `.env`.
3. Run `stripe listen --forward-to localhost:8888/api/stripe-webhook` and put the `whsec_…` value it prints in `.env` as `STRIPE_WEBHOOK_SECRET`.
4. Stop any running `npm run dev` (Astro allows one per project), then run `npx netlify-cli dev` and open `http://localhost:8888/buy/`. Plain `npm run dev` has no functions, so the buttons won't work there.
5. Pay with `4242 4242 4242 4242`, any future date and any CVC. To test a decline, use `4000 0000 0000 0002`.

`stripe trigger checkout.session.completed` only proves delivery: its sample session has no tier, so the webhook ignores it. A record is only written by a real test checkout through the site.

**Set it up on Netlify** (Site configuration → Environment variables): add the variables above plus `PUBLIC_CHECKOUT_ENABLED=true`, which shows the buttons. Create a test endpoint under Developers → Webhooks for `https://<your-site>/api/stripe-webhook` with `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` and `payment_intent.payment_failed`, and use its signing secret as `STRIPE_WEBHOOK_SECRET`. The `whsec_` from `stripe listen` only works locally. Turn on **Adaptive Pricing** (Settings → Payments) so Brazilian contributors see and pay in reais.

Each payment shows the contributor's tier, acknowledgment name and contact details in Stripe, and the same details are in the `contributions` store (Netlify → Blobs). Collect the names for the finished book, and use the contact details to follow up about stories. Ask people who send a story to include the name they used at checkout, so you can match it to their payment.

**For ads,** link to `https://<your-site>/buy/?utm_source=instagram&utm_campaign=<ad name>`. The campaign is passed to Stripe as the payment's *client reference ID* (for example `en_instagram_launch`), so you can see which ad each sale came from. The page also opens Stripe checkout in the page's language.

| Event | When | Properties |
|---|---|---|
| `buy_clicked` | Taps a contribute button | `location` (hero/support_modal/landing_top), `tier` (name/instagram/story), `price`, `prompt` (three/finished/manual, prompt only), `ref` |
| `purchase_completed` | Lands on the thank-you page from Stripe (counted once per checkout) | `session_id`, `tier` |
| `buy_page_clicked`, `buy_read_free_clicked` | Footer "Contribute" link / "Read it free" | |
| `support_prompt_shown`, `support_prompt_closed` | Full-screen contribute prompt opened / closed | `kind` (three/finished/manual), `from` (automatic/fab), `chapters_read`, `chapters_read_for_real` |
| `support_unlocked` | The reader read their first chapter for real, so the Contribute button and blocks appear from now on | `via` (reading/audio/existing_reader), `chapter`, `chapters_read` |
| `support_fab_hidden`, `support_fab_restored` | Reader hides or brings back the floating button | |

The floating **Contribute** button and full-screen prompt (`src/components/Support.astro`, `src/scripts/support.ts`) use the same checkout and stay hidden on the live site until `PUBLIC_CHECKOUT_ENABLED=true`. The amount buttons at the top of the home page skip the prompt and go straight to checkout. The prompt's text is under `support` in `src/i18n/buy.ts`.

**Nothing asks for money until the reader cares about the book.** A chapter counts as *read for real* when the reader reaches the end at a reading pace (scrolling through faster than ~700 words a minute doesn't count) or listens to most of its narration.
- **Before that:** a new visitor sees only the chapters. There's no floating button, no Contribute block at the top of the home page, and none in the chapter list sidebar.
- **After their first chapter read for real:** the floating button appears (after a 10-second pause, so it doesn't land on the last lines). The top-of-home and sidebar blocks show from then on.
- **After 3 chapters read for real:** the full-screen prompt opens once, then again once they've read every published chapter.
- **Always available:** the Contribute links in the menu, header, footer and the tiers section near the bottom of the home page, for anyone who goes looking.
- **Existing readers:** readers who had already finished a chapter before this rule keep the button.

To change the thresholds, see `PROMPT_AFTER` and the comments at the top of `src/scripts/support.ts`. Elements with `data-support-gate` wait for the first chapter read for real.

Funnel in PostHog: `$pageview` on `/buy/` → `buy_clicked` → `purchase_completed`, broken down by `$initial_utm_campaign`.

The page text, price shown, and perks are in `src/i18n/buy.ts` and `SITE.support` in `src/site.config.ts`. The price on the page is just text; the real price is whatever the Stripe Price charges, so change both together.

## Languages on the site

- English lives at `/`, Portuguese at `/pt/`, Spanish at `/es/`. Every page has a language switcher, and chapters link to the same chapter in the other languages.
- **A language goes live with its first published chapter.** Until then its pages still build (open `/es/` to check them), but it stays out of the switcher on other languages' pages, the sitemap, hreflang links, language suggestions and the time-zone redirect. Spanish is in that state now: add chapters to `src/content/chapters/es/` (or put a manuscript in `manuscript/es/` and run `npm run release`) and it switches on by itself.
- A visitor whose phone or location points to another live language sees a small link like "Leia em português →" or "Lee en español →". It never redirects automatically, so a link you share always opens the page you shared. A reader's choice is remembered on their device.
- Each language gets its own share image (`og.png`, `og-pt.png`, `og-es.png`) and its own install manifest, so installing from a Portuguese page opens the Portuguese site.
- **All interface text** (buttons, headings, banners, and the edition names and notes the release writes) is in `src/i18n/ui.ts`, with the Contribute text in `src/i18n/buy.ts` and the quiz in `src/i18n/quiz.ts`. The Portuguese and Spanish titles there (*Leia Meu Livro: Desventuras de um Gringo Namorando no Exterior*, *Lee Mi Libro: Desventuras de un Gringo Saliendo en el Extranjero*) are placeholder translations. Change them to your real titles, then run `npm run icons` to update the share images.
- Spanish follows Latin American usage (`es-419`, informal "tú"). Visitors in Spanish-speaking time zones (Mexico, Central and South America, Spain) are offered Spanish once it's live.

## Adding content by hand

### A new chapter

Create `src/content/chapters/en/04-whatever.md` (or `pt/` for Portuguese):

```md
---
number: 4
title: "The Chapter Title"
excerpt: "One or two sentences for cards and link previews."
location: "Medellín, Colombia"   # optional
published: 2026-12-15
status: published                # published | coming-soon | draft
slug: the-chapter-title          # optional, sets the URL; defaults to the file name
versions:
  - label: "v1"
    date: 2026-12-15
    file: /pdfs/en/chapter-04-v1.pdf
---

Chapter text in Markdown...
```

Put the PDF at `public/pdfs/en/chapter-04-v1.pdf` (or `pdfs/pt/`).

- `coming-soon` shows a teaser card, with no page yet. Good for building hype on Instagram.
- `preview` builds a private page for a rough draft (see below).
- `draft` hides the chapter completely.

#### Shortening a chapter and teasing the next one

Two optional frontmatter settings help readers get from one chapter to the next without changing the text. A release keeps both.

```md
fold:          # show only the opening and the ending, with a "…" that opens the rest
  start: 4     # paragraphs shown before the "…"
  end: 1       # paragraphs shown after it
teaseNext: 2   # after the text, show this many paragraphs of the next chapter with "Keep reading"
```

Counts are paragraphs of the chapter text (a `* * *` break counts as one). Each language file has its own counts, since translations don't always split paragraphs the same way. If a release changes a folded chapter's text, check the counts still land where you want. The "…" opens in place, find-in-page opens it too, and readers coming back mid-chapter get the whole chapter. "Copy full text", the audio and the PDFs always have the whole chapter. Drafts (`preview`) are never shortened.

Right now the Introduction is folded around its slower middle, and Chapter 1 is folded down to the setup and the last line, then teases the opening of Chapter 2.

### Sharing a rough draft (preview links)

To get early feedback from the people in a story before it's published, set `status: preview` in the chapter's frontmatter and deploy. The chapter gets a page at `/preview/<slug>/` (`/pt/preview/<slug>/`, `/es/preview/<slug>/`), using the file name as the slug unless you set `slug`. Send that link to them.

- It's reachable **only by the link**: it's not in the sitemap, RSS, chapter list, home page or downloads, and nothing on the site links to it.
- Search engines are told not to index it (a `noindex` meta tag plus an `X-Robots-Tag` header in `netlify.toml`). It's deliberately not listed in `robots.txt`, because that file is public.
- The page says it's an unpublished draft and asks them not to share it. It keeps the reactions, the "send this line" button and the WhatsApp feedback link, and drops audio, PDFs, the share button, chapter navigation and the Contribute prompt.
- **Kept out of the app:** the service worker never caches preview pages, they don't register the service worker or link the install manifest, and there's no "Get the app" button. Reading one doesn't save a reading position, so it can't show up in "Continue reading".
- In PostHog, events from these pages have `page_type` = `preview`.
- Anyone with the link can read it, and a URL built from the chapter's title could be guessed. If that matters for a chapter, give it an unguessable `slug` (for example `slug: carnival-k7q2m`).
- When it's ready, change the status to `published`. It moves to `/chapters/<slug>/`, and the old preview link forwards there, so the people you sent it to can still open it.

### A new version of a chapter

Add the PDF with a **new file name** (for example `chapter-01-v3.pdf`) and put the new entry at the **top** of `versions`. The top entry is the main download button. Older versions stay available under "Earlier versions" and on `/downloads/`. If the text changed too, update the Markdown body (the site always shows the latest text).

> Always use a new file name for a new PDF. Readers' phones cache PDFs for offline reading, so reusing a name can serve them the old file.

### Full-book PDFs

Edit `src/content/editions.yaml`. Each entry has a `lang`. The entry marked `featured: true` gets a download button on that language's home page.

### Site settings

Change the author and Instagram handle in `src/site.config.ts`, and the book title, subtitle, and interface text in `src/i18n/ui.ts`. To change the app icon and share image, edit the SVGs in `scripts/make-icons.mjs` and run `npm run icons`.

## Journal: long-form videos and posts

The Journal (`/journal/`, `/pt/journal/`, `/es/journal/`) holds long-form videos and written posts. The idea: post a clip as a Reel, then link to the full video on the site, where you control the experience and the analytics.

### Adding a video (no editing)

1. Export the video from your phone or editor as it is, with its sound. Any common format works (MOV, MP4, MKV…).
2. Drop it in `videos/en/` (or `videos/pt/`, `videos/es/`). Start the file name with a chapter number to show it on that chapter: `09-the-night-it-rained.mov`. For several chapters, use `01+09-…`. With no number, it's just a Journal post.
3. Run `npm run video`.
4. Check it with `npm run dev` at `/journal/`, then commit and push.

`npm run video` does the rest:
- **Converts the file:** an MP4 every phone and browser plays, up to 1080p, that starts playing before it's fully downloaded. Phone videos are turned the right way up, and the sound is kept in sync with the picture.
- **Fills in the details:** picks a poster frame and reads the length and orientation (landscape or vertical).
- **Writes the post:** creates `src/content/journal/<lang>/<slug>.md` with the title taken from the file name.

The file name becomes the URL (`/journal/the-night-it-rained/`). Run it again any time: unchanged videos are skipped, and a replaced video is converted again. Your edits to the post are kept: the title, excerpt and any text you add under the video.

Optional files next to the video, with the same name:
- `the-night-it-rained.jpg` (or `.png`): your own poster instead of a frame picked from the video.
- `the-night-it-rained.srt` (or `.vtt`): captions, which many people use with the sound off. Instagram, CapCut and most editors can export an `.srt`.

It needs ffmpeg on your computer: `brew install ffmpeg` on a Mac, `winget install ffmpeg` on Windows. The raw files in `videos/` aren't committed.

### Where the videos live

**By default, in the site itself** (`public/video/`), committed with everything else. GitHub rejects files over 100 MB, so the script squeezes each video to fit:

| Length | Quality |
|---|---|
| up to ~5 min | 1080p |
| up to ~10 min | 720p, looks good |
| longer | soft (the script warns you) |

Every play also counts toward Netlify's bandwidth.

**For long videos, use Cloudflare R2.** It's file storage with no charge for viewers downloading, and the first 10 GB is free. Once it's set up, `npm run video` uploads full-quality 1080p of any length there and puts the link in the post. Nothing else changes: same folder, same command. Posters and captions stay in the site. One-time setup:

1. In Cloudflare, go to **R2**, create a bucket (e.g. `book-videos`), and under its **Settings** turn on public access, either with a custom domain such as `videos.yoursite.com` or the `r2.dev` address.
2. **R2 → Manage API tokens → Create token**, with Object Read & Write on that bucket.
3. Add these to `.env` (see `.env.example`): `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, and `VIDEO_PUBLIC_URL` (the public address from step 1).

Videos already in `public/video/` keep working. Run `npm run video -- --force` to move them to R2, then delete the old files.

### Post settings (for reference)

The script writes these. You can also write a post by hand, e.g. a written post with no video:

```md
---
title: "The night the rain started"
excerpt: "The full story behind the shirt-umbrella Reel."   # cards and link previews
published: 2026-12-01
chapters: [9]                  # optional: chapter numbers this belongs with
location: "Rio de Janeiro"     # optional
status: published              # published | draft
video:                         # leave out for a written post
  src: /video/rain-night.mp4   # or a full URL on a video host
  poster: /video/rain-night.jpg
  duration: 754                # seconds: shown on cards, sent to Google
  orientation: landscape       # landscape (default) | portrait
  captions: /video/rain-night.en.vtt   # optional
---

Anything written here appears under the video (or is the whole post, for a written one).
```

- The Journal tab appears in the menu once a language has at least one post.

### Animated shorts (HTML pages)

An animation made as a single HTML page (like Chapter 4's "Are You Toxic?" short) can be a Journal post too:

1. Put the page in `public/animations/`, e.g. `public/animations/are-you-toxic.html`. It also works on its own at that address, which is handy for sharing. Search engines are pointed to the Journal post instead.
2. Add a post with an `embed` block in place of `video`:
   ```md
   cover: /animations/are-you-toxic.jpg   # card and link-preview image (a 1280x720 frame works well)
   chapters: [4]
   embed:
     src: /animations/are-you-toxic.html
     orientation: portrait                # portrait (9:16, default) | landscape
     duration: 60
   ```

The post shows the animation in a frame with an "Open full screen" link. Like any post, it appears on its chapter's page (Extras button, the "Watch the extra" link, and the extras section).

### The Reel → website flow

1. Post a clip as a Reel. In the caption or a story link sticker, link to the post: `https://YOURSITE/journal/<slug>/?utm_source=instagram&utm_medium=reel&utm_campaign=<slug>`
2. The page opens with the video at the top, the poster and a big play button.
3. **On a phone, tapping play opens the video full screen and turns it sideways.**
   - Android/Chrome: full screen, locked to landscape.
   - iPhone: Safari's own full-screen player, which rotates when the phone does. Websites can't force rotation on iOS.
   - Inside Instagram's browser, where full screen isn't always allowed: the video plays in the page with a "turn your phone sideways" hint. Turning the phone makes the video cover the whole screen.
   - Portrait videos (`orientation: portrait`) play upright, Reel-style.
4. Under the video: the written part, links to the chapters it's from, share, WhatsApp feedback, and more from the Journal. Where people stopped is remembered on their device, and the play button offers to pick up from there.

### Linking videos and posts from chapters

- **Automatically:** list the chapter numbers in the post's `chapters`. That chapter's page then gets:
  - an Extras button (▶) in the reading bar;
  - a "Watch the extra for this chapter →" link under the title, which goes straight to the post if there's one, or to the list if there are several;
  - a "Videos and extras from this chapter" section at the end.

  The post links back to those chapters ("From the book").
- **Inside the chapter text:** write a normal Markdown link, e.g. `[watch what happened next](/journal/rain-night/)`. Links to the Journal get a ▶ in front. Any other link to a page on the site works the same way, and both kinds are tracked.

## Email list

Instagram decides who sees your posts. An email list is yours, and it's where "come back for the next chapter" actually happens. The site offers **Chapter 1 as a PDF plus every new chapter by email**, in all three languages:
- right after the first chapter on the home page (the Instagram landing page);
- at the end of every chapter;
- under every Journal post;
- on its own page at `/subscribe/` for your Instagram bio and stories: `https://YOURSITE/subscribe/?utm_source=instagram&utm_medium=bio`;
- as a footer link.

After signing up, the reader gets the Chapter 1 PDF to download straight away, and the signup boxes disappear for them.

**Where signups go**
- **Always:** they're saved in Netlify Blobs (store `subscribers`, one entry per email address, with language, which form, and where they first came from), so none are lost even before an email service is set up. To see them: Netlify → your site → **Blobs**.
- **For sending emails, connect MailerLite.** It has a free plan with automations; check its current limits.
  1. In MailerLite, create a group (e.g. "Book readers"). To send welcome emails in each language, create one group per language.
  2. **Integrations → API → Generate new token.**
  3. In Netlify → Site configuration → Environment variables, add `MAILERLITE_API_KEY` and `MAILERLITE_GROUP_ID`. Optionally add `MAILERLITE_GROUP_ID_PT` and `MAILERLITE_GROUP_ID_ES` so Portuguese and Spanish signups land in their own groups. Redeploy.
  4. In MailerLite, make an **automation**: "When subscriber joins group" → send a welcome email with the Chapter 1 PDF link (`https://YOURSITE/pdfs/en/chapter-01-v1.pdf`) and a link back to the site.
  5. For new chapters, send a campaign when you release. Or point an RSS campaign at `/rss.xml` (`/pt/rss.xml`, `/es/rss.xml`), if your plan includes it, so new chapters go out automatically.

  New signups from then on are added to MailerLite as they happen. To bring over earlier ones, copy them out of the Blobs store and use MailerLite's import.

**Spam:** the form has a hidden field that only bots fill in, and ignores submissions made faster than a person could type. Signing up twice is harmless.

## Analytics (PostHog)

1. Copy your Project API key from PostHog (Project settings → *Project API key*, starts with `phc_`).
2. In Netlify: **Site configuration → Environment variables**, add `PUBLIC_POSTHOG_KEY`. For local testing, copy `.env.example` to `.env`.
3. Redeploy.

Events go through a `/ingest` proxy on your own domain (set up in `netlify.toml`) so ad blockers don't drop them. **If your PostHog project is on EU cloud**, change `us` to `eu` in the two proxy URLs in `netlify.toml` and in `ui_host` in `src/scripts/analytics.ts`.

### Reading events (chapter pages and the home page accordion)

Every reading event includes `chapter`, `lang`, `title`, `version` (the chapter's latest version, e.g. `v2`), `words_total`, and `read_id` (one ID per visit to a chapter page).

| Event | When | Extra properties |
|---|---|---|
| `chapter_started` | The reader actually begins: 15 seconds of active reading, or 10% of the text scrolled | `active_seconds`, `percent` |
| `chapter_progress` | Passes 25 / 50 / 75 / 90% of the chapter text | `percent`, `active_seconds` |
| `chapter_finished` | Reaches the end of the text | `active_seconds`, `skimmed` (true if they scrolled faster than ~700 words/min) |
| `chapter_fold_opened` | Opens the "…" of a shortened chapter | `percent` (how far into the short version), `active_seconds`, `auto` (true when it opened for them: find in page, or resuming mid-chapter) |
| `chapter_read` | **Visit summary**, sent when the reader leaves, switches apps, or closes the tab | `percent_read`, `words_read`, `active_seconds`, `words_per_minute`, `started`, `finished`, `bounced`, `summary_number` |

"Active" time only counts while the page is on screen and the reader has scrolled or touched it in the last 60 seconds. Time with the phone in a pocket doesn't inflate the numbers.

On a shortened chapter, reading events also have `folded` (true until the "…" is opened), and `words_total` counts only the words on screen until then, so a quick read of the short version doesn't count as skimming. Percentages are of the text on screen at the time.

Every reading event has a `source` property: `chapter_page` or `landing` (the home page accordion). Break down by `source` to compare them. On the home page, time only counts for the chapter on screen, and a chapter that was never on screen sends nothing.

If a reader switches away and comes back to the same tab, `chapter_read` is sent again with updated totals and the same `read_id`, and `summary_number` goes up by one. For exact per-visit numbers, use the latest summary for each `read_id` (the SQL below does this).

### Other events

| Event | When |
|---|---|
| `$pageview` / `$pageleave` | automatic |
| `pdf_downloaded` | any PDF click; props: `kind` (chapter/edition), `chapter`, `version`, `file` |
| `next_chapter_clicked` | reader taps "Next →"; props: `from`, `location` (pager/reader_bar) |
| `previous_chapter_clicked` | "← Previous"; props: `from` |
| `next_teaser_clicked` | "Keep reading" on the next chapter's opening at the end of a chapter (`teaseNext`); props: `from`, `to`. Seen: `section_viewed` with `section` = `next_teaser` |
| `up_next_clicked` | chapter sidebar; props: `from`, `to` |
| `chapter_card_clicked` | chapter directory card; props: `chapter`, `audio` |
| `chapter_audio_clicked` | a link straight to a chapter's audio; props: `chapter`, `location` (directory/audio_card/reader_bar) |
| `chapter_filter_used`, `chapter_search_used`, `chapter_sort_toggled` | directory tools; props: `filter`, `results`, `query_length` (never the search text), `order` |
| `nav_clicked` | header, tab bar, footer and other navigation; props: `to`, `location` (header/tabbar/footer/reader_bar/journal_post) |
| `buy_page_clicked` | any link to the Contribute page; props: `location` (header/tabbar/fab/footer) |
| `section_viewed` | a section scrolled into view, once per page; props: `section` (home_contribute/home_hero/home_directory/home_pricing/buy_tiers/buy_free_help/buy_faq/buy_total_contributions) |
| `faq_opened` | Contribute FAQ; props: `question` |
| `checkout_returned` | back from Stripe without paying; props: `status` (canceled/error) |
| `contribution_recorded` | **sent by the Stripe webhook**, once per paid contribution, even if the buyer closes the tab. Use this for revenue, not `purchase_completed`, which only fires on the thank-you page. Props: `tier`, `lang`, `value`, `currency`, `session_id`, `ref`, `linked_to_visitor`. No names or emails |
| `audio_seeked`, `audio_skipped`, `audio_autonext_toggled` | audio controls; props: `from`, `to`, `seconds`, `enabled` |
| `instagram_clicked` | Instagram links; props: `location` |
| `share_menu_opened` | a share button opened the share menu; props: `url`, `location` (reader_bar/chapter_end/journal_post/home/…), `has_text` (true on chapters and written posts, where "Copy full text" is offered) |
| `shared` | something was shared from the menu; props: `url`, `location`, `method` (copy_text/copy/whatsapp/sms/telegram/facebook/x/email/native), and `words` for copy_text. "Copy full text" copies the title, the whole text and a link back, both formatted (for Docs, Substack, Notion, email) and plain (for WhatsApp, Notes, captions). Links sent through an app carry `?utm_source=<app>&utm_medium=share`, so visits from shares show up as their own source; a copied link stays clean |
| `landing_chapter_opened` | reader taps a chapter open on the home page; props: `chapter`, `lang`, `title`, `words_total`, `source` |
| `landing_next_auto_opened` | reader reaches the end of a chapter and the next one opens; same props (`chapter` is the one just finished) |
| `landing_chapter_page_clicked` | "better reading experience and audio" button; props: `chapter`, `audio` |
| `home_start_clicked` | the "Start with Chapter 1" button at the top of the home page |
| `back_to_top_clicked` | back-to-top button |
| `in_app_browser_seen` | page opened inside the Instagram/Facebook/TikTok browser |
| `language_suggested`, `language_switched` | "read in another language" link shown / language switch used; props: `from`, `to`, `via` (header/suggestion), `reason` |
| `language_auto_selected` | a home page visit was sent to another language's home page; props: `from`, `to`, `reason` (preference/location), `tz`, `app` |
| `text_link_clicked` | a link to another page of the site inside chapter or journal text; props: `to`, `chapter` |
| `install_clicked`, `install_prompt_result`, `app_installed` | PWA install funnel |

### Insights to set up in PostHog

**Does waiting work?** Funnel: `support_unlocked` → `buy_clicked` → `purchase_completed`, and compare the conversion rate of `section_viewed` (section = home_contribute) with before this change. That block is now only shown to readers who've read a chapter for real, so expect fewer views and a higher share of clicks.

**Contribute prompt (funnel).** Funnel: `support_prompt_shown` → `buy_clicked` (location = support_modal) → `purchase_completed`, broken down by `kind`. Break `buy_clicked` down by `tier` to see which tier people choose. Compare with `shared` and `instagram_clicked` (location = support_modal) to see who chose a free way to help.

**Completion rate per chapter (funnel).** New insight → Funnel: `chapter_started` → `chapter_finished`. Under "Breakdown", choose the event property `chapter`. This counts people: of the readers who started a chapter, the share who finished it on any visit. For per-visit completion, use `pct_finished` from the SQL below.

**Where readers drop off.** Funnel: `chapter_started` → `chapter_progress` (percent = 25) → (50) → (75) → `chapter_finished`, filtered to one chapter.

**Did Instagram readers finish?** Add a breakdown by `in_app_browser` or `$initial_utm_source` to either funnel. Break down by `lang` to compare English and Portuguese readers.

**How much people read per visit (SQL insight).** New insight → SQL:

```sql
SELECT
  lang,
  chapter,
  count() AS visits,
  round(avg(percent_read)) AS avg_percent_read,
  round(avg(words_read)) AS avg_words_read,
  round(median(active_seconds) / 60, 1) AS median_minutes,
  round(100 * countIf(finished) / count()) AS pct_finished
FROM (
  SELECT
    properties.read_id AS read_id,
    any(properties.chapter) AS chapter,
    any(properties.lang) AS lang,
    argMax(toFloat(properties.percent_read), timestamp) AS percent_read,
    argMax(toFloat(properties.words_read), timestamp) AS words_read,
    argMax(toFloat(properties.active_seconds), timestamp) AS active_seconds,
    max(toString(properties.finished) = 'true') AS finished
  FROM events
  WHERE event = 'chapter_read' AND timestamp > now() - INTERVAL 30 DAY
  GROUP BY read_id
)
GROUP BY lang, chapter
ORDER BY lang, toInt(chapter)
```

**Quick version without SQL.** Trends → `chapter_read` → "Property value: average" of `percent_read` or `words_read`, broken down by `chapter`. Add a filter `summary_number = 1` to count each visit once. This slightly undercounts readers who came back to the same tab.

### Journal and video events

Every video event includes `video` (the post's slug), `title`, `lang`, `duration`, `orientation`, `phone` (true on phones), and `watch_id` (one ID per visit to a video page).

| Event | When | Extra properties |
|---|---|---|
| `video_play_clicked` | Tapped the big play button | `resumed_at` (seconds, when picking up where they left off), `fullscreen_attempted` |
| `video_started` | The first frame actually played | `startup_ms` (tap to first frame: slow means the file is too big or the host is slow) |
| `video_progress` | Passed 25 / 50 / 75 / 90% | `percent`, `seconds_watched` |
| `video_finished` | Reached the end | `seconds_watched` |
| `video_watched` | **Visit summary**, sent when they leave or switch apps (again with updated totals if they come back) | `seconds_watched` (video actually played, not skipped), `max_percent`, `finished`, `fullscreen_seconds`, `stalls` (times it stopped to buffer), `summary_number` |
| `video_fullscreen_entered` / `video_fullscreen_exited` | Full screen opened / closed | `method` (api/ios_native), `orientation_locked`, `trigger` (play/controls); `seconds` on exit |
| `video_rotate_hint_shown` | Full screen wasn't possible (usually Instagram's browser), so they were asked to turn the phone | |
| `video_seeked`, `video_speed_changed`, `video_captions_toggled` | Player controls | `from`, `to`, `speed`, `enabled` |
| `video_error` | The video failed to load | `code`, `host` |
| `journal_read` | Visit summary for the written part of a post | `post`, `kind`, `percent_read`, `active_seconds`, `finished`, `read_id`, `summary_number` |
| `journal_card_clicked` | A post card; props: `post`, `kind`, `location` (journal_latest/journal_list/journal_more) | |
| `related_content_clicked` | A chapter's link to its videos/posts | `chapter`, `post`, `kind`, `count`, `location` (reader_bar/chapter_header/chapter_end/inline) |
| `journal_chapter_clicked` | "From the book" link on a post, back to a chapter | `post`, `chapter` |

**Reel → site funnel.** Funnel: `$pageview` (filtered to `page_type` = journal_post and `utm_medium` = reel) → `video_play_clicked` → `video_started` → `video_progress` (percent = 50) → `video_finished`, broken down by `utm_campaign` to compare Reels.

**Did they watch, and how?** Use `video_watched` with `summary_number` = 1, or the latest per `watch_id`: average `seconds_watched` and `max_percent` per `video`. Break down by `in_app_browser` and `orientation_locked` to see how Instagram's browser compares, and check `stalls` and `startup_ms` to spot a file that's too heavy for phones.

**Do chapters send people to videos, and back?** Trends on `related_content_clicked` by `location`, and `journal_chapter_clicked` by `chapter`.

### Email signup events

| Event | When | Extra properties |
|---|---|---|
| `section_viewed` | A signup box scrolled into view | `section` = email_capture_home / email_capture_chapter_end / email_capture_journal / email_capture_subscribe_page |
| `email_capture_submitted` | Tapped the button | `location` |
| `email_capture_succeeded` | Signed up | `location`, `new` (false if already on the list) |
| `email_capture_failed` | Didn't go through | `location`, `reason` (email/server/network) |
| `email_subscribed` | **Sent by the server** for each signup, so it counts even if the page closes. Use this for totals | `lang`, `source`, `ref`, `new`, `provider_synced` |

No email address is ever sent to PostHog. **Signup rate per placement:** Funnel `section_viewed` (section = email_capture_…) → `email_capture_succeeded`, broken down by `section`/`location`.

### Properties on every event

`lang` (`en`/`pt`/`es`), `page_type` (home, chapters, chapter, journal, journal_post, preview, buy, downloads, 404, offline, …), `display_mode` (browser vs. installed app), `in_app_browser`, `is_supporter`, `is_subscriber`, and the reader's display settings.

To track new buttons without writing code, add `data-track="event_name"` and `data-prop-anything="value"` to any element.

### Is it Instagram, or the first page of the book?

Three questions answer it: how long people stay, how far they scroll, and whether they read past Chapter 1. Run these in PostHog: **SQL insight → paste → Run**. Each compares visitors from Instagram's in-app browser (where almost all Instagram traffic opens) with everyone else, over the last 30 days.

**1. Do visitors stay and scroll?** Time on page and scroll depth, per kind of page:

```sql
SELECT
  if(properties.in_app_browser = 'instagram', 'instagram', 'other') AS source,
  properties.page_type AS page,
  count() AS views,
  round(median(toFloat(properties.$prev_pageview_duration))) AS median_seconds,
  round(100 * countIf(toFloat(properties.$prev_pageview_duration) < 10) / count()) AS pct_left_within_10s,
  round(100 * avg(toFloat(properties.$prev_pageview_max_content_percentage))) AS avg_pct_scrolled
FROM events
WHERE event = '$pageleave' AND timestamp > now() - INTERVAL 30 DAY
GROUP BY source, page
HAVING views >= 5
ORDER BY views DESC
```

**2. Where does Chapter 1 lose people?** Of the people who started it, how many passed each point:

```sql
SELECT
  if(properties.in_app_browser = 'instagram', 'instagram', 'other') AS source,
  countDistinctIf(distinct_id, event = 'chapter_started') AS started,
  countDistinctIf(distinct_id, event = 'chapter_progress' AND toInt(properties.percent) = 25) AS reached_25,
  countDistinctIf(distinct_id, event = 'chapter_progress' AND toInt(properties.percent) = 50) AS reached_50,
  countDistinctIf(distinct_id, event = 'chapter_progress' AND toInt(properties.percent) = 75) AS reached_75,
  countDistinctIf(distinct_id, event = 'chapter_finished') AS finished
FROM events
WHERE event IN ('chapter_started', 'chapter_progress', 'chapter_finished')
  AND toInt(properties.chapter) = 1
  AND timestamp > now() - INTERVAL 30 DAY
GROUP BY source
```

**3. Do they read past Chapter 1?** Per reader (one device), how many went on:

```sql
SELECT
  source,
  count() AS started_ch1,
  round(100 * countIf(finished_1) / count()) AS pct_finished_ch1,
  round(100 * countIf(chapters >= 2) / count()) AS pct_started_another,
  round(100 * countIf(chapters >= 4) / count()) AS pct_read_4_plus
FROM (
  SELECT
    distinct_id,
    if(max(properties.in_app_browser = 'instagram'), 'instagram', 'other') AS source,
    countDistinctIf(properties.chapter, event = 'chapter_started') AS chapters,
    max(event = 'chapter_finished' AND toInt(properties.chapter) = 1) AS finished_1,
    max(event = 'chapter_started' AND toInt(properties.chapter) = 1) AS started_1
  FROM events
  WHERE event IN ('chapter_started', 'chapter_finished') AND timestamp > now() - INTERVAL 30 DAY
  GROUP BY distinct_id
)
WHERE started_1
GROUP BY source
```

**How to read the results**

| What you see | What it points to | What to try |
|---|---|---|
| Instagram visitors leave within seconds and barely scroll, while others read | **Instagram**: the post promised something the page doesn't show straight away, or the wrong people tapped | Link Reels to the matching Journal video or chapter, not the home page; make the post's hook match the page's first lines |
| Both groups start Chapter 1 but most stop before 25–50% | **The first page of the book** | Rework Chapter 1's opening; try the Introduction or a later chapter as the one that opens first on the home page (`FIRST_OPEN` in `src/pages/[...lang]/index.astro`) |
| They finish Chapter 1 but don't start another | **The handoff between chapters** | Stronger cliffhanger or "next chapter" prompt at the end; the email signup there catches the rest |
| Numbers look fine but few come back | **Return visits** | That's what the email list is for. Watch `email_subscribed` and returning visitors |

A few dozen readers per group is enough to see a clear difference. With fewer, wait a week before deciding. Time-on-page and scroll numbers come from PostHog's automatic `$pageleave` event (`capture_pageleave` is on), so they cover every page, including people who never started a chapter.

### Instagram links

Add UTM tags so PostHog can show which posts drive traffic:

- Bio: `https://YOURSITE/?utm_source=instagram&utm_medium=bio`
- A chapter on the home page, already open: `https://YOURSITE/?utm_source=instagram&utm_medium=story#chapter-5`
- Story link sticker: `https://YOURSITE/chapters/the-slug/?utm_source=instagram&utm_medium=story&utm_campaign=ch4-launch`
- Reel → full video: `https://YOURSITE/journal/the-slug/?utm_source=instagram&utm_medium=reel&utm_campaign=the-slug`

Instagram opens links in its own in-app browser. That browser can't install the app and handles downloads poorly, so the home page is built for it: a contribute button at the top, then every chapter readable in place in an accordion, with a button to each chapter page for audio and the full reading experience. Visitors in those apps also see no download buttons on chapter pages. The "Open in browser" banner only appears on the Downloads page, where it matters.

## Deploying to Netlify

1. Push this repo to GitHub.
2. In Netlify, choose **Add new site → Import from Git** and pick the repo. Build settings come from `netlify.toml` (`npm run build` → `dist`).
3. Add `PUBLIC_POSTHOG_KEY` (see above).
4. Optional: add a custom domain. Netlify's `URL` variable sets canonical and share-image URLs automatically.

After that, every push to the production branch deploys.

## Reading comfort

The **Aa** button in the header opens reading settings. Everything is saved on the reader's device and applies to every page:

- **Theme:** Auto (follows the phone), Light, Sepia, Dark. Settings are applied before the page draws, so there's no white flash in dark mode. The browser's toolbar color matches the theme.
- **Text size:** five steps.
- **Font:** Serif (Literata, made for long reading on screens) or Sans.
- **Spacing:** Normal, or Relaxed (more room between lines, letters, and words), which helps many readers, including people with dyslexia.
- **Keep screen on while reading:** stops the phone from dimming mid-chapter. It's only active on chapter pages, and only shown on browsers that support it.

Other things that help people keep reading:

- **Continue where you left off:** each reader's place in a chapter is saved on their phone. Coming back to a chapter shows a "Continue where you left off · 40%" button, and the home page's main button becomes "Continue Chapter N".
- **Progress on chapter cards:** "✓ Read" or "40% read".
- **Typesetting:** hyphenation in the page's language, no lonely one-word last lines, and balanced headings.

### Reader preferences in PostHog

**Every event, including the first page view,** carries the reader's settings and what their device is set to:

| Property | Meaning |
|---|---|
| `theme` | What they picked: `auto`, `light`, `sepia`, `dark` |
| `theme_shown` | What they actually see. For `auto`, this resolves to `light` or `dark` from their phone |
| `text_size` | `0`–`4` (`1` is the default) |
| `font` | `serif` / `sans` |
| `spacing` | `normal` / `relaxed` |
| `keep_awake` | Keep-screen-on turned on |
| `customized` | `true` if they changed anything from the defaults |
| `os_dark_mode` | Phone/computer set to dark mode |
| `os_reduced_motion` | Reduce Motion turned on in accessibility settings |
| `browser_font_px` | Browser's base text size. Above `16` usually means they've enlarged text system-wide |
| `wake_lock_supported` | Whether keep-screen-on can work on this device |

PostHog adds the device details itself: **`$device_type`** (Mobile / Tablet / Desktop), `$os` (iOS, Android…), `$browser`, `$screen_width`, `$viewport_width`. Combined with `in_app_browser` (instagram / none) and `display_mode` (browser / installed app), that covers "on what device".

| Event | Properties |
|---|---|
| `reading_settings_opened` | — |
| `reading_settings_changed` | `setting` (theme, size, font, spacing, awake), `from`, `value`, `page_type` (chapter / other) |
| `resume_offered`, `reading_resumed` | `chapter`, `percent` and the usual reading properties |

**Insights to set up**

- **Theme by device.** Trends → `$pageview`, count *Unique users*. Break down by `theme_shown`. Then add a second breakdown, `$device_type` (or `$os`).
- **How many readers customize at all.** Trends → `$pageview`, *Unique users*, broken down by `customized`.
- **What people change.** Trends → `reading_settings_changed`, broken down by `setting`, then by `value`.
- **Do settings help people finish?** Funnel `chapter_started` → `chapter_finished`, broken down by `text_size`, `theme_shown`, or `spacing`.

**Current preferences per reader, by device (SQL insight).** This counts each reader once, using their most recent settings:

```sql
SELECT
  device,
  os,
  theme_shown,
  text_size,
  font,
  spacing,
  count() AS readers
FROM (
  SELECT
    distinct_id,
    argMax(properties.$device_type, timestamp) AS device,
    argMax(properties.$os, timestamp) AS os,
    argMax(properties.theme_shown, timestamp) AS theme_shown,
    argMax(properties.text_size, timestamp) AS text_size,
    argMax(properties.font, timestamp) AS font,
    argMax(properties.spacing, timestamp) AS spacing
  FROM events
  WHERE event = '$pageview' AND timestamp > now() - INTERVAL 30 DAY
  GROUP BY distinct_id
)
GROUP BY device, os, theme_shown, text_size, font, spacing
ORDER BY readers DESC
```

> A "reader" in PostHog is one browser on one device. Settings are saved per browser too, so the same person reading in Instagram's in-app browser and then in Safari counts twice and can have different settings in each. Your `in_app_browser` breakdowns will show how much of that happens.

## Reader feedback (WhatsApp)

Readers can reach you on WhatsApp in three ways, each with a message already written for them to edit:

1. **Chapter reactions.** At the end of every chapter: 😂 Dying · 🚩 Red flag · 🙈 Been there · 🥲 Poor guy · 🔥 Need more. Tapping one is recorded in PostHog right away, whether or not they send anything. A WhatsApp-style message then appears, e.g. *"Hey Vincent! I just read Chapter 3, "Salsa, Badly": 🚩 Red flag."* They can add their own words and tap **Send on WhatsApp**.
2. **Send a line.** Highlighting a passage in a chapter shows a **💬 Send this line to Vincent** button, which opens WhatsApp with the quote.
3. **Footer link.** "💬 Send me feedback on WhatsApp" on every page.

All of it works in Portuguese too ("O que achou deste capítulo?", 😂 Morri, 🙈 Já passei por isso…). Edit the wording and reactions in `src/i18n/ui.ts`.

**Your number** is set in `src/site.config.ts` (`whatsapp`), as country code + number, digits only. If you clear it, feedback is hidden on the live site. It still shows in `npm run dev`, with a yellow note.

> Your number will be public. Anyone, including bots that scrape sites, can see it in the page and in the `wa.me` links. A WhatsApp Business account or a second number lets you use labels, quick replies, and an away message, and keeps your personal number private.

**PostHog events:**

| Event | Properties |
|---|---|
| `feedback_reaction` | `chapter`, `reaction` (lol, red_flag, been_there, poor_guy, more), `changed` (switched from another reaction) |
| `feedback_whatsapp_opened` | `source` (reaction, quote, footer), `chapter`, `reaction`, `edited`, `added_chars` |
| `quote_shared` | `chapter`, `quote` (first 140 characters of the passage), `quote_length` |

The reader's own message is never sent to PostHog, only whether they edited it and how much they added.

**Insights to set up**

- **Reactions per chapter:** Trends → `feedback_reaction`, broken down by `chapter`, then by `reaction`.
- **Most-quoted lines:** Trends → `quote_shared`, broken down by `quote`, shown as a table.
- **From reaction to message:** Funnel `feedback_reaction` → `feedback_whatsapp_opened`.

`feedback_whatsapp_opened` counts taps on the button. WhatsApp doesn't report whether the message was actually sent.

## Quiz: "So you want to date the gringo?"

The quiz lives at `/quiz/` and `/pt/quiz/`. It's promoted with a card on the home page and on the Contact page (`/contact/`, `/pt/contact/`). It has three questions, and each one calls back to a moment in the book, with a link to that chapter:

1. **Introduction:** the jacket over the puddle. Best answer: the shirt-as-umbrella date from Chapter 9.
2. **Chapter 4:** "Make sure you choose the right one." → "Are you toxic?"
3. **Chapter 3:** the fortune cookie, and "How long have you been dating your boyfriend?"

Each answer is worth 0–3 points and gets a joke reaction. Scores up to 9 map to a tier:

| Score | Tier |
|---|---|
| 9 | 🧩 Puzzle partner |
| 7–8 | 🚲 Tandem-bike getaway partner |
| 4–6 | 😏 Situationship material |
| 0–3 | 🏖️ Zand erover (sand over it) |

At the end, the reader is reminded of the "Front or back?" moment from Chapter 7 and asked to write their own opening line. Their WhatsApp message to you is pre-filled with their score and tier, and **Send** stays blocked until they've written a line. They can also share their score through their phone's share sheet.

**Edit everything in `src/i18n/quiz.ts`:** questions, answers, points, joke reactions, tiers, and the English and Portuguese text. The maximum score is calculated automatically, so adding a question just works.

**PostHog events:**

| Event | Properties |
|---|---|
| `quiz_promo_clicked` | `place` (home, contact) |
| `quiz_started` | — |
| `quiz_answered` | `question`, `question_number`, `answer`, `points`, `changed` |
| `quiz_completed` | `score`, `max`, `tier`, `seconds`, `answers` (one per question) |
| `quiz_whatsapp_blocked` | They tapped Send before writing a line |
| `feedback_whatsapp_opened` | `source: quiz`, `score`, `tier`, `line_chars` (the line itself is never sent) |
| `quiz_shared`, `quiz_restarted` | `score` / `previous_score` |

Useful insights:
- **Funnel:** `quiz_promo_clicked` → `quiz_started` → `quiz_completed` → `feedback_whatsapp_opened` (source = quiz).
- **Score distribution:** `quiz_completed`, broken down by `tier`.
- **Most popular answers:** `quiz_answered`, broken down by `question`, then by `answer`.

## SEO

What's built in:

- **Sitemap** at `/sitemap.xml`, covering every page in every live language (draft previews are never listed). Each page is linked to its translation (hreflang), so Google shows English searchers the English page and Portuguese searchers the Portuguese one.
- **robots.txt**, pointing search engines to the sitemap.
- **RSS feeds** at `/rss.xml`, `/pt/rss.xml` and `/es/rss.xml`, so feed readers and search engines pick up new chapters quickly.
- **Structured data (schema.org):**
  - The home page describes the book, with its Portuguese translation and you as the author (linked to your Instagram).
  - Each chapter is described as a chapter of that book, with its publish and update dates, word count, PDF, and breadcrumbs.
- **A share image for every chapter** (`/og/<lang>/<chapter>.png`), showing that chapter's title. These are built on each deploy, so links shared in WhatsApp, Instagram DMs, and iMessage show the chapter.
- **Titles, descriptions, canonical URLs, and per-language link previews** on every page. A chapter's description is its excerpt.
- **Kept out of search results:**
  - The offline and 404 pages.
  - Raw PDFs, so searchers land on the chapter pages, which are mobile-friendly and tracked.
  - Netlify deploy previews and branch deploys, so test copies don't compete with the real site.

**After the first deploy:**

1. **Google Search Console:** add your site, verify it (on Netlify, the DNS or HTML-file method is easiest), then go to *Sitemaps* and submit `sitemap.xml`. This is the biggest single step for getting indexed quickly.
2. **Bing Webmaster Tools:** you can import your site straight from Search Console. Bing also powers DuckDuckGo and ChatGPT search.
3. **Custom domain:** if you add one in Netlify, it's used automatically for canonical URLs, the sitemap, and share images, because Netlify sets the `URL` variable. To force a different address, set `SITE_URL` in Netlify's environment variables.
4. **Instagram bio:** link to the site from your Instagram bio and posts. Links from a real profile help search engines trust a new site.

New chapters are added to the sitemap and RSS feeds automatically on each release.

## How the PWA works

- `public/manifest.webmanifest` holds the app name, icons, and colors.
- `src/pages/sw.js.ts` builds `/sw.js` on each deploy. Pages load network-first, so readers always get the newest text, with cached copies used when offline. Build assets are cache-first. PDFs are cached after the first open so they work offline. Draft previews (`/preview/`) are skipped entirely and always load from the network.
- "Get the app" shows the native install prompt on Android/Chrome and step-by-step instructions on iPhone Safari.
