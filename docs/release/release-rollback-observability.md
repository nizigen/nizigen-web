# Release, Rollback, Observability Baseline

## Feature Flags Rollout
- ff_dashboard_library_detail
- ff_discover_multi_source
- ff_calendar_dual_axis
- ff_mine_settings
- ff_album_pipeline
- ff_circle_share
- ff_public_share_landing

Suggested order:
1. Read-only pages
2. Write flows
3. Public share projection

## Rollback
1. Disable high-risk flags first (`ff_public_share_landing`, `ff_album_pipeline`)
2. Restore pre-import snapshot for local data
3. Re-run smoke test matrix before reopening traffic

## Monitoring
- Page error rate per module
- Discover source failure / rate-limit ratio
- Album upload verify failure ratio
- Share projection generation failure ratio

## Alert Threshold (initial)
- Error rate > 3% in 5 minutes
- Any module source failure > 20% in 10 minutes
- Share projection failure > 5% in 10 minutes

## Incident Checklist
- Capture traceId + route + ownerUserId
- Classify impact scope (single user / module / global)
- Decide rollback by feature flag first
- Publish postmortem within 24h
