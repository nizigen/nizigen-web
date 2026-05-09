# Nizigen Web MVP Decision Log

Date: 2026-05-09
Status: Accepted for execution kickoff

## Decisions
1. Discover external sources will be abstracted by `SourceGateway`; phase 1 runs mock adapters.
2. `shareId` is one-time token lineage; revoke invalidates current token immediately.
3. Public share timestamp defaults to date-level display.
4. Album `album_local_upload` auto-cleanup remains disabled in MVP.
5. Mine-share and Circle-share token systems remain isolated.
6. Goods currency enum starts with `CNY/USD/JPY` and can be extended.

## Pending Human Confirmations
- Final mobile navigation behavior freeze point.
- Production adapter strategy (frontend direct vs server proxy).
