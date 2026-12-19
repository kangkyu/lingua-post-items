# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Translaticism (formerly Lingua Post; the repo and Firebase project keep the old names) is a site where people translate sentences they love and nitpick each other's translations. Built with React frontend and Node.js backend, using Google OAuth for authentication. Translations are written by people; the app has no machine translation.

## Development Commands

```bash
# Install dependencies (from root)
npm install

# Run frontend only (http://localhost:5173)
npm run dev

# Run both frontend and backend
npm run dev:all

# Run frontend and backend separately (recommended if dev:all fails)
npm run dev:frontend    # Terminal 1 - http://localhost:5173
npm run dev:backend     # Terminal 2 - http://localhost:3001

# Lint frontend
npm run lint

# Build for production
npm run build

# Run backend tests (Vitest + Supertest, uses .env.test)
cd backend && npm run test

# Run system tests (Playwright, real frontend + backend in a browser)
npm run test:system
npm run test:system -- nitpicking        # one file
npm run test:system -- --ui              # watch them run
```

System tests live in `e2e/`. They need a local PostgreSQL on port 5432 and, once, `cd e2e && npx playwright install chromium`. They start their own servers (ports 3977 and 5977) and **drop and recreate their database on every run**, so `e2e/support/env.js` refuses anything but a local database named `translaticism_test`; never loosen that check, since `backend/.env` is production. `E2E_DATABASE_URL` overrides the user, password or port.

### Database Commands

```bash
npm run db:push     # Push Prisma schema to database
npm run db:studio   # Open Prisma Studio GUI
```

## Architecture

**Monorepo structure** using npm workspaces with Turborepo:
- `frontend/` - React 19 + Vite + Tailwind CSS v4
- `backend/` - Node.js custom HTTP server with Prisma ORM

### Backend API Pattern

The backend uses a **raw Node.js HTTP server** (not Express). **Every route is listed in `backend/routes.js`**, as a path and the handler file for it; `backend/lib/router.js` matches requests against that list and nothing else is reachable. To add a route, write the handler and add a line there:
- `['/works', works]` from `backend/works/index.js` → `/works`
- `['/works/:id', work]` from `backend/works/[id].js` → `/works/:id`, with the `:id` part in `req.query.id`
- The first match wins, so a fixed path goes before a `:name` one beside it (`/bookmarks/check-translation` before `/bookmarks/:id`)

Routes are imported once when the server starts; `npm run dev` in `backend/` restarts it on changes.

Each route file exports a default async handler: `export default async function handler(req, res)`. The `res` object uses raw Node.js methods (`res.writeHead(status, headers)`, `res.end(JSON.stringify(data))`), not Express helpers. CORS is handled automatically by the server. Query params are in `req.query`, parsed JSON body in `req.body`.

### Backend Auth Pattern

Protected routes call `authenticateUser(req)` from `backend/auth/middleware.js` at the start of the handler. This validates a JWT from the `Authorization: Bearer <token>` header. Pattern:

```js
const authResult = await authenticateUser(req);
if (authResult.error) {
  res.writeHead(authResult.status, { 'Content-Type': 'application/json' });
  return res.end(JSON.stringify({ error: authResult.error }));
}
const user = authResult.user;
```

### The Nitpick Loop

Modelled on early Exercism, with favourite sentences instead of code: add a sentence (`/share`, own translation optional) → translate it → others nitpick the wording → post a better version.

- `/translations/:id` is **one person's translation**, with its versions and nitpicks -- a page per translation, not per original. The id names a version; other people's translations are only linked to
- `/` is the landing page for visitors; signed-in users are sent to `/translations`
- `/translations` lists those translations (`GET /sentences`); `/sentences/:id` is where you write your own translation of a sentence
- **🚀 Random translation** (`RandomTranslationButton`, on every translation page, the list and the landing page) opens a translation at random, always its newest version: one id is picked from all translation ids, then moved on to the newest version of it (`GET /translations/random`, optionally `?targetLanguage=`)
- `/notifications` (the bell in the header) lists nitpicks on your translations, replies where you nitpicked, and new versions posted after your nitpick. Nothing is stored for them: `backend/lib/notifications.js` reads them from comments and translations, and only `User.notificationsSeenAt` decides which are new

### Moderation

- People delete their own translations (`DELETE /translations/:id` removes every version of it) and nitpicks.
- Anyone signed in can report someone else's translation or nitpick (`POST /reports`); a `Report` is deleted along with what it reports.
- **Admins** are the user ids in `ADMIN_USER_IDS` (`backend/lib/admins.js`). They can delete any translation, nitpick or sentence (`DELETE /sentences/:id`), and review reports at `/admin/reports`. The frontend learns `isAdmin` at sign-in, but only the backend's check counts.
- `/privacy` and `/terms` are in `frontend/src/pages/Policies.jsx`. Update them, and their effective date, when what the app collects or shows changes.

