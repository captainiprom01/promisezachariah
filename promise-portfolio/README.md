# Promise Captain Zachariah — interactive portfolio

An immersive, multi-page portfolio with a real backend: project and case-study
content, an enquiry system, consent-based aggregate analytics, a portfolio
assistant and a private owner dashboard.

Promise's verified identity, projects and status labels are preserved. Nothing
in the content model invents clients, metrics, qualifications or testimonials.

## Stack

- **Front end** — semantic HTML, a custom CSS design system and vanilla
  JavaScript (no build step). The hero scene is a dependency-free 2D canvas
  renderer; the navigation bot keeps an accessible PZ text fallback when an
  optional WebGL renderer is not bundled.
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

### PostgreSQL integration test

With a running PostgreSQL database and an admin password configured, run the
repeatable end-to-end persistence check with:

```bash
DATABASE_URL=postgres://user:pass@host:5432/portfolio \
DATABASE_SSL=false \
ADMIN_PASSWORD=your-test-password \
PORT=3045 npm start

BASE_URL=http://127.0.0.1:3045 \
TEST_ADMIN_PASSWORD=your-test-password \
npm run test:integration
```

The suite verifies PostgreSQL health, seed migration, admin authentication and
session persistence, project create/read/update/delete, enquiry persistence and
status changes, analytics persistence, and logout invalidation. It uses a
temporary test project and enquiry and removes both when the run succeeds.

For a front-end/API smoke test without PostgreSQL, omit `DATABASE_URL`. The
server starts in an explicit in-memory development mode; enquiries and admin
changes are discarded when the process stops. The health endpoint reports
this as `mode: "memory-development"`.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | production/persistent mode | PostgreSQL connection string; omit only for the non-persistent development fallback |
| `ADMIN_PASSWORD` | for admin | Enables `/admin.html` sign-in. Without it the login returns 503. |
| `LLM_API_KEY` or `OPENAI_API_KEY` | optional | Enables conversational ASK PROMISE answers; `LLM_*` takes precedence |
| `LLM_BASE_URL` or `OPENAI_BASE_URL` | optional | OpenAI-compatible endpoint; default `https://api.openai.com/v1` |
| `LLM_MODEL` or `OPENAI_MODEL` | optional | Model name; default `gpt-4o-mini` |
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

Vercel can still serve the front end and the repository now includes compatible
serverless fallbacks for the public knowledge, projects, config, GitHub, vCard
and enquiry routes under `api/`. Those fallbacks use the verified JSON content
and the existing Resend handler; they do not provide PostgreSQL-backed admin,
analytics or durable enquiry storage. The full API and owner dashboard still
require the Express/PostgreSQL deployment described above. `vercel.json` remains
for the legacy static configuration.

## Verification performed

Source and terminal checks completed during the audit:

- All JavaScript files pass `node --check`; `git diff --check` passes.
- The Express server starts without PostgreSQL in explicit
  `memory-development` mode; `/api/health` reports `db: false` and that mode.
- A real PostgreSQL 16.15 connection was tested locally: `/api/health` reports
  `db: true` and `mode: "postgres"`; 13 projects seed successfully; the
  authenticated project, enquiry, analytics and session workflows pass through
  `npm run test:integration`.
- HTTP 200 checks pass for `/`, `/about`, `/projects`, the KinvoHub project
  route, `/api/knowledge`, `/api/projects`, `/manus-routes.json`, and the
  restored CSS/JavaScript assets. `.html` routes redirect to clean URLs.
- Invalid enquiry input returns structured validation errors; the knowledge
  assistant returns grounded content; the vCard endpoint returns a valid
  downloadable vCard; unauthenticated admin API requests return HTTP 401.
- Clean public routes, API fallbacks, canonical/OG metadata, sitemap/robots
  consistency, the static portfolio QR asset and changed script cache versions
  pass source and local HTTP smoke checks.
- The canonical portfolio data contains 13 projects and 5 case studies; source
  inspection covers the interactive project filters, playground simulations,
  theme/menu handlers, form behavior, and responsive CSS rules.

Browser screenshots, console logs, and production PostgreSQL deployment were not
verified by this command-line integration test. Visual behavior at small mobile,
larger mobile, tablet, laptop, desktop, and wide widths is covered by source-
level responsive rules but remains recommended for a final browser pass.

Not automatically verified: the LLM answer path, Resend email notification,
reCAPTCHA verification, production database credentials/hosting, and browser
interaction with the authenticated admin screens. The local API-level admin
workflows are verified with a dedicated test password.

## Notes

- Legacy files (`css/style.css`, `js/main.js`, `js/experience.js`, `js/music.js`,
  `api/contact.js`, `api/music.js`) are retained from the previous static site.
  `js/hero3d.js` is retained as the source of the current dependency-free
  `js/hero.js` alias; `js/bot.js` is still used for its speech-bubble behavior.
- Playgrounds are intentionally isolated simulations. They never connect to
  real banking, payment or sensor systems.
