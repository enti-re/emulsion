# Emulsion

A film camera for Android (Pixel first, iPhone later). The live preview runs a
GPU film shader, and every photo is developed at full resolution with the same
shader, so what you see is what you save.

> "Emulsion" is a working name. Check the Play Store before you commit to it.

## Stack

- **Expo SDK 58** (React Native 0.88, TypeScript), using a dev build, not Expo Go
- **VisionCamera 5** + **react-native-vision-camera-skia**: camera frames go straight to a Skia GPU canvas
- **@shopify/react-native-skia**: the film engine is one SkSL shader that runs on both Android and iOS
- **expo-media-library** / **expo-file-system**: saving developed photos

## Run it on your Pixel

You need Android Studio (SDK and platform tools) and USB debugging turned on.

```sh
npm install
npx expo run:android --device   # builds the dev client and installs it on the phone
```

After the first build, `npx expo start` is enough for JS changes. Rebuild only
when you add or upgrade a native package.

For iOS later: `npx expo run:ios --device` on a Mac. The code is already cross-platform.

## Project layout

```
App.tsx                     permission gate → camera
src/camera/CameraScreen.tsx live preview, stock picker, shutter, save
src/camera/PermissionGate.tsx
src/engine/stocks.ts        film stocks (the numbers that define each look)
src/engine/filmShader.ts    the SkSL film shader + uniform packing
src/engine/develop.ts       full-resolution develop: decode → upright → film → JPEG
src/ui/StockPicker.tsx      film-canister chips
```

## The film engine

`filmShader.ts` applies, in order: linear-light exposure → white balance →
halation (warm glow that bleeds from highlights) → S-curve contrast →
saturation → split toning → mono → faded blacks → vignette → grain (strongest
in the midtones, re-seeded every frame so it moves like real grain).

To make a new stock, add an entry in `stocks.ts`. Every value is documented in
the `FilmStock` type. Start by copying a stock and changing one thing at a time.

## Status

Checked here:

- TypeScript typecheck passes.
- The shader compiles, and it was rendered on a test scene with CanvasKit to
  check every stock (see `docs/stock-test.png`).

Not checked yet (do these first on the phone):

1. **Photo rotation.** `develop.ts` → `makeUpright`. Shoot portrait and both
   landscapes. If saved photos come out sideways, flip the rotation sign.
2. **Preview frame rate.** If the preview stutters, lower the halation cost
   (fewer taps) or pass `enablePreviewSizedOutputBuffers` to `<SkiaCamera />`.
3. **Lint.** `npx expo lint` (it needs to download its config the first time).

## Roadmap

1. Fine-tune the 5 stocks on real photos. The looks are the product.
2. Photo library: shots grouped by day, re-develop on another stock.
3. RAW capture (`capturePhotoToFile` with a DNG container) for real headroom.
4. Paywall: one-time unlock via RevenueCat (works on both stores).
5. Video with a film stock, then the iOS release.

## Getting builds onto your Pixel automatically

Two pipelines run on every push to `main`:

| Workflow | What it ships | Time | How it reaches the phone |
|---|---|---|---|
| `android-apk.yml` | A full APK (native + JS) | ~15–20 min | Obtainium installs new GitHub Releases |
| `ota-update.yml` | JS-only update via EAS Update | ~2 min | The app checks on open and reloads itself |

**Obtainium:** install it on the Pixel, tap *Add app*, paste
`https://github.com/enti-re/emulsion`, and turn on *Include prereleases*.

**Over-the-air updates:** add an Expo access token as the repo secret
`EXPO_TOKEN`. The next APK build links the app to an EAS project, commits the
link to `app.json`, and from then on every push also publishes an update.

When you add a native package, bump `version` in `app.json`. Updates only go
to builds with the same version, so an old APK never gets code it can't run.

The APK is signed with a debug key: fine for testing on your own phone. The
Play Store needs a proper upload key, so set one up before the first store release.
