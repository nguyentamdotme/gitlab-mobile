# iPhone local rebuild

## Summary

- Rebuilt, signed, installed, launched local Release on connected iPhone XS Max, iOS 18.7.10.
- Xcode 27.0; app 0.1.1 (2); existing bundle ID `org.argonti.gitlabmobile` retained.
- Used current workspace changes; no source edits for this task.

## Evidence

- Regenerated CNG from `apps/mobile` with `EXPO_PUBLIC_IOS_BUNDLE_ID=org.argonti.gitlabmobile`; CocoaPods installed by Expo.
- `expo run:ios --device <connected-device> --configuration Release --no-bundler`: succeeded, 0 errors, 2 warnings.
- Warnings include Expo Dev Launcher build script dependency analysis; no warning suppression or native workaround applied.
- `devicectl`: installed app version confirmed; launch succeeded.
- Mobile TypeScript check passed; 11 unit suites, 116 tests passed.
- Initial test invocation incorrectly passed `--watch=false` after a positional separator and found no tests. Corrected to `pnpm --filter mobile test`; all tests passed.
- No listener on Metro port 8081 after installation. No persistent dev server started.

## Limits

Launch confirmation does not establish GitLab live behavior, push, native transfer, performance, or soak gates. No publication or release-gate change.

## Unresolved questions

None for build/install request.
