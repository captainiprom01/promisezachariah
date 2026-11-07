# Promise Captain Zachariah — interactive portfolio

An immersive, multi-page portfolio with a real backend: project and case-study
content, an enquiry system, consent-based aggregate analytics, a portfolio
assistant and a private owner dashboard.

Promise's verified identity, projects and status labels are preserved. Nothing
in the content model invents clients, metrics, qualifications or testimonials.

## Stack

- **Front end** — semantic HTML, a custom CSS design system and vanilla ES
  modules/scripts (no build step). Three.js r160 is vendored locally for the
  hero scene, with a canvas fallback when WebGL is unavailable.
- **Backend** — Node.js 22, Express 4 and PostgreSQL (`pg`).
- **Database** — PostgreSQL 16. Schema is created on boot; projects are seeded
  from `data/portfolio.json`.
- **External services** — optional OpenAI-compatible LLM for ASK PROMISE,
  optional Resend for enquiry notifications, optional Google reCAPTCHA,
  public GitHub API for the Command Center.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Hero, about + journey, skills constellation, services, selected work, Command Center, process, case-study teasers, contact CTA |
| `/projects.html` | Searchable/filterable project index |
| `/project.html?id=…` | Project detail + full case study, gallery, links, status |
| `/case-studies.html` | Case-study index |
| `/playground.html` | Five isolated simulated demos |
| `/about.html`, `/services.html` | Standalone deep-dive pages |
| `/contact.html` | Enquiry form, digital business card, QR + vCard |
| `/admin.html` | Owner dashboard (protected) |
| `/privacy.html`, `/404.html`, `/sitemap.xml`, `/robots.txt` | Privacy, error and SEO |

## Run locally

Docker Compose (development):

```bash
docker compose -f docker-compose.base44.yml up -d --build
```

Or directly with Node and an existing PostgreSQL database:

```bash
npm ci
DATABASE_URL=postgres://user:pass@host:5432/portfolio PORT=3000 npm start
```

The schema is migrated and content seeded at startup, idempotently.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `ADMIN_PASSWORD` | for admin | Enables `/admin.html` sign-in. Without it the login returns 503. |
| `OPENAI_API_KEY` | optional | Enables conversational ASK PROMISE answers |
| `OPENAI_BASE_URL` | optional | OpenAI-compatible endpoint (default `https://api.openai.com/v1`) |
| `OPENAI_MODEL` | optional | Model name (default `gpt-4o-mini`) |
| `RESEND_API_KEY` | optional | Emails a notification for each enquiry |
| `CONTACT_TO`, `CONTACT_FROM` | optional | Override enquiry email addresses |
| `RECAPTCHA_SECRET`, `RECAPTCHA_SITE_KEY` | optional | reCAPTCHA v2 on the enquiry form (both needed) |
| `GITHUB_TOKEN`, `GITHUB_USERNAME` | optional | Higher GitHub rate limit / alternate profile |
| `PORT` | optional | Default `3000` |
| `NODE_ENV` | optional | `production` enables long-lived static-asset caching |

Secrets never belong in the repository or in Compose `environment:`. Base44
delivers them at `/run/base44/app.env`; the Compose service loads that file last
so the dashboard value always wins.

## Database schema

- `projects` — id, title, kicker, description, problem, solution, role, tech[],
  categories[], status, status_note, image, gallery (jsonb), links[],
  playground, featured, year, origin (`seed`/`custom`), sort, timestamps.
- `enquiries` — id, name, email, company, category, budget, timeline,
  contact_method, message, status (`new`/`read`/`replied`/`archived`), created_at.
- `analytics_events` — event, path, section, project_id, referrer, created_at.
  **No IP address, user agent or personal identifier is stored.**
- `admin_sessions` — SHA-256 hash of the session token, created/expiry (8 h).

Seeded projects are upserted on boot only while their `origin` is `seed`, so
admin-created or edited projects are not overwritten.

## API

Public: `/api/health`, `/api/projects`, `/api/projects/:id`, `/api/knowledge`,
`/api/config`, `/api/github`, `/api/vcard`, `/api/analytics/summary`,
`POST /api/analytics/event`, `POST /api/enquiries`, `POST /api/assistant`.

Admin (HttpOnly `pz_admin` cookie): `/api/admin/login`, `/api/admin/logout`,
`/api/admin/session`, `/api/admin/enquiries` (GET/PATCH/DELETE),
`/api/admin/projects` (GET/POST/PUT/DELETE), `/api/admin/analytics`.

Security: input length/format validation, honeypot field, per-IP rate limits,
same-origin checks on mutating routes, timing-safe password comparison,
parameterised SQL, no admin credential exposure, CSP and security headers.

## Content updates

- The canonical verified content lives in `data/portfolio.json`. It seeds the
  database and grounds the assistant.
- Day-to-day edits can be made in `/admin.html` (projects, enquiry statuses,
  analytics). Seeded rows return on the next boot if deleted.
- Add a project image under `assets/` and reference its path.

## Deployment

This version needs a Node server and PostgreSQL. It is **not** a static-only
build.

1. Create a managed PostgreSQL database (Neon, Supabase, Railway, Render).
2. Deploy the repository root `promise-portfolio/` to a Node host (Render,
   Railway, Fly.io or a VPS).
3. Build command: `npm ci --omit=dev`; start command: `npm start`;
   set `NODE_ENV=production`, `DATABASE_URL` and `ADMIN_PASSWORD`
   (plus any optional keys) in the host's environment settings.
4. Health check: `/api/health`.
5. Point the domain at the host and update the canonical/OG URLs, sitemap and
   `robots.txt` if the domain changes.

The previous deployment target was Vercel with two serverless functions. Vercel
can still serve the front end, but the Express API and PostgreSQL need a Node
host (or a refactor of `server/index.js` into Vercel functions backed by a
managed database). `vercel.json` remains for the legacy static configuration.

## Verification performed

- Home renders with the live Three.js scene and a canvas fallback path;
  project/service/skill/timeline content is populated from the API.
- Constellation node selection updates the detail panel; service cards open
  capability overlays.
- Projects: 11 loaded, fintech filter returns TrustPay + Seepoint, search
  “kinvo” returns KinvoHub.
- Project detail: KinvoHub live status, 9 case-study sections, working links.
- Case studies: 5 entries.
- Playground: SmartTank critical alert at 12%; POS cart + VAT + receipt;
  Seepoint transfer updates balance/history; KinvoHub task progress and demo
  assistant; Duka search/add/checkout.
- Contact: enquiry saved with reference #0001 (test record removed), QR and
  vCard present.
- Assistant: answers from verified knowledge in knowledge mode (no LLM key).
- Terminal: `projects` returns real project data; theme toggle and mobile menu
  work, with no horizontal overflow at 390 px.
- Admin API rejects unauthenticated requests; login is disabled until
  `ADMIN_PASSWORD` is set.

Not automatically verified: the LLM answer path and Resend email notification
(no credentials in the sandbox), and authenticated admin CRUD screens (requires
the owner's password).

## Notes

- Legacy files (`css/style.css`, `js/main.js`, `js/experience.js`,
  `js/hero3d.js`, `js/music.js`, `js/bot.js`, `api/contact.js`, `api/music.js`)
  are retained from the previous static site but are no longer referenced by
  the new pages.
- Playgrounds are intentionally isolated simulations. They never connect to
  real banking, payment or sensor systems.
