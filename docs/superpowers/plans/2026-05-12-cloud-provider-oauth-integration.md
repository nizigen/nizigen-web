# Cloud Provider OAuth Integration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace static provider name strings (quark, baidu) with real OAuth-bound cloud storage accounts, starting with Baidu Netdisk (official API). Quark deferred until official OAuth becomes available.

**Architecture:** Abstract provider adapter pattern. Each cloud provider implements a common `CloudProviderAdapter` interface. The Settings "Cloud Storage" section becomes a provider registry showing real bound accounts. Backend manages OAuth token lifecycle, frontend triggers consent flows.

**Tech Stack:** NestJS (backend), Prisma (DB for tokens), Next.js API routes as OAuth callback endpoints, React Server/Client Components

---

## Research Summary

### Baidu Netdisk (官方开放平台 ✅)
| Item | Detail |
|------|--------|
| Auth flow | OAuth2.0 Authorization Code |
| Auth URL | `GET https://openapi.baidu.com/oauth/2.0/authorize?response_type=code&client_id={appKey}&redirect_uri={callback}&scope=basic,netdisk` |
| Token URL | `GET https://openapi.baidu.com/oauth/2.0/token?grant_type=authorization_code&code={code}&client_id={appKey}&client_secret={secretKey}&redirect_uri={callback}` |
| Access Token TTL | ~30 days (2592000s), **no refresh token** |
| Upload API | `https://pan.baidu.com/rest/2.0/xpan/file` |
| File list API | `GET https://pan.baidu.com/rest/2.0/xpan/file?method=list&access_token={token}&dir={path}` |
| User info | `GET https://pan.baidu.com/rest/2.0/xpan/nas?method=uinfo&access_token={token}` |
| App registration | Requires enterprise developer at `pan.baidu.com/union/` |

### Quark (无官方 API ❌)
| Item | Detail |
|------|--------|
| OAuth API | **None found.** No open platform or developer docs. |
| Current access | Unofficial cookie-based reverse-engineered API only |
| Recommendation | Defer until official OAuth released. Re-label UI as placeholder. |

---

## File Map

### Backend — New Provider Module
| File | Action | Purpose |
|------|--------|---------|
| `backend/src/modules/cloud-provider/provider.module.ts` | Create | Module definition |
| `backend/src/modules/cloud-provider/interfaces/provider-adapter.interface.ts` | Create | `CloudProviderAdapter` interface |
| `backend/src/modules/cloud-provider/interfaces/provider-type.ts` | Create | Provider type enum (`baidu`, `quark`, etc.) |
| `backend/src/modules/cloud-provider/repositories/provider-account.repository.ts` | Create | Prisma CRUD for `CloudProviderAccount` |
| `backend/src/modules/cloud-provider/services/provider-auth.service.ts` | Create | OAuth token management |
| `backend/src/modules/cloud-provider/services/provider-file.service.ts` | Create | Upload/list/delete operations |
| `backend/src/modules/cloud-provider/controllers/provider-auth.controller.ts` | Create | OAuth callback endpoints |
| `backend/src/modules/cloud-provider/controllers/provider-account.controller.ts` | Create | Account CRUD endpoints |
| `backend/src/modules/cloud-provider/dto/provider.dto.ts` | Create | DTOs for account management |

### Backend — Baidu Implementation
| File | Action | Purpose |
|------|--------|---------|
| `backend/src/modules/cloud-provider/providers/baidu/baidu-adapter.ts` | Create | Implements `CloudProviderAdapter` for Baidu |
| `backend/src/modules/cloud-provider/providers/baidu/baidu-oauth.service.ts` | Create | Baidu OAuth-specific flows |
| `backend/src/modules/cloud-provider/providers/baidu/baidu-api.service.ts` | Create | Baidu file API client |

### Backend — Prisma Schema
| File | Action | Purpose |
|------|--------|---------|
| `backend/prisma/schema.prisma` | Modify | Add `CloudProviderAccount` model |

### Backend — Existing Module Integration
| File | Action | Purpose |
|------|--------|---------|
| `backend/src/modules/settings/services/settings.service.ts` | Modify | Replace static `cloudStorage` config with provider account references |

### Frontend
| File | Action | Purpose |
|------|--------|---------|
| `src/modules/cloud-provider/api/provider-api.ts` | Create | API client for provider endpoints |
| `src/modules/cloud-provider/services/provider-service.ts` | Create | Frontend service layer |
| `src/components/settings/CloudStorageSection.tsx` | Create | Extracted cloud storage UI with provider registry |
| `src/app/auth/[provider]/callback/page.tsx` | Create | OAuth callback handler route |

### Tests
| File | Action | Purpose |
|------|--------|---------|
| `backend/tests/integration/cloud-provider.mjs` | Create | Integration tests for OAuth and file ops |

---

## Implementation Phases

### Phase P1: Database Schema

**Files:**
- Modify: `backend/prisma/schema.prisma`

- [ ] **Step 1: Add CloudProviderAccount model**

