# Compact ref picker delivery

Status: DONE

Changed `apps/mobile/src/features/ref-picker.tsx` and compatible optional fourth search argument on `GitLabApi.branches` / `tags`. No forms, auth, CI policy, transfer gates or shared UI edits.

The field stays collapsed; native modal contains a safe-area, keyboard-aware virtualized list, branch/tag controls where permitted, search, current-page navigation, empty/loading/error/retry feedback, cancel and exact selection. Native modal captures interaction while open. Dismiss restores trigger focus on iOS. Source/target retain existing caller state and validation.

Search trims surrounding whitespace and debounces 300 ms; previous results are unmounted immediately during a changed term. Query identity contains kind, project, normalized search and page, plus existing account namespace. Search/kind resets pagination through a keyed results component; account generation/project changes reset the whole picker. AbortSignal continues through the API; late results cannot appear as another query's results. Selection checks live session generation.

Both official APIs document search support and prefix/suffix anchors; UI explains anchors, leaves matching to GitLab and does not claim case-insensitivity:
- https://docs.gitlab.com/api/branches/
- https://docs.gitlab.com/api/tags/

Validation: 9 focused tests passed across `ref-picker.test.tsx` and `ref-api.test.ts`; scoped ESLint and mobile TypeScript checks passed. Coverage includes compact state, cancel, exact Unicode/slashed names and full SHA, search beyond current page, pagination reset, tags, delayed search and delayed account/project/logout requests, failed read retry/empty, API query encoding and legacy callers without search.

Native build/installation, keyboard ergonomics, VoiceOver focus and real-device interaction remain parent delivery checks; unit tests do not claim device acceptance. Full workspace verification delegated to parent/tester.

Follow-up coverage: actual `CreateResource` MR form now exercises paired source/target independence, cancel in each field, missing title rejection, equal-branch rejection, and valid distinct refs reaching confirmation with exact source SHA. Only mutation execution boundary is stubbed; real form validation and pickers run. Search pagination regression now explicitly loads page 2 with nonempty `^release` query and proves the same search parameter is retained. Focused total: 10 tests passed across two suites; scoped ESLint and TypeScript passed. No production edits in this follow-up.

Timer cleanup correction: picker tests now use Jest fake timers (Testing Library advances debounce/query/list timers inside its async act boundaries). Teardown explicitly awaits component cleanup, clears the query client, flushes pending timers inside `act`, then restores real timers. This replaces the nondeterministic 60 ms real-time teardown sleep. Both focused suites pass, 10 tests, without console warnings; scoped ESLint passed. No production or console suppression changes.
