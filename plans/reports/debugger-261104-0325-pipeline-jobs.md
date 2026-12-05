# Pipeline jobs navigation and retry repair

Status: DONE (source and JS checks); target-device confirmation is owned by the controller.

## Cause and repair

The project resource row used `Number(item.iid || item.id)` for every resource. GitLab pipeline payloads preserve both global ID and project IID; a pipeline `{id: 47, iid: 12}` therefore opened `/pipelines/12` and queried the wrong pipeline's jobs. Only issue and merge-request detail endpoints use IID. The row now selects IID for those two resources and ID for all other resource kinds.

Pipeline detail previously sent every read-error retry to pipeline metadata, while job detail sent trace retry to job metadata. Each notice now retries its own query; jobs show explicit loading and empty-page feedback beside their section. Mutation errors remain displayed without a misleading read retry. Native transfer verification gates and mutation execution paths are unchanged.

## Changed files

- `apps/mobile/src/app/projects/[projectId]/[resource]/index.tsx`
- `apps/mobile/src/features/pipelines/ci-detail.tsx`
- `apps/mobile/src/components/__tests__/pipeline-navigation.test.tsx` (new)

The existing `resource-navigation.test.tsx` and pre-existing shared UI changes were not edited.

## Evidence

The new suite renders actual ResourceList, UI primitives, query hooks, PipelineDetail and JobDetail through an Expo Router navigator. Read transport and mutation/transfer boundaries use test doubles. Before production changes: 14 failures and 2 passes; the differing pipeline identity assertion recorded expected `/projects/5/pipelines/47`, actual `/projects/5/pipelines/12`. After repair: all 16 tests pass.

Coverage includes all seven resource kinds, global pipeline ID propagation to both metadata and jobs requests, opening the selected job and its failure reason, loading/empty feedback, jobs/bridges/summary/detailed-report retries, trace retry, and absence of a read retry on mutation errors.

Final checks:

- `pnpm --filter mobile test -- pipeline-navigation.test.tsx resource-navigation.test.tsx ci.test.ts transport.test.ts`: 4 suites, 45 tests passed.
- `pnpm --filter mobile typecheck`: passed.
- Scoped ESLint for all three changed files: passed.

No full workspace verify or native build/install was performed by this delegate. A first typecheck caught an unknown-valued mutation-error JSX condition; boolean coercion repaired it before the final successful checks. Unit tests do not establish native streaming, native artifact transport, or device UX acceptance.

## Unresolved checks

- Controller: full workspace checks, review, signed build/install and device behavior.
- Native log/artifact transport remains intentionally gated pending its separate native evidence requirements.
