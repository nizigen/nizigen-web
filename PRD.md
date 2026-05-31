# Nizigen Product Requirements

Date: 2026-05-31
Status: Active baseline for full-product optimization

## 1. Product Positioning

Nizigen is a local-first personal ACGN record space for heavy anime, comic, novel, game, and goods users. It connects cross-source discovery, library tracking, update calendars, personal notes, image assets, identity sharing, and source/cloud settings into one long-term data asset.

## 2. Target Users

1. Users who track works across Bangumi, AniList, RSS feeds, comic sites, game sources, and local screenshots.
2. Users who regularly record progress, ratings, moments, screenshots, tags, and favorite characters or IP.
3. Users who want ownership of their ACGN data instead of locking records inside one platform.
4. Users who want a private record space that can also generate public identity/share surfaces.

## 3. Core Promise

When users open Nizigen each day, they should quickly know:

1. What should I continue today?
2. What updated today or this week?
3. What did I recently record that is worth revisiting?

## 4. Module Scope

| Module | Product Role |
|---|---|
| Dashboard | Daily entry: continue, updates, recent moments, quick routes |
| Library | Personal ACGN collection and record management |
| Discover | Find and import the next work from stable and advanced sources |
| Calendar | Update center for anime/comic/feed updates |
| Detail | Work archive plus private notebook for progress, rating, and moments |
| Circle | Personal ACGN journal and share-card surface |
| Album | Cross-module screenshot/material asset layer |
| Mine | ACGN identity card and public profile upstream |
| Settings | Preferences, sources, notifications, cloud/data controls |

## 5. Non-Goals

- Do not remove existing top-level modules.
- Do not drop anime, comic, novel, game, or goods support.
- Do not add a marketing landing page.
- Do not fake source capability, update availability, or backend persistence.
- Do not introduce a new UI framework or dependency without explicit approval.
- Do not copy GPL source implementation code from external projects.

## 6. Current Full-Product Optimization Goals

Phase 1 focuses on main-path clarity:

1. Keep Dashboard as the daily entry.
2. Turn Calendar into a clear update center.
3. Layer Discover sources so reliable/default sources are approachable and advanced sources remain reachable.
4. Put Detail recording actions in the first screen.
5. Align mobile navigation with daily active routes.

## 7. Acceptance Criteria

- Users can complete `search/import -> detail -> progress record` in three main steps or fewer.
- Dashboard shows daily continuation/update value instead of acting as a generic overview.
- Calendar empty states guide users to import trackable works.
- Discover keeps all sources visible but does not overwhelm ordinary users by default.
- Detail exposes progress, rating, and moment actions without forcing deep scrolling.
- No UI exposes debug/mock/API-console language as a main user-facing path.
- Desktop and 390px mobile layouts have no incoherent overlap or text overflow.

