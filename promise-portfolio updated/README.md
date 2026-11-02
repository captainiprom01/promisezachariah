# Promise Captain Zachariah — Portfolio (multi-page, static)

Pages: index, about, services, projects (works), contact, 404.
`js/bot.js` = 3D header bot (three.js from cdnjs), `js/main.js` = animations, filters, modal, tour.

## Run locally
    npx serve .        # or: python3 -m http.server 8000

## Contact form (Vercel serverless function: api/contact.js)
It emails you through Resend (free tier, https://resend.com). In Vercel -> Project -> Settings -> Environment Variables add:
- `RESEND_API_KEY` (required) — from your Resend dashboard
- `CONTACT_TO` (optional) — defaults to promisecaptainzachariah@gmail.com
- `CONTACT_FROM` (optional) — e.g. `Portfolio <hello@yourdomain.com>` once you verify a domain in Resend.
  Until then Resend only lets `onboarding@resend.dev` send, and only to the email you signed up to Resend with.
- `RECAPTCHA_SECRET` (optional) — also paste the *site* key into `RECAPTCHA_SITE_KEY` in build.py / the form markup.
Redeploy after adding variables. Test locally with `npx vercel dev`.

## Music player (api/music.js + js/music.js)
Bottom-left player: Mix (alternates ~90s of trending hits and ~90s of lo-fi), Trending, or Lo-fi. Visitors can skip, go back,
switch source and change volume. It plays official 30-second Apple Music previews (no API key needed). The Vercel function
caches for 1 hour, so the lists refresh hourly (the lo-fi search term also changes every hour); open tabs re-fetch hourly too.
Browsers block sound until a visitor taps play, so it can never autoplay. The single-file artifact preview does not include it.

## Deploy (Vercel)
Import the folder / run `vercel` — no build step, output directory is the root.

## After you have a domain
Add `<link rel="canonical">` and make `og:image` / `twitter:image` absolute URLs
(e.g. https://yourdomain.com/assets/cip-photo.jpg), and add a sitemap.xml.

## Visual experience layer (v7)
- `js/hero3d.js` — interactive 3D hero (wireframe core, orbit rings, technology nodes, particles). Pure canvas 3D, no WebGL, pauses off-screen, static frame under reduced motion.
- `js/experience.js` — sliding nav indicator, section rail, word reveals, pinned horizontal project story (desktop), editorial grid, skills constellation, command center (live GitHub), developer terminal (Ctrl + ` or the ›_ button), Konami easter egg.
- Design tokens are CSS variables at the top of `css/style.css` and the `v7` block: colour, motion (`--ease-out`, `--ease-io`, `--dur-*`), spacing (`--s-1…7`), radius.
- Breakpoints: 640 phone · 860 burger nav · 1000 tablet (no pinned scroll) · 1100 (no section rail).
- Desktop uses hover/tilt/cursor ring; phones use tap targets, chips and swipe instead (nothing essential depends on hover).