```prisma
model CloudProviderAccount {
  id              String   @id @default(uuid())
  ownerUserId     String
  providerType    String   // "baidu" | "quark"
  label           String   // user-visible name
  baiduAppKey     String?
  baiduSecretKey  String?
  accessToken     String?
  tokenExpiresAt  DateTime?
  tokenScope      String?
  boundAt         DateTime @default(now())
  lastUsedAt      DateTime?
  isActive        Boolean  @default(true)

  @@unique([ownerUserId, providerType])
  @@index([ownerUserId])
}
```

- [ ] **Step 2: Run migration**

```bash
cd backend && npx prisma migrate dev --name add_cloud_provider_account
```

- [ ] **Step 3: Commit**

```bash
git add backend/prisma/schema.prisma backend/prisma/migrations
git commit -m "feat: add CloudProviderAccount model for OAuth-bound provider accounts"
```

### Phase P2: Backend Provider Architecture

**Files:**
- Create: `backend/src/modules/cloud-provider/interfaces/provider-adapter.interface.ts`

- [ ] **Step 1: Define adapter interface**

```typescript
export interface CloudProviderAccountInfo {
  id: string;
  providerType: string;
  label: string;
  isActive: boolean;
  boundAt: string;
  lastUsedAt: string | null;
  storageUsed?: number;
  storageCapacity?: number;
}

export interface CloudProviderFileInfo {
  id: string;
  filename: string;
  path: string;
  size: number;
  mtime: string;
  isDir: boolean;
}

export interface CloudProviderListResult {
  items: CloudProviderFileInfo[];
  hasMore: boolean;
  cursor?: string;
}

export interface CloudProviderUploadResult {
  fileId: string;
  path: string;
  size: number;
}

export interface CloudProviderAdapter {
  readonly providerType: string;

  /** Initialize from stored credentials */
  initialize(credentials: Record<string, string>): Promise<void>;

  /** Get account info + quota */
  getAccountInfo(): Promise<CloudProviderAccountInfo>;

  /** List files at path */
  listFiles(path: string, cursor?: string): Promise<CloudProviderListResult>;

  /** Upload a file */
  uploadFile(localPath: string, remotePath: string): Promise<CloudProviderUploadResult>;

  /** Test if credentials are still valid */
  testConnection(): Promise<boolean>;

  /** Build OAuth consent URL (if applicable) */
  getAuthUrl?(state: string): string;

  /** Handle OAuth callback and return credentials to persist */
  handleCallback?(code: string): Promise<Record<string, string>>;
}
```

- [ ] **Step 2: Create provider types enum and DTOs**

`backend/src/modules/cloud-provider/interfaces/provider-type.ts`:
```typescript
export const SUPPORTED_PROVIDERS = ["baidu", "quark"] as const;
export type ProviderType = (typeof SUPPORTED_PROVIDERS)[number];
```

`backend/src/modules/cloud-provider/dto/provider.dto.ts`:
```typescript
export class BindProviderDto {
  providerType: string;
  baiduAppKey?: string;
  baiduSecretKey?: string;
  label?: string;
}

export class ListProviderFilesDto {
  path?: string;
  cursor?: string;
}
```

- [ ] **Step 3: Create repository**

`backend/src/modules/cloud-provider/repositories/provider-account.repository.ts`:
Standard CRUD via Prisma: `findByUser`, `findByUserAndType`, `upsert`, `delete`, `updateToken`.

- [ ] **Step 4: Create module**

`backend/src/modules/cloud-provider/provider.module.ts`:
NestJS module registering all services and controllers, importing `PrismaModule`.

- [ ] **Step 5: Commit architecture**

```bash
git add backend/src/modules/cloud-provider/
git commit -m "feat: add abstract cloud provider architecture"
```

### Phase P3: Baidu Provider Implementation

**Files:**
- Create: `backend/src/modules/cloud-provider/providers/baidu/baidu-oauth.service.ts`

- [ ] **Step 1: Baidu OAuth service**

