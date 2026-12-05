# Remastered Reference Artwork Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement the following tasks in this session. Do not commit, push or deploy.

**Goal:** Integrate the four supplied visual references into playable Remastered scenes.

**Architecture:** Three saved PNG atlases provide static scenery, machinery and rigged hero textures. An optional background image loader and the existing graphics selection lifecycle install them into the Remastered renderer, which retains its playable procedural fallback and animated Canvas layers.

**Tech Stack:** TypeScript, Canvas 2D, existing Preact/Rolldown/Playwright; no new dependencies.

**Spec:** docs/superpowers/specs/2026-11-26-remastered-art-design.md

## Global Constraints

- Preserve user changes, existing maps/model/timing, source golden data and all other platform renderers.
- Keep local PNGs versioned by versionAssetUrl; never load originals at runtime.
- Support scale 2/4, legacy ES5 and Safari 9 Canvas APIs.
- Do not commit, push or deploy. Work in the current requested workspace with its existing changes.

## Review Focus

- No atlas requests on the landing page or unrelated platform selection.
- Pending or failed artwork must not change controls, simulation or newer selection.
- Disposal must prevent late installs and UI updates.
- Sprite openings and foreground layering must preserve visibility through chambers.
- Cached artwork must update after destruction/pickup/reset without retaining old layers.

### Task 1: Saved artwork and selection lifecycle

**Files:** src/assets/images/remastered/, originals/images/remastered/, src/services/remastered-artwork.ts, src/types/graphics.ts, src/controllers/optional-graphics.ts, src/controllers/application.ts, tests/unit/optional-graphics.test.ts.

**Interfaces:** loadRemasteredArtwork(document: Document): Promise<RemasteredArtwork | null>; optional installer artwork { load, install }; renderer.setRemasteredArtwork(data: RemasteredArtwork).

- [x] Add tests for lazy shared loading, disposal and failed artwork fallback. Run them before implementation and observe failure.
- [x] Save generated atlas bytes and reference provenance. Implement the optional image loader and guarded installer, then wire application and renderer.
- [x] Run the targeted unit tests and TypeScript checks; expect success.

### Task 2: Render reference scenery and HUD

**Files:** src/view/remastered-art.ts, src/view/remastered-renderer.ts, src/view/remastered-scene.ts, src/view/remastered-sprites.ts, src/view/astronaut.ts, tests/browser/remastered-artwork.ts, tests/browser/run.ts, tests/browser/split.ts, src/assets/README.md, originals/README.md, CHANGELOG.md.

**Interfaces:** createRemasteredArt(document, images) draws atlas regions and cached tinted surfaces; scene functions accept optional art; renderer installs art and resets stationary caches.

- [x] Add a browser scenario covering actual asset loading, transparent openings, all-screen rendering and disposal/selection races; run against the current implementation and observe the missing-artwork failure.
- [x] Integrate atlas scenery at existing coordinates, retain dynamic effects and fore/background order, match the neon framed HUD and white suit.
- [x] Inspect representative screenshots and fix visible defects. Run artwork, cache, machinery, graphics modes and legacy scenarios in supported engines.
- [x] Update resource documentation, prompt/provenance and changelog. Run npm test, npm run build and review only this task's diff.

## Completed verification

- `npm test`: 582 tests passed; formatting, both TypeScript projects, ESLint, Stylelint and Knip passed.
- `npm run build`: production modern and legacy bundles built successfully.
- Chromium, Firefox and WebKit: `--remastered-artwork-only`, `--remastered-cache-only`, `--machinery-only`, `--graphics-modes-only`, `--split-only`, `--legacy-only` and `--platform-picker-only` passed sequentially.
- The new scenario covers all 125 screens, 44 cached/uncached frames per engine, 100 textured gait poses, transparent openings, animated portal scans, malformed/missing PNGs, a pending direct launch, late selection and disposal. Existing cache coverage retains 764 frames per engine and independent pixel expectations.
- Updated stale test setup to close the modal Settings before live-switch assertions and divider drags, and activate Split title music with a keyboard gesture because a touch title gesture now starts gameplay. No production input/menu behavior changed.
- Nine saved PNG hashes and new local documentation links verified. No historical golden/provenance hashes changed. Physical device performance remains unverified.
