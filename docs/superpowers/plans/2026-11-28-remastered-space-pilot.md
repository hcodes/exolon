# Remastered Space Pilot Implementation Plan

> Implement in this session with superpowers:executing-plans. Do not commit or publish.

**Goal:** Add mixed painted/animated backgrounds to Remastered stage-opening screens 1, 26, 51, 76 and 101.

**Architecture:** Optional JPEG atlas on RemasteredArtwork, loaded independently after required sprites by the guarded optional installer. RemasteredArt selects a panel; remastered-scene caches the painted base and draws deterministic live accents above it.

**Tech Stack:** Existing TypeScript, Canvas 2D, Playwright; built-in imagegen for saved artwork.

**Spec:** ../specs/2026-11-28-remastered-space-pilot-design.md

## Constraints and review focus

- Preserve unrelated working-tree edits, original maps, timing, existing foreground and title.
- Validate exact decoded atlas dimensions; missing or malformed optional atlas must retain playable scenery.
- Scope panel selection to integer screen indices 0, 25, 50, 75 and 100; every non-opening screen keeps its existing background.
- Changing screens, replacing artwork and disposing the renderer must release cached layers.
- Reuse the existing guarded loading lifecycle and versioned asset URLs; no new runtime dependencies.

## Tasks

- [x] Generate five independent images, preserve source bytes and prompts, assemble a 768 × 2640 JPEG atlas offline.
- [x] Add failing unit checks for optional atlas loading and panel selection, then implement the artwork service/type/view changes.
- [x] Integrate the cached backdrop and subtle deterministic atmospheric accents without changing model state.
- [x] Add a targeted browser scenario for five scenes, both rendering scales, cache invalidation, live animation, other screens and missing artwork. Capture a review contact sheet.
- [x] Update resource documentation and CHANGELOG; run npm test, npm run build, targeted browser and legacy scenarios; inspect the final diff and Git locks.

## Verification record

- All 603 unit tests and formatting, TypeScript, ESLint, Stylelint and Knip checks passed through `npm test`.
- `npm run build` produced the modern and legacy production bundles.
- `--remastered-space-only`, `--remastered-artwork-only` and `--legacy-only` passed in Chromium, Firefox and WebKit. The space scenario covers independent dust animation, frozen visual time, cache release, artwork replacement, non-opening screens and startup with the optional JPEG request held.
- Independent review identified optional scenery delaying required sprite readiness; the installer now starts optional enhancement independently and guards late installation after disposal. Its regression test passed RED→GREEN. The animation assertion now isolates the new dust contribution.
- The final user clarification places the five paintings only at screens 1, 26, 51, 76 and 101. Panel selection was checked RED→GREEN against those exact indices and adjacent screens.
- Source PNG and runtime atlas hashes match the archived manifest. The final contact sheet is preserved with the originals. No commits, pushes or deployment were performed.
