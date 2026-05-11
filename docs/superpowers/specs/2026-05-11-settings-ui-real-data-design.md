# Nizigen Settings UI Real-Data Redesign Spec

Date: 2026-05-11  
Status: Draft-Approved-in-Conversation  
Scope: Settings page layout refactor + unified write interaction + real persistence verification

---

## 1. Objectives

Rebuild Settings from "placeholder + mixed interaction" into a clear configuration center aligned with Section 18 MVP contract.

Primary goals:
- Keep `/settings` as standalone page (not modal).
- Use desktop two-pane structure: left category nav + right detail panel.
- Remove redundant top module title/intro banner when sidebar active context is already visible.
- Replace mixed query-action writes with unified form/action writes.
- Ensure all 7 settings categories have real entry and at least one real writable path.

---

## 2. Confirmed Decisions

- Settings remains a dedicated route: `/settings`.
- Page header dedupe rule applies:
  - for default module pages, do not repeat module name/intro at top if sidebar active highlight is present.
- Sidebar should carry module context through active state.
- Keep explicit title only for deeper contexts (`/detail`, `/create`, `/edit`) if needed.
- Settings must include real controls for language and theme.

---

## 3. Current Problems

1. Settings currently mixes two write models:
- query-link action (`?action=...`)
- server action forms

2. Data model is split between local snapshot and remote payload, causing potential UI inconsistency.

3. Category cards exist, but not all 7 categories expose real writable controls.

4. Existing tests often validate only visible feedback text, not persistence after refresh.

---

## 4. Target Information Architecture

Categories (MVP fixed):
1. General
2. Appearance
3. Notifications
4. Data & Backup
5. Discover Sources
6. Account & Security
7. Cloud Storage

Layout:
- Desktop: left category navigation, right active panel.
- Mobile: category list -> section detail pattern. (Note: mobile navigation transitions, back-button behavior, and responsive collapse strategy are left for implementation phase; this spec defines the desktop two-pane contract.)

Shell context rule:
- no duplicated page-top module title/intro strip for default settings page.
- use sidebar highlight and panel-level headings for orientation.

---

## 5. Interaction Model

### 5.1 Unified write mechanism

Use only one model:
- server actions / form actions with consistent state handling

Remove:
- query-string driven write triggers for settings mutation

Standard states:
- `idle`
- `saving`
- `save_success`
- `save_error`

### 5.2 Section-level rules

- Every editable section must show:
  - current value
  - explicit save action (section-level save button; no auto-save on individual control change)
  - inline success/error feedback
- Section save should be independent (no global full-page submit dependency).
- Rationale: section-level explicit save avoids ambiguity between toggles that appear auto-save vs. toggles that are staged until confirmed.
- Exception: action-type controls (import/export/clear in Data & Backup) use immediate execution with result feedback, not the staged section-level save lifecycle. They display their own inline idle/progress/success/error states independent of the section save button.

---

## 6. Data and Contract Rules

Backend contract baseline:
- `GET /api/v1/settings` — returns full settings profile
- `PATCH /api/v1/settings` — body: `{ section: <section_key>, payload: <partial_section_fields> }` (section is a request-body field, not a path parameter)

Section scope:
- `general | appearance | notifications | dataBackup | discoverSources | accountSecurity | cloudStorage`

Mandatory writable entries:
- General: language
- Appearance: theme
- Notifications: at least one toggle with real backend persistence (not a local-only mock toggle; must survive refresh and be verifiable via `GET /api/v1/settings`)
- Data & Backup: import/export/clear entry and result feedback
- Discover Sources: enable/disable + priority
- Account & Security: at least one session/security control with real persistence key
- Cloud Storage: bind/unbind dedicated NSFW-content storage provider (separate from normal Quark/Baidu providers) and set default upload lane (normal vs nsfw)

Note:
- Keep immutable update behavior for section payload merges (full replacement of the section payload rather than deep merge—the client sends the complete section state, not a partial diff).

Local-to-remote migration:
- On first load after backend connection is established, the frontend must merge local (`localStorage`) settings into the remote payload and push once. The remote is the source of truth for subsequent reads.
- After migration, all writes go through `PATCH /api/v1/settings` first; localStorage is updated as a read cache, not the primary store.

---

## 7. Language and Theme

### 7.1 Language

Initial options:
- `zh-CN`
- `en-US`

Storage:
- `general.language`

### 7.2 Theme

Initial options:
- `system`
- `light`
- `dark`

Storage:
- `appearance.theme`

UI rule:
- Selector changes must persist and survive refresh.

---

## 8. Verification Standards

For each writable settings control:
1. perform write action
2. refresh page
3. verify value remains

E2E scope:
- all 7 categories have at least one real write path covered
- language/theme persistence covered
- discover source and cloud provider persistence covered

Optional DB evidence (recommended when backend environment available):
- verify `settings_profiles` JSON sections updated as expected

---

## 9. Implementation Phases

### Phase S1: Structure and shell cleanup
- Implement two-pane settings layout.
- Remove redundant top page module title/intro strip (`PageHeader` with "设置 / 系统配置中心（7 分类）"). Replace with a concise heading that does not duplicate sidebar context.
- Add sidebar active highlight behavior.

### Phase S2: Write model unification
- Remove query-action mutation paths.
- Convert remaining writes to unified form/action submission.

### Phase S3: Missing controls completion
- Add language control in General.
- Add theme control in Appearance.
- Add at least one writable control in missing categories.

### Phase S4: Test and hardening
- Add/upgrade E2E persistence tests.
- Validate no regression in existing settings API paths.

---

## 10. Out of Scope

- OAuth/2FA full implementation
- advanced notification channels outside in-app center
- non-MVP account federation and external SSO

