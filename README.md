# Nizigen Rebuild

Nizigen Rebuild is a full-stack web app for managing content, discovery, social sharing, album assets, calendar planning, and personal profile pages. The frontend is built with Next.js, and the backend is a NestJS API with Prisma/PostgreSQL.

## Features

- Dashboard overview and quick navigation
- Content library by module
- External discovery sources
  - Bangumi
  - AniList
  - Steam
  - VNDB
  - IGDB
- Detail pages with progress, rating, and moments
- Calendar timeline and weekly planning views
- Circle timeline posts and public share links
- Album asset pipeline with folders, trash, restore, purge, and references
- Mine profile editing, public share page, favorites, and scope controls
- Settings pages for system and integration configuration
- Public share landing pages for circle posts

## Tech Stack

Frontend:
- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Zod

Backend:
- NestJS
- Prisma
- PostgreSQL
- class-validator / class-transformer

## Project Structure

- `src/` - Next.js frontend app, UI, modules, and client-side API wrappers
- `backend/` - NestJS backend, Prisma schema, migrations, and tests
- `public/` - Static assets used by the frontend
- `docs/` - Contracts, design docs, release notes, and implementation plans
- `tests/` - Frontend unit and Playwright E2E tests

## Routing Overview

Main app routes:
- `/dashboard`
- `/library`
- `/discover`
- `/calendar`
- `/circle`
- `/album`
- `/mine`
- `/settings`

Other notable routes:
- `/detail/[module]/[id]`
- `/edit/[module]/[id]`
- `/create/[module]`
- `/share/circle/[shareId]`
- `/mine/share`
- `/album/system/[module]/[itemId]`
- `/album/custom/[folderId]`
- `/album/trash`

## API Overview

Backend base URL:
- `http://127.0.0.1:4000/api/v1`

Auth:
- All non-public backend requests require `x-user-id: <string>`
- Public endpoints include:
  - `GET /health`
  - `GET /health/metrics`
  - `GET /share/circle/:shareId`

The frontend dev client injects a default dev user id unless configured otherwise.

## Configuration

### Frontend env

Create a `.env.local` at the repo root if needed:

```bash
BACKEND_BASE_URL=http://127.0.0.1:4000
BACKEND_DEV_USER_ID=test_user_a
USE_BACKEND_MAIN_PATH=true
```

Frontend env notes:
- `BACKEND_BASE_URL` - backend API base URL
- `BACKEND_DEV_USER_ID` - injected `x-user-id` for local development
- `USE_BACKEND_MAIN_PATH` - set to `false` only if you want to disable backend main-path usage

### Backend env

Create `backend/.env` or export variables in your shell:

```bash
PORT=4000
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/nizigen_backend
BANGUMI_API_BASE_URL=https://api.bgm.tv
BANGUMI_USER_AGENT=nizigen-web/1.0
ANILIST_API_BASE_URL=https://graphql.anilist.co
STEAM_STORE_BASE_URL=https://store.steampowered.com
STEAM_STORE_LANGUAGE=schinese
STEAM_STORE_COUNTRY_CODE=us
VNDB_API_BASE_URL=https://api.vndb.org/kana
IGDB_API_BASE_URL=https://api.igdb.com/v4
TWITCH_TOKEN_URL=https://id.twitch.tv/oauth2/token
LOCAL_PHOTOS_DIR=.local-photos
```

Optional backend envs:
- `BANGUMI_TIMEOUT_MS`
- `ANILIST_TIMEOUT_MS`
- `STEAM_TIMEOUT_MS`
- `VNDB_TIMEOUT_MS`
- `IGDB_TIMEOUT_MS`
- `BANGUMI_USER_AGENT`
- `BAIDU_APP_KEY`
- `BAIDU_SECRET_KEY`

## Local Data and Storage

- Uploaded local files are stored under `.local-photos/`
- Frontend storage proxy routes serve files via `/api/v1/storage/.../thumbnail`
- Circle/detail/mine upload flows write through the local file pipeline before creating album assets

## Getting Started

### 1. Install dependencies

```bash
npm install
cd backend
npm install
cd ..
```

### 2. Start PostgreSQL

Use Docker:

```bash
cd backend
docker compose up -d
```

This starts PostgreSQL on `127.0.0.1:55432` with:
- user: `postgres`
- password: `postgres`
- database: `nizigen_backend`

### 3. Prepare the database

Run Prisma migration and seed from the backend package:

```bash
cd backend
npm run prisma:generate
npm run prisma:migrate
npm run seed
```

### 4. Start the backend

```bash
cd backend
npm run dev
```

Default backend port: `4000`

### 5. Start the frontend

From the repo root:

```bash
npm run dev
```

Default frontend port: `3000`

## Common Commands

Frontend:

```bash
npm run dev
npm run build
npm run start
npm run typecheck:frontend
npm run test:frontend
npm run verify:frontend
```

Backend:

```bash
npm run dev:backend
npm run build:backend
npm run typecheck:backend
npm run test:backend:unit
npm run test:backend:integration
npm run test:backend:contract
npm run verify:backend
```

Other:

```bash
npm run opencli:install
npm run opencli:link
npm run opencli:list
```

## Development Notes

- The home route `/` redirects to `/dashboard`
- Frontend-to-backend API calls use `apiRequest()` from `src/lib/api/client.ts`
- Many write flows are intentionally server-side or action-based to keep auth and CORS handling simple
- Backend responses generally use `{ data: ... }` envelopes
- Read/write contracts are documented in `docs/api-contract.md`

## Main Modules

### Dashboard
- Overview home with summary cards and navigation

### Library
- Module-based content listing and item management

### Discover
- Browse and import from external sources
- Supports multiple adapters and source-specific search behavior

### Detail
- Item detail pages with progress, rating, and moments
- Supports local uploads for detail-related media

### Calendar
- Content scheduling and timeline views

### Circle
- Personal timeline posts with sharing and public projection

### Album
- Asset storage, folders, references, trash, restore, and purge

### Mine
- Profile editing
- Avatar upload and preview
- Favorites and taste summary
- Scope controls
- Public share page at `/mine/share`

### Settings
- App preferences, discovery sources, backup, cloud provider, and account sections

## Testing

- Frontend unit tests: Vitest
- Frontend E2E: Playwright
- Backend unit, integration, and contract tests: Node-based scripts in `backend/`

Useful checks:

```bash
npm run typecheck:frontend
npm run test:frontend
npm run typecheck:backend
npm run test:backend:unit
npm run test:backend:integration
npm run test:backend:contract
```

## Docs

Recommended docs:
- `docs/api-contract.md`
- `docs/api-ui-coverage-matrix.md`
- `docs/release/release-rollback-observability.md`
- `backend/docs/release-runbook.md`
- `IMPLEMENTATION_PLAN.md`
- `AGENTS.md`

## Notes

- The app is designed for local development with a separate frontend and backend process.
- Some features depend on external APIs and optional environment variables.
- If a source is unavailable, the UI may still render with degraded or empty-state behavior.
