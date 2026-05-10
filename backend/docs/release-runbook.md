# Backend Release Runbook

## 1. Migration-Before-Traffic Procedure
1. Freeze write traffic by disabling write-path feature flags:
   - `ff_album_pipeline`
   - `ff_circle_share`
   - `ff_public_share_landing`
2. Create DB snapshot backup.
3. Run migration:
   - `npm run prisma:deploy`
4. Smoke-check API:
   - `GET /api/v1/health`
   - `GET /api/v1/health/metrics`
   - representative read/write endpoints per module.
5. Re-enable flags in rollout order:
   - read-only -> write flows -> public share projection.

## 2. Flag Rollback Procedure
1. Disable high-risk flags first:
   - `ff_public_share_landing`
   - `ff_album_pipeline`
2. Verify incident scope by `traceId + route + ownerUserId`.
3. Watch `/api/v1/health/metrics` for 10 minutes:
   - `sourceFailure10mExceeded`
   - `shareFailure10mExceeded`
4. Keep non-impacted read-only flags active if metrics normalize.

## 3. Backup Restore Drill Evidence
1. Pick latest pre-release snapshot.
2. Restore into staging and run:
   - `npm run test:integration`
   - `npm run test:contract`
3. Record evidence:
   - snapshot ID
   - restore start/end timestamps
   - pass/fail summary
   - rollback decision