### Frontend Structure

- **Routing**: React Router v7 in `App.jsx`
- **State Management**: React Context for auth (`contexts/AuthContext.jsx`), session in localStorage
- **API calls**: `lib/api.js` - native `fetch()` client with `VITE_API_ROOT_URL` base URL. Service modules: `sentenceService`, `translationService`, `workService`, `passageService`, `bookmarkService`, `commentService`, `profileService`, `userService`
- **Path alias**: `@` → `./src` (configured in `vite.config.js`)
- **Auth flow**: Google OAuth → backend validates token → returns JWT → stored in localStorage

### Database Schema (Prisma)

Core models: `User`, `Session`, `Work`, `Passage`, `Translation`, `Bookmark`, `Comment`, `Report`

The source text is separate from the translations of it:

- **`Work`** — one source text in its original language. Unique on `(title, language)`, so the same title in two languages is two works.
- **`Passage`** — one sentence/paragraph of a Work, in the original language, ordered by `position` (unique per work), with optional `chapter`, `pageNumber`, `context`. **A passage can have zero translations** — that is how an untranslated chapter is represented.
- **`Translation`** — one person's rendering of one Passage (`text`, `targetLanguage`, `translatorId`). Several translations of the same passage and language are expected, not a conflict; that is the comparison the translations list shows.
- `Bookmark` and `Comment` point at a Translation. Composite unique on bookmarks: `(userId, translationId)`.
- **Versions are derived, not stored.** The same translator translating the same passage into the same language again is a new version of their rendering. `backend/lib/versions.js` groups them into threads; lists show only the latest version, `/translations/:id` has them all.
- **A nitpick is a `Comment` by someone other than the translator.** One aimed at particular words stores them as a leading `> quoted words` line in the text (`frontend/src/lib/nits.js`).
- **Never show a user's `email` to anyone else**: it comes from Google and identifies a real person. Sign-in asks Google only for the email address (scopes `openid email`); names and photos are never requested or stored. Other people see `nickname`, which is random at first sign-in (`findOrCreateUser` in `backend/lib/accounts.js`) and unique ignoring case. Load users for display with `publicUserSelect` and name them with `publicName` (`backend/lib/public-user.js`).
- Cascade deletes on all foreign keys.
- Prisma client is a singleton via `backend/lib/prisma.js` (uses `globalThis` to prevent multiple instances in dev)

Routes returning translations use `translationInclude` / `serializeTranslation` from `backend/lib/serialize.js`, which flattens Work + Passage + Translation into one object (`originalText`, `translatedText`, `sourceName`, `sourceLanguage`, plus `passageId`/`workId`). Group translations by `passageId`, never by comparing `originalText` strings.

**Migration history is not a source of truth.** The schema was evolved with `prisma db push`, so `prisma/migrations/20250723082325_init` does not describe the live database (it has TEXT ids, camelCase columns and a `books` table; production has SERIAL ids, snake_case and a `comments` table). A fresh environment cannot be built by replaying these migrations.

## Environment Variables

**Frontend** (`frontend/.env`):
- `VITE_GOOGLE_CLIENT_ID` - Google OAuth client ID
- `VITE_API_ROOT_URL` - Backend URL (http://localhost:3001 for dev)

**Backend** (`backend/.env`):
- `DATABASE_URL` - PostgreSQL connection string (Supabase)
- `DIRECT_URL` - Direct DB connection for migrations
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` - OAuth credentials
- `JWT_SECRET` - Signs session JWT tokens
- `ADMIN_USER_IDS` - Comma-separated user ids of admins (in production, set in `apphosting.yaml`)

## Deployment

Only the backend deploys automatically. GitHub Actions (`.github/workflows/ci.yml`) runs checks only (install, `prisma validate`, lint, backend tests, frontend build, and system tests against a throwaway Postgres container) on PRs and pushes to `master`; it deploys nothing and has no production credentials on purpose.

- **Backend**: Firebase App Hosting (`apphosting.yaml`), backend id `lingua-stagify-backend`. Deploys on push to `master` — runs `prisma generate`, then `prisma migrate deploy`, then `node server.js`. Pending migrations are applied to the production database on every deploy.
- **Frontend**: Firebase Hosting (SPA rewrite to `/index.html`). **Manual** — a push does nothing. Deploy with:
  ```bash
  cd frontend && npm run build && cd ..
  firebase deploy --only hosting
  ```
  A frontend change merged to `master` is not live until this is run.
