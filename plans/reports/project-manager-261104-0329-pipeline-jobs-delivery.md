# Pipeline jobs, compact refs and iPhone delivery

Status: implementation and installation complete; physical interaction acceptance remains open.

## Delivered

- Pipeline routes use global ID; issue/MR routes retain IID. Jobs have loading/empty/error feedback; retries repeat their failed read without replaying mutations.
- Shared ref picker is compact, with a modal, debounced server branch/tag search, pagination, cancellation and account/project isolation. Existing caller contracts remain intact.
- Built-in image generation produced an orange geometric fox with git-branch negative space on deep purple, without text or Expo branding. The 1254×1254 source was normalized to an opaque 1024×1024 PNG at `apps/mobile/assets/gitlab-mobile-icon.png` and integrated through durable Expo config; app version 0.1.1, build 2.
- iPhone guide removes the incompatible `--port` / `--no-bundler` combination. Accepted plan wording and evidence-backed checkboxes reconciled; plan remains in-progress.

## Verification

- [Pipeline report](debugger-261104-0325-pipeline-jobs.md): 45 tests across pipeline navigation, existing resource navigation, CI and transport passed; mobile typecheck and scoped lint passed.
- [Picker report](ui-ux-designer-261104-0325-compact-ref-picker.md): 10 focused picker/API tests, mobile typecheck and scoped lint passed.
- [Workspace report](tester-261104-0328-pipeline-ref-verification.md): `pnpm verify` passed typecheck, lint and all 137 unit tests. The full run emitted a VirtualizedList `act` timer warning; test-only cleanup was corrected without suppression, then an independent final picker/API rerun passed all 10 tests across 2 suites without warnings. Production code is unchanged from the installed build. This does not include dependency audit, PostgreSQL integration, live GitLab or native interaction acceptance.
- Controller reports signed native Release build succeeded: 0 build errors, 43 warnings, predominantly missing `.pcm` debug-symbol cache and an Expo strip-script warning. Expo command exited 1 during launch because the iPhone was locked; this is distinct from compilation/signing and installation.
- Purpose-built `xcrun devicectl device info apps` inspection confirms installed version 0.1.1, build 2 using the existing bundle ID. Installed launcher icon retrieved through `devicectl device info appIcon` at 60×60 points, scale 3: the non-placeholder 180×180 PNG visually confirms the orange fox/git-branch design on purple. This is installed-icon evidence, not a Home Screen screenshot. Launch/screenshot pending unlock. No Metro listener on project port 8081; no task-owned background process remains after Expo exited. Device lock-state inspection still reports passcode required, so launch awaits unlock.
- Direct reading of DerivedData build metadata was blocked by the repository hook's build-path rule. The hook was not bypassed; installed-app inspection supplied independent installation evidence.
- Plan reindex succeeded. `ak plan validate` reports no `phase-NN-*.md` files; the compact accepted plan owns its acceptance checklist directly. No artificial phase documents were added solely to satisfy that structural check.

## Remaining acceptance

Physical-device pipeline/jobs and paired MR interactions, search pagination, keyboard, VoiceOver focus and cancel/reopen remain unverified. Follow-up automated tests now cover the actual MR form’s independent selections, cancellation, empty-title/same-branch rejection and valid confirmation, plus page 2 of a nonempty server search. Installed launcher icon metadata/image is verified separately; no Home Screen or in-app interaction screenshot is claimed.

Native log/artifact transport remains incomplete and gated. No new native streaming/cancellation, credential-safe redirect, memory-cap or binary-integrity proof was produced. Signed build/install is not evidence to enable this gate. CI policy and write safeguards remain unchanged.

## Unresolved questions

- Can launch and physical interaction checks proceed after the connected iPhone is unlocked?
- Native log/artifact acceptance still requires its separate target-runtime proof before enablement.
