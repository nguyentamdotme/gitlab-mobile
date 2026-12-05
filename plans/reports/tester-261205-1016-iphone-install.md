# GitLab Mobile Release build for iPhone

- Pushed application source at `8eb4137` to `origin/main`. The focused mobile tests passed 33 cases, and `pnpm verify` passed type checks, lint, and 137 tests.
- Regenerated the mobile iOS project and installed CocoaPods dependencies. Xcode 27.0 built and signed Release `0.1.1 (2)` with its JavaScript bundle embedded. Code signature verification passed. Native dependencies and Hermes emitted build warnings.
- The wired iPhone 16 Pro Max ran iOS 27.2.1. CoreDevice rejected installation because Developer Mode was disabled. The embedded profile did not include the connected phone. No Metro process was started.
- After the owner enabled Developer Mode, Xcode found the phone over USB and reported that it needed to be unlocked to enable development services.
- After the phone was unlocked, CoreDevice confirmed Developer Mode was enabled. Xcode automatic signing stopped with `No Accounts`. The existing profile covers the app and team, but no local profile for that app and team covers the connected iPhone. CoreDevice did not list GitLab Mobile among installed apps.
- The existing GitLab Mobile profile includes the iPhone XS Max among six devices. The requested switch to iPhone 16 Pro Max still requires Apple signing access. Disabling an old device in Apple Developer invalidates profiles that include it and does not free a device slot during the membership year. [Apple Developer device management](https://developer.apple.com/help/account/devices/disable-or-enable-a-device/)

## Unresolved

Sign in to an Apple Account for the existing development team in Xcode. Target the unlocked iPhone with automatic signing and device registration, then verify installation, installed version, and launch.
