---
title: Pipeline jobs repair and compact ref selection
date: 2026-11-03
summary: "Repaired pipeline identity and read retries, compacted ref selection, and installed signed iPhone build; physical acceptance remains open."
---

# Pipeline jobs repair and compact ref selection

## What happened

Pipeline list navigation preferred project IID over global pipeline ID, sending detail/jobs requests to the wrong resource. Resource-specific identity fixes that cause. Read errors now retry their own queries. Ref selection moved into a compact modal with server search and stale-request isolation. The generated icon and version 0.1.1/build 2 were integrated through Expo config.

## Evidence and decision

Workspace typecheck, lint and 137 unit tests passed. A timer cleanup warning was repaired in tests; the independent final picker/API rerun passed 10 tests without warnings. The signed Release build succeeded and installed-app metadata confirms version 0.1.1/build 2. Expo launch failed because the device was locked; physical UI checks are not claimed. A separately retrieved installed launcher icon confirms the intended design; no Home Screen screenshot is claimed. Follow-up tests exercise paired MR form validation and page 2 of nonempty server search. The local guide now omits the incompatible `--port` flag with `--no-bundler`.

The focused plan remains in-progress because physical interaction acceptance and native log/artifact transport proof are outstanding. Transfer and CI policy gates stay unchanged. Full evidence and coverage limits: [delivery report](../reports/project-manager-261104-0329-pipeline-jobs-delivery.md).

## Next steps

Launch after unlock, verify pipeline/jobs and paired MR search/pagination/keyboard/accessibility on device, and separately establish native transport evidence before enabling logs/artifacts. AgentWiki publish skipped; journal retained locally.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
