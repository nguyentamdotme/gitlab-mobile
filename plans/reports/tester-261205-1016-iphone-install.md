# GitLab Mobile Release build for iPhone

- Pushed application source at `8eb4137` to `origin/main`. The focused mobile tests passed 33 cases, and `pnpm verify` passed type checks, lint, and 137 tests.
- Regenerated the mobile iOS project and installed CocoaPods dependencies. Xcode 27.0 built and signed Release `0.1.1 (2)` with its JavaScript bundle embedded. Code signature verification passed. Native dependencies and Hermes emitted build warnings.
- The wired iPhone 16 Pro Max ran iOS 27.2.1. CoreDevice rejected installation because Developer Mode was disabled. The embedded profile did not include the connected phone. No Metro process was started.
- After the owner enabled Developer Mode, Xcode found the phone over USB and reported that it needed to be unlocked to enable development services.
- After the phone was unlocked, CoreDevice confirmed Developer Mode was enabled. Xcode automatic signing stopped with `No Accounts`. The existing profile covers the app and team, but no local profile for that app and team covers the connected iPhone. CoreDevice did not list GitLab Mobile among installed apps.
- The existing GitLab Mobile profile includes the iPhone XS Max among six devices. The requested switch to iPhone 16 Pro Max still requires Apple signing access. Disabling an old device in Apple Developer invalidates profiles that include it and does not free a device slot during the membership year. [Apple Developer device management](https://developer.apple.com/help/account/devices/disable-or-enable-a-device/)

## Installation with a different Apple account

- The new Personal Team could not register the original bundle identifier. Regenerated the native project using the existing `EXPO_PUBLIC_IOS_BUNDLE_ID` setting with `org.tani.gitlabmobile.local.iphone16` for this local build.
- Xcode built and signed Release `0.1.1 (2)`. The embedded profile includes the target iPhone 16 Pro Max and expires on December 12, 2026 at 05:44 UTC. Verified the application signature, matching profile entitlements, and the embedded JavaScript bundle.
- CoreDevice installed the app over USB and reported the expected bundle identifier, version, and build. No Metro process was started. iOS denied the first launch with a signing or trust error.

## iOS 27 startup crash

- On retry, CoreDevice accepted the launch, but the app process exited immediately. Two device crash reports showed `SIGTRAP` in UIKit's `UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption` on the main thread.
- Enabled Expo SDK 57's `ios.enableSceneSupport` through `expo-build-properties`. CNG now generates the scene manifest and delegates React Native startup to Expo's scene delegate. The generated app retains the `gitlabmobile` URL scheme. [Expo SDK 57 configuration](https://docs.expo.dev/versions/v57.0.0/sdk/build-properties/#pluginconfigtypeios)
- Frozen-lockfile install and `pnpm verify` passed, including 137 tests. Incremented the iOS build number to distinguish the repaired package from build 2 on the phone.
- Built and signed Release `0.1.1 (3)`, installed it over build 2 using the same bundle identifier, and launched it on the iPhone 16 Pro Max. CoreDevice confirmed the process was running and a device screenshot showed the GitLab connection screen. No Metro process was used.

## Unresolved

Live GitLab login and features were outside this startup check.
