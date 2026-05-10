# API Contract (Phase 0 Baseline)

Base URL: `http://<host>:4000/api/v1`

Auth:
- Public only: `GET /health`, `GET /health/metrics`, `GET /share/circle/:shareId`
- All other endpoints require header: `x-user-id: <string>`

## Endpoints

### Health
- `GET /health`
- `GET /health/metrics`

### Dashboard
- `GET /dashboard`

### Library
- `GET /library/:module`

### Discover
- `GET /discover/:module`
- `POST /discover/import`

### Detail
- `GET /detail/:module/:id`
- `PATCH /detail/:module/:id/progress`
- `PATCH /detail/:module/:id/rating`
- `POST /detail/:module/:id/moments`

### Calendar
- `GET /calendar`
- `POST /calendar/future/:eventId/adjust`
- `POST /calendar/future/:eventId/reset`

Calendar validation contract:
- `eventId` must be UUID v4.
- `adjust` body requires ISO datetime string field `occurAt`.
- Non-existent valid `eventId` returns `404`.

### Circle / Share
- `GET /circle/posts`
- `POST /circle/posts`
- `DELETE /circle/posts/:id`
- `POST /circle/posts/:id/share`
- `GET /share/circle/:shareId` (public)
- `POST /share/circle/post/:postId/revoke`

### Album
- `GET /album/assets`
- `POST /album/assets`
- `POST /album/assets/:id/trash`
- `POST /album/assets/:id/restore`
- `DELETE /album/assets/:id/purge`
- `GET /album/assets/folders`
- `POST /album/assets/folders`
- `GET /album/assets/:id/references`
- `POST /album/assets/:id/references`
- `POST /album/assets/:id/verify-cleanup`

### Mine
- `GET /mine/profile`
- `PATCH /mine/profile`
- `PATCH /mine/share-policy`
- `PATCH /mine/favorites`
- `PATCH /mine/scope`
- `GET /mine/share`

### Settings
- `GET /settings`
- `PATCH /settings/section`

