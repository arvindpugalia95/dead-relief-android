# Dead Relief for Android

3D zombie shooter. Download **DeadRelief.apk** from the latest release and open it on an Android 8+ phone.

- `src/` the game (three.js, everything generated in code)
- `android/` the small Android app that shows it full screen, offline
- `build.mjs` bundles the game into one page, `build-apk.sh` packs and signs the APK
- Every push to `main` builds the APK, plays it on a virtual phone and publishes a release

The signing key lives in a draft release called **signing-key**, visible only to the repo owner. Do not delete or publish it: without it, updates cannot install over the old version.
