# Nizigen App Flow

Date: 2026-05-31
Status: Active baseline for full-product optimization

## 1. Top-Level Navigation

Desktop keeps all top-level modules:

```text
Dashboard -> Library -> Discover -> Calendar -> Circle -> Album -> Mine -> Settings
```

Mobile prioritizes daily routes:

```text
Dashboard -> Calendar -> Discover -> Mine
```

Circle, Album, and Settings remain reachable through desktop navigation and contextual/secondary mobile routes.

## 2. Primary Daily Flow

1. User opens Dashboard.
2. Dashboard surfaces today continuation, today/week updates, recent moments, and quick module entries.
3. User enters Calendar for update details or Detail for a specific work.
4. User records progress, rating, or a moment.
5. Updated record appears in Dashboard/Library/Detail and can flow into Circle or Album when applicable.

## 3. Discover Import Flow

1. User opens Discover and selects a module.
2. Recommended sources are visible by default; logged-in, more, and experimental sources are progressively disclosed.
3. User searches or browses a source.
4. Result card leads to preview.
5. Preview has one primary action: import/favorite.
6. Successful import links to Library/Detail and can project update metadata to Calendar when source metadata supports it.

Error handling:

- No results: explain keyword/source limits and offer alternate sources.
- Login required: link to Settings source account card.
- Network/upstream failure: show honest failure state, never mock replacements.
- Unsupported capability: say it is not available for that source yet.

## 4. Calendar Flow

1. User opens Calendar as the update center.
2. Page shows this week, today, and unread/update counts when available.
3. Week grid groups updates by day and highlights today.
4. Update card opens the related Detail when `itemId` exists.
5. If no local item exists, guide the user to import first or show source-only context.
6. Manual adjust/reset remains available for supported future events.

Empty state:

- Guide to `/discover/anime` and `/discover/comic`.
- Do not show only a cold `no data` message.

## 5. Detail Recording Flow

1. User opens Detail from Library, Calendar, Discover import result, or Dashboard.
2. First screen shows cover/title/status plus progress, rating, and moment entry.
3. User can record `+1`, edit progress, rate, or write a private moment.
4. Image moments enter the Album asset pipeline.
5. Moments may later be shared to Circle without rolling back the private moment if sharing fails.

## 6. Circle And Album Flow

Circle:

- Works as personal ACGN journal, not a social square.
- Posts can bind to works and use cover/snapshot context.
- Public share is secondary and controlled.

Album:

- Receives images from Detail, Circle, and Mine.
- System albums preserve module/item references.
- Custom albums support user organization.
- Trash/restore/purge flows remain explicit and reversible where possible.

## 7. Mine And Settings Flow

Mine:

- Edits public identity upstream for Circle/public profile.
- Avatar interaction is upload + preview.
- Text must clarify what syncs to Circle/public profile.

Settings:

- Default view prioritizes common preferences, notifications, backup, and source account health.
- Advanced source/cloud/security settings remain available but visually separated.
- Secrets/tokens/passwords are never echoed to the browser.

