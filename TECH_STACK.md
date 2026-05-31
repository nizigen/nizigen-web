# Nizigen Tech Stack

Date: 2026-05-31
Status: Active baseline from package manifests

## 1. Frontend

| Area | Package | Version |
|---|---|---|
| Framework | `next` | `16.0.1` |
| UI runtime | `react` | `19.2.0` |
| DOM runtime | `react-dom` | `19.2.0` |
| Validation | `zod` | `^4.4.3` |
| Chinese font asset | `@fontsource/noto-sans-sc` | `^5.2.9` |
| Styling | `tailwindcss` | `^3.4.17` |
| PostCSS | `postcss` | `^8.5.6` |
| Autoprefixer | `autoprefixer` | `^10.4.21` |
| TypeScript | `typescript` | `^5.9.2` |
| Unit tests | `vitest` | `^4.1.5` |
| E2E tests | `@playwright/test` | `^1.59.1` |

## 2. Backend

| Area | Package | Version |
|---|---|---|
| Framework | `@nestjs/common` | `^11.1.8` |
| Runtime core | `@nestjs/core` | `^11.1.8` |
| HTTP platform | `@nestjs/platform-express` | `^11.1.8` |
| ORM client | `@prisma/client` | `^6.8.2` |
| ORM tooling | `prisma` | `^6.8.2` |
| Validation | `class-validator` | `^0.14.2` |
| Transform | `class-transformer` | `^0.5.1` |
| Env loading | `dotenv` | `^17.4.2` |
| Metadata | `reflect-metadata` | `^0.2.2` |
| Reactive utilities | `rxjs` | `^7.8.2` |
| TypeScript runner | `ts-node` | `^10.9.2` |

## 3. Commands

Frontend:

```bash
npm run dev -- --port 3000
npm run typecheck:frontend
npm run test:frontend
npm run build:frontend
```

Backend:

```bash
npm run dev:backend
npm run typecheck:backend
npm run test:backend:unit
npm --prefix backend run build
```

E2E:

```bash
npx playwright test tests/e2e/routes.spec.ts --project=chromium
```

Before Playwright, ensure port `3000` is not occupied by a dead or wrong service, start frontend on `3000`, probe `http://127.0.0.1:3000/`, and shut down manual dev processes after testing.

## 4. Dependency Rules

- Use only packages already listed here unless the user explicitly approves a new dependency.
- Prefer existing local services, components, helpers, and source adapters over new abstractions.
- Validate external/user input at system boundaries.
- Do not expose API keys, tokens, cookies, or secrets to frontend code or logs.

