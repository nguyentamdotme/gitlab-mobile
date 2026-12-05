# Test Report — Pipeline navigation and compact ref picker

## Summary

Final `pnpm verify` passed on 2026-11-04 after the picker agent added MR form coverage and strengthened searched pagination. Typecheck and lint passed across contracts, mobile and notification-service. Unit suites: **137 passed, 0 failed, 0 skipped** across 12 suites (mobile: 116/11; notification-service: 21/1). Mobile unit execution: 4.781 s. Full verification elapsed approximately 11 s (log timestamps, 03:31:55–03:32:06 +0700). Full output: `/tmp/gitlab-mobile-verify-261104-final.log` (local, temporary).

The final run emitted one React `console.error`: “An update to VirtualizedList inside a test was not wrapped in act(...)”, from `VirtualizedList._updateCellsToRender` via a timeout in the ref-picker suite. All assertions passed. The picker agent subsequently fixed test-only cleanup using fake timers and unmount/query cleanup/pending timer flushing inside `act`. Independent final focused rerun (`pnpm --filter mobile test -- src/features/__tests__/ref-picker.test.tsx src/features/__tests__/ref-api.test.ts`) passed **10 tests across 2 suites, 0 failures/skips/warnings**, in 1.002 s. Output: `/tmp/gitlab-mobile-picker-final.log`. Production was unchanged; the full 137-test verification remains the broad evidence and the clean focused rerun verifies the cleanup. The earlier 136-test run also had no warnings.

## Findings

Reviewed `apps/mobile/src/components/__tests__/pipeline-navigation.test.tsx`, `apps/mobile/src/features/__tests__/ref-picker.test.tsx` and `ref-api.test.ts` against the changed implementation.

- Pipeline regression meaningfully exercises real route rendering: differing global ID/IID across seven resource kinds; pipeline ID reaches metadata/jobs requests; job detail shows failure reason. Loading/empty jobs are distinguished. Jobs, downstream and report retries assert only the failed read repeats. Trace retry does not reload metadata or execute mutations; mutation errors have no retry button.
- Picker tests exercise closed/cancelled state, exact Unicode/slash names and full SHA, debounced server search, page reset, tag selection, empty/error/retry, old-search completion, and pending request abortion after account/project/logout changes. API tests verify branch/tag URL search encoding, pagination and compatibility with callers omitting search.
- Existing auth, client, notification, security, transport and CI tests passed in the same run.
- Added MR form integration now verifies source/target independence, cancellation preserving both, title/equal-branch validation, and exact source SHA at mutation confirmation. Strengthened pagination verifies page 2 retains the nonempty search and kind changes reset page. Remaining coverage limitations: native accessibility focus, keyboard and layout require device checks.
- VirtualizedList timer warning resolved through test lifecycle cleanup; final focused output is clean without console suppression.

## Boundaries and recommendations

No source, tests, configuration or lockfiles were changed by this validation. No server, native build or integration database was started. Native Release/install work belongs to the parent session and is not claimed here. Coverage percentages were not collected; `pnpm verify` does not run coverage, dependency audit, PostgreSQL integration, live GitLab, or native device checks.

Complete the planned physical-device checks for both MR fields, search pagination, keyboard, VoiceOver focus/cancel/reopen, pipeline jobs and launcher icon. Mocked transfer enablement in the trace test is solely test setup; it provides no evidence to enable native transfer gates.

## Unresolved questions

- Device/live acceptance and native transfer proof remain outside this test run.
