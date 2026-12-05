---
title: Fix Expo Router resource navigation context
date: 2026-10-12
summary: "Use Expo Router's navigation hook to repair resource-screen render errors; real-router regressions and workspace checks pass."
---

# Fix Expo Router resource navigation context

## What happened
Dashboard threw "Couldn't find a navigation object. Is your component inside NavigationContainer?" from useResource. PagedList shared the same incompatible external React Navigation import. Both real-router regression tests reproduced the exact exception before the fix.

## Decision
Import useIsFocused from expo-router/react-navigation, as required by SDK 56+ migration. Keep query guards, polling, account namespaces and pagination unchanged. Add seven integration cases using real Expo Router navigation; isolate app state and unused icons in the harness.

## Validation
pnpm verify passed: workspace typecheck/lint, 90 mobile tests, 21 notification-service tests. iOS JavaScript export passed. Independent review found no code defects. Test harness initially encountered Lucide ESM parsing and unsupported pathname matchers; corrected fixture setup/assertions without production workarounds.

## Next steps
Reload the app on the device to check the repaired Home screen. No signed native build or physical-device validation performed. Changes left uncommitted; evidence in plans/reports/fix-261013-0058-resource-navigation.md. AgentWiki publish skipped.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
