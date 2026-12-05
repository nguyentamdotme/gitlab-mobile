# Resource navigation render error

## Outcome and scope

Render Dashboard and paginated resource screens inside the existing Expo Router tree. Preserve focus-dependent loading/polling, account query namespaces, auth/privacy guards, and public signatures. No navigation redesign, credential changes, native configuration changes, or dependency upgrades.

Acceptance: reproduce the exact exception with actual Expo Router navigation; repair both shared consumers; pass focused tests, workspace verification, and iOS JavaScript export. Device validation is separate.

## Scout and diagnosis

- pnpm TypeScript monorepo; mobile uses Expo SDK 57.0.26, Expo Router 57.0.24, React Native 0.86.3, TanStack Query, Jest.
- Root layout renders Expo Router Stack; tabs layout renders Tabs; Home renders Dashboard. Dashboard calls `useResource`; 10 other source consumers use that hook; `PagedList` shares its focus import.
- Existing seven core test suites cover auth, client, CI, contracts, notifications, security, transport; no navigation render regression test.
- Only relevant recent commit: `b7d46f4` (initial implementation), introducing the incompatible import with SDK 57. No uncommitted changes at task start.
- Exact symptom: `Couldn't find a navigation object. Is your component inside NavigationContainer?`
- Reproduction: `pnpm --filter mobile exec jest --runInBand --runTestsByPath src/components/__tests__/resource-navigation.test.tsx`. Rendering either shared consumer in a real Expo Router Stack fails at `ui.tsx:636` / `ui.tsx:661`.
- Expected: resource screens read their navigator focus and fetch when eligible. Actual: external React Navigation's `useNavigation` throws before fetching.
- Root cause: `ui.tsx:18` imports `useIsFocused` from external `@react-navigation/native`, whose context is separate from Expo Router's SDK 57 navigation implementation.
- Why now: the SDK 57 implementation already uses the SDK 56+ navigation boundary; first rendering these consumers exposes the incompatible import.
- Blast radius: Dashboard, project overview/repository, issue/MR details, pipeline/job details, environment/deployment/schedule details, ref picker, plus Projects/Inbox/project-resource paginated lists.
- Evidence: [Expo SDK migration](https://docs.expo.dev/router/migrate/sdk-55-to-56/) requires application navigation imports from Expo Router entry points; regression run reproduces the exact exception in both consumers (2 failed tests).
- Initial test harness also hit Lucide's ESM parse error; isolated unused icon rendering in this test. Navigation hooks and router remain real, with no navigation mocks.

## Repair and validation

Selected direct repair: import the same `useIsFocused` API from `expo-router/react-navigation`, as specified by Expo's migration table. Query eligibility, polling, pagination, cache namespaces, and abort-signal forwarding remain unchanged.

Status: repaired and verified in JavaScript/test environments.

- Focused regression: 7/7 pass; both consumers load under real Expo Router, stop automatic refetch while blurred, reload on return, and preserve logged-out/obscured/offline guards. Original two render tests failed with the exact reported exception before the one-line repair.
- `pnpm verify`: exit 0; workspace typecheck/lint pass; mobile 8 suites / 90 tests pass; notification service 1 suite / 21 tests pass. Existing delayed-response/account-switch/logout and persistence tests included.
- iOS JavaScript export: exit 0; 3409 modules; Hermes bundle and metadata generated at `/tmp/gitlab-mobile-navigation-export-261013`. This is neither a signed native build nor device validation.
- Initial broader check failed on unsupported Expo test pathname matchers; replaced them with visible screen assertions. No production change needed; full verification rerun passed.
- Independent review: no findings; score 9.5/10; reviewer reran 7 focused tests and diff whitespace check. Production diff changes only the import. Function signatures, cache keys, query eligibility/polling expressions, page handling, and abort propagation unchanged. Dedicated new tests do not separately prove polling timers or next-page behavior; existing source logic is unchanged.
- Docs impact: no new user workflow, setup, architecture, or public contract; evergreen docs unchanged.
- Progress: standalone bounded fix, no active implementation plan to sync. Source, regression tests, report left uncommitted. No dev server/container started; test/export processes exited.

Confidence: high; exact error reproduced and repaired using SDK-supported context, with no observed regressions.

## Unresolved questions

- Physical-device render not yet checked in this session.
