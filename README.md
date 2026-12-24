# Utkansh ’27 — Colours to Culture

Website project for the NIT Jalandhar techno-cultural festival, 05–07 March 2027. This repository contains the festival website, event management API, database migrations and tests. Festival programmes, artist announcements and partnerships are subject to official approval.

[Current published site](https://utkansh-2027-afterglow.piledsole256.chatgpt.site/)

## Getting started

Requirements: Git and Node.js 22.13 or newer (Node.js 24 recommended). The project uses built-in Node APIs, so no third-party npm dependencies are required.

```bash
git clone https://github.com/aditya-raj24/utkansh-27.git
cd utkansh-27
npm run dev
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). The preview builds the Worker, serves every public route, and uses a disposable in-memory SQLite database. It stays on localhost; no real sign-in or admin identity is available. Stop it with Ctrl+C, then restart after edits.

To build or run the regression suite:

```bash
npm run build
npm test
```

Build output is written to `dist/` and excluded from Git. Tests cover the event API, roles, published/draft visibility, page routing, assets, animation lifecycle, history restoration and responsive-motion behavior.

## Repository structure

```text
utkansh-27/
├── frontend/
│   ├── index.html          # Document shell and section includes
│   ├── partials/           # Home, events, proshows, stay, team, shared UI
│   ├── styles/             # Site styling and animations
│   ├── scripts/            # Navigation, events, motion and history
│   └── assets/             # Images, logos, fonts and existing audio
├── backend/
│   └── worker.js           # HTTP request handler and festival API
├── database/
│   └── migrations/        # Versioned SQL and migration journal
├── scripts/
│   ├── build.mjs           # Assemble HTML and bundle the Worker
│   └── preview.mjs         # Local public preview server
├── tests/
│   └── regression.test.mjs
├── docs/
│   └── architecture.md
├── .openai/
│   └── hosting.json        # Existing Sites hosting configuration
├── CONTRIBUTING.md
└── package.json
```

The build assembles the HTML partials and preserves the original public asset URLs (for example, `/motion.js`, `/style.css`, and `/assets/...`). Change the relevant partial, not generated HTML in `dist/`. See [architecture notes](docs/architecture.md) for the request flow, auth assumptions and responsibilities of each file.

## Team workflow

`main` contains the stable base code. Each teammate works in a dedicated feature or fix branch from the latest main, tests their changes, opens a pull request and waits for the project lead's approval. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Production configuration

The current deployment uses a Cloudflare Worker-compatible runtime through ChatGPT Sites, a D1 binding named `DB`, and a trusted hosting authentication layer. Apply the database migrations in numeric order. Configure `FEST_ADMIN_EMAIL` through runtime environment/secrets, never commit it.

If migrating to the college domain or another host, configure a trusted authentication gateway that strips caller-provided identity headers and supplies its own verified identity. Do not expose the management API on an unauthenticated Worker that trusts arbitrary `oai-authenticated-user-id` and `oai-authenticated-user-email` headers.

GitHub pushes do not automatically deploy the live website. Deployment is a separate, approved action. Database records, user data, runtime secrets and Git credentials are not included. Confirm redistribution rights for existing photos, college and sponsor logos, fonts and audio before publishing the repository or deploying publicly.
