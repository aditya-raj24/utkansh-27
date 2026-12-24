# Architecture

## Frontend

The frontend follows a conventional `src/` and `public/` source layout. The HTML shell in `frontend/index.html` includes individual partials at build time. Public media is in `frontend/public/assets/`.

| File | Purpose |
| --- | --- |
| `src/partials/home.html` | Hero, About Utkansh, Mega Nights |
| `src/partials/events.html` | Cultural and technical event pages |
| `src/partials/mega-star.html` | Star Night, mystery artist and DJ Nights |
| `src/partials/mandala-portal.html` | Mandala portal SVG |
| `src/scripts/app.js` | Navbar and general page interactions |
| `src/scripts/motion.js` | Routing and animation lifecycle |
| `src/scripts/history.js` | Per-entry scroll restoration |
| `src/scripts/chapters.js` | Chapter animations |
| `src/scripts/home-sections.js` | Section animation lifecycle |
| `src/scripts/portal.js` | Event lists and club-management UI |
| `src/styles/` | Theme, layouts, animations and responsive styles |

The build assembles HTML and copies the frontend to `frontend/dist/`. Public asset URLs are preserved. Preserve the order of the linked style and script files because later styles intentionally override earlier rules.

## Backend

`backend/app.js` handles public routes, static files and JSON APIs. `backend/server.js` runs the local HTTP server, and `backend/database.js` initializes a temporary SQLite database from the existing migrations.

| Route | Purpose |
| --- | --- |
| GET /api/session | Current visitor or verified account role |
| GET /api/events | Published events |
| GET/POST/DELETE /api/members | Administrator club assignments |
| GET/POST /api/manage/events | Authorized event listing and creation |
| PUT/DELETE /api/manage/events/:id | Authorized editing and removal |

The role checks are retained. A future authentication integration must supply a trusted server-side `authenticate(request)` function that returns a verified `{ id, email }` or `null`. The app never treats request-provided identities as authenticated. Configure administrator email addresses through server-side environment or secrets, not the repository.

The local server has no authentication adapter and intentionally cannot authorize management operations. Tests inject verified test identities without enabling them on the public server. A production deployment requires the selected authentication provider and persistent database configuration.

## Database

The ordered SQL migrations in `database/migrations/` define club memberships, event records and a notification table reserved for future subscriptions. Preserve migration history; add new migrations for future schema changes. Do not commit database contents or private student records.
