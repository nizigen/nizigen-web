# Nizigen Backend Structure

Date: 2026-05-31
Status: Active baseline for full-product optimization

## 1. Runtime And API Shape

Backend runs as a NestJS application under `backend/`.

Base API prefix:

```text
/api/v1
```

Auth model:

- Public endpoints: `GET /health`, `GET /health/metrics`, `GET /share/circle/:shareId`.
- Other endpoints require `x-user-id`.

Responses follow the project API contract documented in `docs/api-contract.md`.

## 2. Module Layout

Backend modules live under `backend/src/modules/`:

| Module | Responsibility |
|---|---|
| `health` | Service health and metrics |
| `dashboard` | Daily home aggregation |
| `library` | User collection lists and normalized collection state |
| `discover` | External source search/import and source adapters |
| `detail` | Detail view, progress, rating, moments, metadata enrichment |
| `calendar` | Week/update projection and schedule/event operations |
| `circle` | Personal journal posts and share lineage |
| `album` | Asset storage metadata, folders, references, trash |
| `mine` | Profile, favorites, scope, share projection |
| `settings` | User settings, source accounts, notification/cloud prefs |
| `share` | Public share read/revoke behavior |
| `cloud-provider` | Cloud provider configuration and sync boundary |

## 3. Source Integration Boundary

Discover adapters normalize external sources into shared internal shapes. Product behavior must be honest:

- Real result -> show/import it.
- No result -> show an empty state.
- Login required -> route to Settings/source account.
- Upstream/network error -> show source failure context.
- Unsupported operation -> say unsupported.

Never return mock/stub results to make a source look complete.

GPL source implementations may be studied for architecture/contract ideas, but their implementation code must not be copied into this repository.

## 4. Calendar Projection Boundary

Calendar should consume explicit schedule/update metadata:

- Anime updates may come from Bangumi/bgmlist, AniList, RSS/update feeds, or source metadata.
- Comic updates may come from source update metadata such as `datetimeUpdated`, `updatedAt`, or `uploadedAt`.
- Do not invent weekly recurrence when the source has no recurrence/update metadata.
- `payloadJson` can cache display data, but source metadata should remain traceable.

## 5. Detail And Progress Boundary

Detail is the record action center:

- Progress, rating, and moments are first-class user actions.
- Metadata enrichment is best-effort and must not block the main detail page on upstream failure.
- Anime/comic total readers should normalize across source-specific fields.
- Optimistic lock conflicts must surface clear recoverable errors.

## 6. Album And Identity Boundary

Album:

- Image inputs from Detail, Circle, and Mine should enter the album asset/reference pipeline.
- Deleting a custom album should remove the container/reference, not automatically delete underlying assets.

Mine:

- Profile fields are upstream of Circle/public profile.
- Secrets and source credentials do not belong in Mine/public share surfaces.

## 7. Validation And Security

- Validate request DTOs at controller/system boundaries.
- Do not trust browser input.
- Do not return passwords, cookies, API tokens, or auth headers to the frontend.
- Settings payloads must redact stored source credentials.
- Destructive operations need clear status and, in UI, confirmation.

## 8. Verification

Backend verification commands:

```bash
npm run typecheck:backend
npm --prefix backend run build
npm run test:backend:unit
```

Broader checks may also include:

```bash
npm run test:backend:integration
npm run test:backend:contract
```

