# Utkansh ’27 — Colours to Culture

Website for the annual techno-cultural festival of NIT Jalandhar, planned for 5–7 March 2027.

## Getting started

Install Git and Node.js 22.13 or newer. Node.js 24 is recommended. The current implementation uses native HTML, CSS, JavaScript and Node.js with built-in SQLite, so no external npm packages are needed.

```bash
git clone https://github.com/aditya-raj24/utkansh-27.git
cd utkansh-27
npm run dev
```

Open http://127.0.0.1:8000. Stop the server with Ctrl+C and restart it after source changes.

```bash
npm run build    # assemble frontend/dist
npm test         # build and run regression tests
npm run preview  # serve an existing build
```

## Folder structure

```text
utkansh-27/
├── frontend/
│   ├── public/
│   │   └── assets/
│   ├── src/
│   │   ├── partials/       # page sections
│   │   ├── scripts/        # user interactions and navigation
│   │   └── styles/         # visual design and animations
│   ├── index.html
│   ├── package.json
│   └── build.mjs
├── backend/
│   ├── app.js             # festival API and route handling
│   ├── database.js        # local database adapter
│   └── server.js          # local HTTP server
├── database/
│   └── migrations/
├── tests/
│   └── regression.test.mjs
├── docs/
│   └── architecture.md
├── CONTRIBUTING.md
└── package.json
```

The frontend follows a conventional `src/` and `public/` layout. It retains the existing vanilla JavaScript build rather than introducing a new framework or bundler. Generated files live in `frontend/dist/` and are ignored by Git.

## Current functionality

- Festival pages, event categories, heritage transitions, navigation history, and responsive styling.
- Published event listings and role-based event management API.
- Database migrations and local test/preview fixtures.

Club account sign-in, persistent production database configuration, registration and other pending festival services can be integrated as backend features when their requirements are finalized. Local development intentionally uses a temporary database and anonymous visitors. The management API remains inaccessible to unauthenticated visitors, and automated tests exercise it with verified test identities.

The frontend's artist, sponsor and event announcements remain subject to official confirmation. Confirm the rights to existing event imagery, college and sponsor logos, fonts and audio before publishing or redistributing them.

## Team workflow

Create a separate feature branch from the latest `main`, test changes, and open a pull request. Merge only after project lead approval. See [CONTRIBUTING.md](CONTRIBUTING.md).

Deployment is a separate step; a repository push does not publish the website.
