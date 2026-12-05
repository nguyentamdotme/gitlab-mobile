---
title: "Pipeline job access, compact MR branch selection and app icon"
description: "Accepted delivery: pipeline identity repair, compact branch selection, app icon and local iPhone installation."
status: in-progress
priority: P2
created: 2026-11-04
---

# Pipeline job access, compact MR branch selection and app icon

Accepted by the user for implementation followed by build/install on the connected iPhone. Source changes and automated verification are complete; native build/install evidence and physical interaction acceptance are tracked separately below. Native log/artifact transport remains gated pending native proof.

## Outcome

- Users tapping a project's pipeline UI can see its jobs and open their details. Restore the missing jobs list, then verify job metadata and failure information. Retain native log/artifact delivery as an unresolved requirement if its transport prerequisite cannot yet be met.
- MR creation presents compact source and target branch controls. Users can search branches beyond the current API page, choose exact GitLab refs and retain existing confirmation/validation behavior.
- Replace the default Expo app icon with the reviewed orange geometric fox design, with git-branch negative space on purple.

## Constraints and non-goals

- Preserve CI policy, permission checks, native transfer gate, credential boundaries, account isolation and no automatic GitLab write replay. Do not enable `EXPO_PUBLIC_BOUNDED_TRANSFERS_VERIFIED` without target-native evidence.
- Preserve `RefChoice` name/kind/SHA and branch-only MR selection. Do not change mutation contracts or weaken same-branch/title validation.
- Browser links remain useful fallback; they do not satisfy native log viewing or artifact download acceptance.
- No CI policy expansion, dependency upgrades, auth redesign, store publication, live GitLab writes or edits to generated `ios/`/`android/` output.
- Keep changes scoped; shared picker callers (repository, schedules and pipeline creation) must retain their behavior.

## Diagnosis evidence (before implementation)

