# GitLab Mobile Release build for iPhone

- Pushed application source at `8eb4137` to `origin/main`. The focused mobile tests passed 33 cases, and `pnpm verify` passed type checks, lint, and 137 tests.
- Regenerated the mobile iOS project and installed CocoaPods dependencies. Xcode 27.0 built and signed Release `0.1.1 (2)` with its JavaScript bundle embedded. Code signature verification passed. Native dependencies and Hermes emitted build warnings.
- The wired iPhone 16 Pro Max ran iOS 27.2.1. CoreDevice rejected installation because Developer Mode was disabled. The embedded profile did not include the connected phone. No Metro process was started.
- After the owner enabled Developer Mode, Xcode found the phone over USB and reported that it needed to be unlocked to enable development services.

## Unresolved

With the phone unlocked, target the connected iPhone with Xcode automatic signing and device registration. Verify installation, installed version, and launch on the phone.
