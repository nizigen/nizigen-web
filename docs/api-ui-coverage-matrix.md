# API UI Coverage Matrix (Phase 4)

Last verified: 2026-05-10

Legend:
- `COVERED`: has frontend entry + automated verification.
- `PARTIAL`: has frontend entry but no dedicated automated assertion yet.

| Endpoint | Method | Frontend Entry | Verification | Status |
|---|---|---|---|---|
| `/api/v1/health` | GET | `/settings` Backend Health 区块 | `tests/e2e/spec-audit.spec.ts` | COVERED |
| `/api/v1/health/metrics` | GET | `/settings` Backend Health 区块 | `tests/e2e/spec-audit.spec.ts` | COVERED |
| `/api/v1/dashboard` | GET | `/dashboard` 首屏 | `tests/e2e/routes.spec.ts` | COVERED |
| `/api/v1/library/:module` | GET | `/library/[category]` | `tests/e2e/routes.spec.ts` | COVERED |
| `/api/v1/discover/:module` | GET | `/discover/[module]` | `tests/e2e/routes.spec.ts` | COVERED |
| `/api/v1/discover/import` | POST | Discover 卡片 `导入` | `tests/e2e/api-write-coverage.spec.ts` | COVERED |
| `/api/v1/detail/:module/:id` | GET | `/detail/[module]/[id]` | `tests/e2e/routes.spec.ts` | COVERED |
| `/api/v1/detail/:module/:id/progress` | PATCH | Detail `提交 progress +1` | `tests/e2e/api-write-coverage.spec.ts` | COVERED |
| `/api/v1/detail/:module/:id/rating` | PATCH | Detail `提交 rating +0.1` | `tests/e2e/api-write-coverage.spec.ts` | COVERED |
| `/api/v1/detail/:module/:id/moments` | POST | Detail `追加一条 moment` | `tests/e2e/api-write-coverage.spec.ts` | COVERED |
| `/api/v1/calendar` | GET | `/calendar` 轴/日期切换 | `tests/e2e/routes.spec.ts` | COVERED |
| `/api/v1/calendar/future/:eventId/adjust` | POST | `/calendar?adjust=<id>` | `tests/e2e/api-ui-coverage.spec.ts` | COVERED |
| `/api/v1/calendar/future/:eventId/reset` | POST | `/calendar?reset=<id>` | `tests/e2e/api-ui-coverage.spec.ts` | COVERED |
| `/api/v1/circle/posts` | GET | `/circle` 列表 | `tests/e2e/routes.spec.ts` | COVERED |
| `/api/v1/circle/posts` | POST | Circle `发布示例帖子（POST）` | `tests/e2e/api-write-coverage.spec.ts` | COVERED |
| `/api/v1/circle/posts/:id` | DELETE | Circle `删除动态` form action | `tests/e2e/routes.spec.ts` entry coverage | PARTIAL |
| `/api/v1/circle/posts/:id/share` | POST | Circle `share(api)` | `tests/e2e/api-ui-coverage.spec.ts` | COVERED |
| `/api/v1/share/circle/:shareId` | GET | `/share/circle/[shareId]` | `tests/e2e/routes.spec.ts` | COVERED |
| `/api/v1/share/circle/post/:postId/revoke` | POST | Circle `revoke(api)` | `tests/e2e/api-ui-coverage.spec.ts` | COVERED |
| `/api/v1/album/assets` | GET | `/album` | `tests/e2e/routes.spec.ts` | COVERED |
| `/api/v1/album/assets` | POST | Album `上传示例资产（POST）` | `tests/e2e/api-write-coverage.spec.ts` | COVERED |
| `/api/v1/album/assets/:id/trash` | POST | Album `trash` | `tests/e2e/api-ui-coverage.spec.ts` | COVERED |
| `/api/v1/album/assets/:id/restore` | POST | Album `restore` | `tests/e2e/api-ui-coverage.spec.ts` | COVERED |
| `/api/v1/album/assets/:id/purge` | DELETE | Album `purge` | `tests/e2e/api-ui-coverage.spec.ts` | COVERED |
| `/api/v1/album/assets/folders` | GET | Album `ref+` 触发前读取目录 | `tests/e2e/api-ui-coverage.spec.ts` | COVERED |
| `/api/v1/album/assets/folders` | POST | Album `创建示例目录（POST）` | `tests/e2e/api-ui-coverage.spec.ts` | COVERED |
| `/api/v1/album/assets/:id/references` | GET | Album `refs` | `tests/e2e/api-ui-coverage.spec.ts` | COVERED |
| `/api/v1/album/assets/:id/references` | POST | Album `ref+` | `tests/e2e/api-ui-coverage.spec.ts` | COVERED |
| `/api/v1/album/assets/:id/verify-cleanup` | POST | Album `verify` | `tests/e2e/api-ui-coverage.spec.ts` | COVERED |
| `/api/v1/mine/profile` | GET | `/mine` | `tests/e2e/routes.spec.ts` | COVERED |
| `/api/v1/mine/profile` | PATCH | Mine `写入 profile` | `tests/e2e/api-write-coverage.spec.ts` | COVERED |
| `/api/v1/mine/share-policy` | PATCH | Mine `写入 share policy` | `tests/e2e/api-ui-coverage.spec.ts` | COVERED |
| `/api/v1/mine/favorites` | PATCH | Mine `写入 favorites` | `tests/e2e/api-ui-coverage.spec.ts` | COVERED |
| `/api/v1/mine/scope` | PATCH | Mine `写入 scope` | `tests/e2e/api-ui-coverage.spec.ts` | COVERED |
| `/api/v1/mine/share` | GET | `/mine/share` | `tests/e2e/routes.spec.ts` | COVERED |
| `/api/v1/settings` | GET | `/settings` | `tests/e2e/routes.spec.ts` | COVERED |
| `/api/v1/settings/section` | PATCH | Settings 来源与云存储变更入口 | `tests/e2e/api-write-coverage.spec.ts` | COVERED |

## Failure-path evidence

| Scenario | Route | Expected |
|---|---|---|
| 404 share missing post | `/circle?action=share-post&id=00000000-0000-4000-8000-000000000000` | `NOT_FOUND` surfaced |
| 409 optimistic conflict | `/detail/anime/a1?action=force-rating-conflict` | `OPTIMISTIC_LOCK_CONFLICT` surfaced |

Automated by: `tests/e2e/api-write-failures.spec.ts`.