- [Forms](../../apps/mobile/src/features/forms.tsx): source and target `RefPicker` are rendered sequentially; MR creation requires a title and different branch names and passes selected source SHA into mutation confirmation.
- [RefPicker](../../apps/mobile/src/features/ref-picker.tsx): always-expanded list maps all refs in the loaded page. Search filters that page locally; page/kind drive the query key.
- [GitLab API adapter](../../apps/mobile/src/features/gitlab-api.ts): `branches` and `tags` currently accept page/signal and send no search parameter. [Official branches API](https://docs.gitlab.com/api/branches/) supports server `search`; prefix/suffix anchors have special semantics.
- [ResourceList](../../apps/mobile/src/app/projects/[projectId]/[resource]/index.tsx), line 140: `Number(item.iid || item.id)` incorrectly prefers pipeline IID. The [official pipelines API](https://docs.gitlab.com/api/pipelines/) example has `id: 47` and `iid: 12`; reproduction through the actual schema routes to 12 instead of 47. Only issues and MRs use IID for these resource routes. This establishes the source-level cause; live behavior has not yet been tested.
- [CI detail](../../apps/mobile/src/features/pipelines/ci-detail.tsx): `PipelineDetail` and `JobDetail` exist and are routed. Pipeline subquery errors currently retry pipeline metadata; trace errors retry job metadata instead of their failed request.
- [App config](../../apps/mobile/app.config.ts) currently selects `./assets/icon.png`. The generated candidate is saved at `apps/mobile/assets/gitlab-mobile-icon.png`: opaque 1254×1254 PNG, not yet configured.
- [Development contract](../../docs/development.md): trace/download are intentionally locked until native streaming, cancellation, redirect credential isolation and binary integrity are verified. Unit results cannot unlock this gate.
- [Existing product plan](../20261004-1731-gitlab-mobile/plan.md) supplies historical intent, not proof of device behavior. This plan is a focused follow-up; no new dependency on completing that entire plan is established.

## Execution scope

### 1. Repair pipeline route identity and jobs feedback

User clarification: tapping the pipeline UI of a project shows no Jobs. Replace the generic IID-first route identity in `src/app/projects/[projectId]/[resource]/index.tsx` with resource-specific selection: IID for issues/MRs, ID for other resources. Add regression coverage across all resource kinds, especially a pipeline with differing ID/IID. Verify the selected pipeline ID reaches both detail and jobs requests. Record sanitized reproduction and validation in `plans/reports/`; never record credentials or raw private logs.

Inspect `ci-detail.tsx`, route wrappers, API schemas and existing navigation/CI tests. Add explicit jobs loading/empty/error feedback and bind jobs retry to its actual query; pair other affected read errors with their query, keeping mutation errors separate from read retries. Test successful jobs rendering, failed jobs fetch followed by retry, and opening the correct job detail.

The native transfer gate is separate from the confirmed route bug. If native log/artifact access remains requested after navigation repair, produce a native transport validation/adapter plan against the documented bounds before attempting enablement. This requirement remains open until evidence exists; it is not silently replaced with a browser action.

### 2. Implement compact branch selection

Prefer existing UI primitives: collapsed selection summary and explicit open/change control; an accessible modal or similarly bounded picker keeps the underlying form compact. Permit one active chooser at a time, close on selection/cancel, preserve the committed selection when dismissing, and restore focus. Use a virtualized results list with loading/error/empty states and pagination.

Extend the branches API compatibly with optional server search. Include normalized search, kind, project and page in the query identity while retaining existing account scoping; reset page on search/kind/project changes and debounce typing. Cancel or ignore stale requests and never show another query/account's results as current. Follow GitLab search semantics explicitly; do not claim case-insensitive literal matching without checking it. Paginate matching results instead of downloading every branch.

Keep MR restricted to branches; preserve exact names (including slashes/Unicode) and full commit SHA. Do not make unverified tag-search changes: retain tag support for shared callers and verify its behavior independently if shared search is changed. Update field copy to describe the actual search scope.

Likely owners: `features/ref-picker.tsx`, `features/forms.tsx`, `features/gitlab-api.ts` and focused tests under existing test directories. Add a separate component only if the picker boundary benefits from it.

### 3. Replace the app icon after visual review

The orange geometric fox candidate with git-branch negative space on purple is saved as `apps/mobile/assets/gitlab-mobile-icon.png` (1254×1254 opaque PNG). After visual review, normalize it to 1024×1024 and integrate it through `apps/mobile/app.config.ts`. Verify the PNG is 1024×1024 and fully opaque, inspect legibility at launcher size, and confirm resolved Expo config points to the intended asset. Use the durable Expo config/CNG path; do not edit generated native assets. A native rebuild is required for the installed launcher icon to change; JS export alone is not device acceptance.

### 4. Verify and document

Run focused picker/API and pipeline regression tests first (`pnpm --filter mobile test -- <test-path>`), then `pnpm verify` for the shared picker/API contract. Run existing CI/transport/security suites if those boundaries change. Inspect current test utilities before adding tests.

On the target iPhone, exercise both MR fields with many branches, search pagination, keyboard, long labels, VoiceOver, cancellation and reopening. Exercise the clarified pipeline reproduction separately. Follow [local iPhone build guidance](../../docs/iphone-local-build.md), reuse the owned Metro port, and stop processes started for this task. Report JS checks, native build and real-device results separately.

Update the smallest owning documentation section only if behavior or operating instructions change. Record unresolved live/native checks honestly in the delivery report. Review changes to shared query/transport contracts before finishing.

## Observable acceptance

- [x] MR source and target controls remain compact regardless of branch count; opening source does not push target below a long inline branch list.
- [x] A branch absent from the initial page can be found through server search and selected; matching results paginate with correct loading, empty, error and retry states.
- [x] Selection preserves exact name/kind/full SHA; cancel preserves committed value; MR source/target remain independent and validation still rejects equal branches or empty title.
- [x] Search changes reset pagination; delayed responses after search/project/account change or logout cannot replace current results or selection.
- [ ] Repository, schedule and pipeline picker callers preserve branch/tag behavior and mutation safeguards.
- [ ] Opening the reported project pipeline view shows its jobs with explicit loading/empty/error states; a job opens its correct details. The missing-list cause has focused regression coverage and a demonstrated repair on the relevant runtime.
- [x] Navigation regression tests cover every resource kind: pipeline ID 47/IID 12 opens 47; issues/MRs continue using IID and all other resources use ID.
- [x] Read retry targets the failed resource; no retry handler replays a mutation.
- [x] Native logs/artifacts are either demonstrated with the documented bounds or remain explicitly incomplete/blocked on native proof. Browser fallback and unit tests are not counted as completion.
- [x] Reviewed icon is an opaque 1024×1024 PNG, resolved Expo config selects it, and launcher appearance is verified after a native rebuild or explicitly reported as not yet device-verified.
- [x] Focused checks and `pnpm verify` pass, or existing failures are clearly reported without suppression.

## Risk and rollback

The main risks are shared picker regressions, stale async search results and misclassifying a deliberate transfer boundary as a UI bug. Test existing callers and delayed responses; keep the gate unchanged during diagnosis. If native runtime cannot meet transfer bounds, retain the gate and document the missing transport capability. Roll back scoped UI/query changes together if acceptance fails; never roll back by loosening security checks.

## Execution evidence

- [Pipeline repair](../reports/debugger-261104-0325-pipeline-jobs.md): regression reproduces ID/IID failure, then passes with scoped retries and jobs feedback.
- [Compact picker](../reports/ui-ux-designer-261104-0325-compact-ref-picker.md): server search, compact modal, caller compatibility and stale-request coverage.
- [Workspace verification](../reports/tester-261104-0328-pipeline-ref-verification.md): `pnpm verify` passed; follow-up tests close the paired MR integration and searched-page pagination gaps; native UX remains unverified.
- No phase files exist for this compact plan. Acceptance remains in this index; checked items reflect only evidence above. Unchecked composite items need their remaining integration or physical-device proof.

## Unresolved checks

1. Physical-device pipeline/jobs behavior and paired MR interaction, nonempty-search pagination, keyboard, VoiceOver, cancellation and reopening.
2. Native log/artifact delivery remains incomplete: no transport proof was produced and the gate remains disabled. A signed build alone cannot satisfy it.
3. Signed build/install and the retrieved installed launcher icon are verified in the final delivery report; device launch, Home Screen screenshot and UI behavior remain unverified while the phone is locked.
