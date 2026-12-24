# Application architecture

## Frontend

The website is intentionally built without a frontend framework. The document shell in `frontend/index.html` includes independent HTML partials at build time. Each route retains the same DOM IDs and browser URL. Public paths are not coupled to the source directory names.

| File or directory | Responsibility |
| --- | --- |
| `partials/home.html` | Main poster, About Utkansh, Mega Nights and ticker |
| `partials/mandala-portal.html` | Detailed inline SVG for the entrance |
| `partials/events.html` | Event category selection and listings |
| `partials/mega-star.html` | Artist pages, mystery experience and DJ Nights |
| `styles/style.css` | Base typography and layout |
| `styles/poster.css` | Heritage poster and responsive hero |
| `styles/home-sections.css` | Opaque scroll animation covers |
| `styles/chapter-transitions.css` | Chapter scenes |
| `scripts/app.js` | Basic UI and interactions |
| `scripts/motion.js` | Route navigation and motion lifecycle |
| `scripts/history.js` | Scroll and per-entry navigation restoration |
| `scripts/chapters.js` | SVG animation scene factories |
| `scripts/home-sections.js` | Bidirectional section-animation controller |
| `scripts/portal.js` | Event browsing, filtering and club portal UI |

Keep the order of linked styles and scripts: later style files intentionally override earlier theme rules. The original styles are retained to avoid visual regressions; consolidate them separately with visual testing if needed.

## Backend

`backend/worker.js` provides both static assets/deep links and JSON API routes.

| Route | Purpose |
| --- | --- |
| GET /api/session | Visitor or signed-in role |
| GET /api/events | Public published events |
| GET/POST/DELETE /api/members | Admin club assignment |
| GET/POST /api/manage/events | Admin/president event list and creation |
| PUT/DELETE /api/manage/events/:id | Event editing and removal, with club isolation |

The Worker relies on host-verified identity headers and the D1 `DB` binding. Mutations require the expected request marker and same-origin validation. Do not expose identity header handling to untrusted callers. The local preview removes these headers and uses an empty in-memory database.

## Database

Migrations are in `database/migrations/`. The Worker stores club memberships and published/draft events; the notifications migration also defines a table for future subscription handling. Existing migration identifiers and SQL are retained.

## Build

`npm run build` assembles HTML partials in their original order and embeds the frontend resources into the Worker entry point. The build retains existing public URLs and the Sites hosting manifest. A generated bundle is never committed.
