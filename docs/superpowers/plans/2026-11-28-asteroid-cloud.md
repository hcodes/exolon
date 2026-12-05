# Asteroid Cloud Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline.

**Goal:** Add a clearly visible asteroid cloud on Remastered34.

**Architecture:** Reuse alpha packing and existing fourth optional page; fill final slot5, preserving earlier cells and page contracts.

**Tech Stack:** TypeScript, Canvas2D, ImageGen PNG, offline Playwright JPEG packing.

**Spec:** ../specs/2026-11-28-asteroid-cloud-design.md

## Global Constraints

Only Remastered. Preserve maps, structures, prior sources/manifests, earlier pixel composition and four-page lazy loading. No dependencies, commits or deployment.

## Review Focus

- Slot5 and screen34 map correctly;35 retains original sky.
- Sparse far rocks remain visible without resembling bright bullets.
- Complete cloud fits the actual clear upper window.
- Earlier five fourth-page cells retain decoded pixels.
- No loader, pause, transition or actor behavior changes.

### Task1: Author and verify the asteroid cloud

**Files:** new originals/images/remastered/space-asteroids-34-2026-11-28/ source/prompt/manifest; tools/graphics/space-backgrounds.mjs; src/view/remastered-space.ts; unit/browser space fixtures; resource README and CHANGELOG.

- [x] Generate and inspect one transparent cloud; preserve source/prompt and prior fourth page.
- [x] Add failing exact-cell, fallback/boundary and saved-geometry fixtures; confirm RED.
- [x] Append index/reservation/dust, pack six cells to unchanged fourth-page dimensions; confirm GREEN and exact earlier pixels.
- [x] Capture screen34 and all37 selected skies; verify size/visibility/cache/fallback/transitions at both scales in all three browsers.
- [x] Run npm test/build and legacy checks, inspect hashes/links/diff/Git locks, update documentation.

Verification completed: npm test passed all formatting/type/lint/unused checks and692 tests; production build passed. Space and legacy scenarios passed in Chromium, Firefox and WebKit, including native reduced motion, crossfades and held-page readiness. The72 focused atlas/geometry tests passed after three observed RED failures. Screen34's selected subject region was geometrically clear and retained100% measured painted contribution at both scales in all three browsers. All five earlier fourth-page cells retain every decoded pixel; first-three JPEG bytes remain unchanged. All37 source hashes, four runtime hashes, archived preceding page, documentation links and diff whitespace verified; no Git locks. Final gameplay capture inspected. Physical legacy devices were not tested.
