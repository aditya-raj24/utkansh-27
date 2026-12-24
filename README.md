# Utkansh ’27 — Colours to Culture

Techno-cultural festival website for Dr. B. R. Ambedkar National Institute of Technology, Jalandhar (05–07 March 2027).

This is the source baseline for the currently published website: <https://utkansh-2027-afterglow.piledsole256.chatgpt.site/>. Application source was exported from published Sites version 24 (source commit `2959b0b85156ca907df1b33b7b63ae8c3d04a91d`). The festival programme, lineup and other pending details require official approval.

## Requirements

- Git
- Node.js 22.13+ (Node.js 24 recommended; the test suite uses built-in `node:sqlite`)
- A Cloudflare Worker-compatible host with a D1 database for the backend

No npm packages are required by the existing build and test scripts.

## Build and test locally

Clone the private repository using your authorized GitHub account:

```bash
git clone https://github.com/aditya-raj24/utkansh-27.git
cd utkansh-27
node scripts/build.mjs
node scripts/test.mjs
```

The build bundles the frontend assets and Worker handler into `dist/server/index.js`, and copies the Sites deployment manifest to `dist/.openai/hosting.json`. The tests use an isolated in-memory SQLite database and exercise routing, assets, event authorization, navigation and animation behavior.

For a visual-only local preview, serve `web/` on localhost using a static server. For example, with Python installed:

```bash
python -m http.server 8000 --directory web
```

Open <http://localhost:8000/>. Static hosting does not provide the Worker backend, D1, authentication, or direct deep-link routing; use a properly configured Worker-compatible development environment for full end-to-end testing.

## Project structure

| Path | Purpose |
| --- | --- |
| `web/index.html` | Page markup and festival content |
| `web/*.css` | Theme, responsive styles, cards, and transitions |
| `web/*.js` | Navigation, history, animations, and event portal UI |
| `web/assets/` | Images, logos, local fonts, and existing audio |
| `worker/index.js` | Cloudflare Worker request handler and event management API |
| `drizzle/` | Database migrations and migration journal |
| `scripts/build.mjs` | Node-based Worker and asset build |
| `scripts/test.mjs` | Automated regression tests |
| `.openai/hosting.json` | Existing ChatGPT Sites project identity and bindings |

## Deployment and security

The deployed version uses ChatGPT Sites, a Cloudflare Worker-compatible runtime, a D1 binding named `DB`, and the host's authenticated identity headers. For a new database, apply the SQL migrations in `drizzle/` in numeric order (use the migration tooling of the target host; statements are separated by SQL comments).

Set `FEST_ADMIN_EMAIL` through the host's runtime secret/environment configuration, not in Git. The project relies on a trusted hosting authentication layer providing `oai-authenticated-user-id` and `oai-authenticated-user-email`. If moving to the college's infrastructure or another host, **implement and verify a trusted authentication gateway that strips caller-supplied identity headers and supplies its own verified identity before exposing the portal APIs**. Simply hosting the Worker publicly with those headers accepted from arbitrary clients is unsafe.

Database contents, user records, runtime secrets, and Git credentials are not exported. The database schema is included. The existing Sites project identifier is configuration, not a credential. GitHub pushes alone do not deploy the current ChatGPT Site or college domain; deployment is a separate, approved step.

Existing photos, college/sponsor marks, fonts and audio are retained from the current website source. Confirm the rights and permissions for each asset before making the repository or a college deployment public. Past artists and sponsor imagery are not confirmations of the 2027 programme.

## Team workflow

- `main` is the stable base/production source. The initial import is the only planned direct push to it.
- Start each independent change from the latest `main` and use a descriptive branch, e.g. `feature/event-registration`, `feature/home-animation`, or `fix/mobile-layout`.

```bash
git switch main
git pull --ff-only origin main
git switch -c feature/your-change
# Make and test changes.
node scripts/build.mjs
node scripts/test.mjs
git add .
git commit -m "Describe your change"
git push -u origin feature/your-change
```

- Open a pull request from your branch into `main`.
- Before merging, fetch the latest main changes (`git fetch origin`, then `git merge origin/main` on the feature branch), resolve conflicts, re-run tests, and manually check the preview.
- An absence of merge conflicts does not guarantee a working application. The project lead reviews the code and preview, then explicitly approves merging. Do not force-push shared branches or merge unapproved changes.
- Deploy the approved version separately. Delete the feature branch after its approved merge if no longer needed.
- Recommend protecting `main` with required pull requests and review, subject to GitHub plan and repository permissions. The README documents the workflow; it is not branch protection itself.