```typescript
export class BaiduOAuthService {
  private readonly AUTHORIZE_URL = "https://openapi.baidu.com/oauth/2.0/authorize";
  private readonly TOKEN_URL = "https://openapi.baidu.com/oauth/2.0/token";
  private readonly API_BASE = "https://pan.baidu.com/rest/2.0/xpan";

  getAuthUrl(appKey: string, redirectUri: string, state: string): string {
    return `${this.AUTHORIZE_URL}?response_type=code&client_id=${appKey}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}&scope=basic,netdisk&state=${state}`;
  }

  async exchangeCode(code: string, appKey: string, secretKey: string, redirectUri: string): Promise<{
    accessToken: string;
    expiresIn: number;
    scope: string;
  }> {
    const url = `${this.TOKEN_URL}?grant_type=authorization_code&code=${code}` +
      `&client_id=${appKey}&client_secret=${secretKey}&redirect_uri=${encodeURIComponent(redirectUri)}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.error) throw new Error(`Baidu OAuth error: ${data.error}`);
    return { accessToken: data.access_token, expiresIn: data.expires_in, scope: data.scope };
  }
}
```

- [ ] **Step 2: Baidu adapter**

Create `baidu-adapter.ts` implementing `CloudProviderAdapter`:
- `initialize(creds)`: store appKey, secretKey, accessToken
- `getAccountInfo()`: call `/nas?method=uinfo` for user info + quota
- `listFiles(path)`: call `/file?method=list` with dir path, return parsed items
- `uploadFile(localPath, remotePath)`: use precreate + upload + create flow
- `testConnection()`: call `getAccountInfo()` and return status

- [ ] **Step 3: Commit**

```bash
git add backend/src/modules/cloud-provider/providers/baidu/
git commit -m "feat: add Baidu Netdisk OAuth and file operations"
```

### Phase P4: Backend Controllers and Routes

- [ ] **Step 1: Auth controller**

`POST /api/v1/providers/auth-url` — returns OAuth consent URL for given provider
`GET /api/v1/auth/baidu/callback` — handles Baidu OAuth redirect, stores token

- [ ] **Step 2: Account controller**

`GET /api/v1/providers/accounts` — list bound accounts for current user
`POST /api/v1/providers/accounts` — bind new provider account (manually enter app key/secret, or auto from callback)
`DELETE /api/v1/providers/accounts/:id` — unbind/remove account
`POST /api/v1/providers/accounts/:id/test` — test connection
`GET /api/v1/providers/accounts/:id/files` — list files

- [ ] **Step 3: Register routes and test**

```bash
cd backend && npx tsc --noEmit
```

- [ ] **Step 4: Commit**

```bash
git add backend/src/modules/cloud-provider/controllers/
git commit -m "feat: add provider auth and account management API endpoints"
```

### Phase P5: Frontend Provider Integration

- [ ] **Step 1: Create API client**

`src/modules/cloud-provider/api/provider-api.ts`:
- `fetchAuthUrl(providerType, appKey)` → get OAuth consent URL from backend
- `fetchAccounts()` → list bound accounts
- `bindAccount(payload)` → create account binding
- `unbindAccount(id)` → remove binding
- `testConnection(id)` → test connectivity
- `fetchFiles(id, path)` → list files on provider

- [ ] **Step 2: Update Cloud Storage UI**

Rewrite `CloudStorageControls` to show:
- List of bound provider accounts with status badges (connected/disconnected)
- "Bind Baidu Netdisk" button → opens OAuth consent flow
- For each bound account: quota bar, "Test Connection", "Unbind"
- Keep existing NSFW lane setting for now

- [ ] **Step 3: OAuth callback handler**

Create route at `src/app/auth/baidu/callback/page.tsx` — receives the `?code=` and `?state=` from Baidu redirect, calls backend to complete token exchange, then redirects user back to `/settings`.

- [ ] **Step 4: Commit**

```bash
git add src/modules/cloud-provider/ src/components/settings/ src/app/auth/
git commit -m "feat: frontend provider OAuth flow and account management UI"
```

### Phase P6: Existing Settings Integration

- [ ] **Step 1: Update Settings VM**

Replace static `CloudStorageConfig { normalProviders: string[] }` with dynamic provider accounts from backend.

- [ ] **Step 2: Update Settings service**

Add call to `fetchAccounts()` alongside existing settings fetch.

- [ ] **Step 3: Update Cloud Storage controls**

Show real provider accounts alongside configuration options. Keep `defaultUploadLane` selector but populate targets from bound accounts.

- [ ] **Step 4: Commit**

```bash
git add src/modules/settings/ src/components/settings/
git commit -m "feat: integrate real provider accounts into settings cloud storage"
```

### Phase P7: Testing

- [ ] **Step 1: Integration test — account management API**

```javascript
// backend/tests/integration/cloud-provider.mjs
const accounts = await req('/providers/accounts', { userId: 'alice' });
assert(Array.isArray(accounts.data), 'accounts is array');
```

- [ ] **Step 2: Integration test — Baidu OAuth callback mock**

Test the callback handler with a mock code.

- [ ] **Step 3: Run tests**

```bash
cd backend && node tests/integration/cloud-provider.mjs
```

- [ ] **Step 4: Commit**

```bash
git add backend/tests/integration/cloud-provider.mjs
git commit -m "test: add cloud provider API integration tests"
```

---

## Verification Checklist

- [ ] `GET /api/v1/providers/accounts` returns empty list initially
- [ ] Baidu OAuth consent URL generated correctly
- [ ] After callback, account appears in bound list
- [ ] Quota (used/total) shown in account card
- [ ] "Test Connection" button works and shows status
- [ ] "Unbind" removes account and revokes stored tokens
- [ ] Cloud Storage settings page shows real bound accounts
- [ ] Default upload target selector populated from bound accounts
- [ ] TypeScript typecheck: `cd backend && npx tsc --noEmit`

---

## Notes

- **Baidu requires enterprise developer** for production app keys. Development can use test keys with limited scope.
- **Access tokens expire ~30 days.** Since Baidu offers no refresh_token, users must re-authorize periodically. Consider implementing a token expiry warning in the UI.
- **Quark is deferred** — no official OAuth API exists at this time. The UI should clearly label it as "Coming soon — requires official Quark developer API" rather than pretending to support it.
