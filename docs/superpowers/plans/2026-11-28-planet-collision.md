# Planetary Collision Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline.

**Goal:** Add a dramatic but bounded two-planet impact on Remastered35.

**Architecture:** Append fourth-page slot6, expand the same JPEG to1536×2112, preserve prior cell pixels and page APIs; pulse a faint bounded shockwave on visual time.

**Tech Stack:** TypeScript, Canvas2D, ImageGen alpha PNG, offline Playwright packing.

**Spec:** ../specs/2026-11-28-planet-collision-design.md

## Global Constraints

Only Remastered. Keep map/rule/structure ownership, earlier sources/hashes, four optional URLs and loading/disposal semantics unchanged. No new dependencies, commits or deployment.

## Review Focus

- Former fourth-page height1584 must fail locally without blocking other pages.
- Local slot6/global37 maps only35;36 remains unpainted.
- Both damaged worlds and bright collision seam remain recognizable at game size.
- Shockwave stays inside the clear upper-right region and freezes with visual time.
- Earlier six cell pixels and first-three page bytes remain identical.

### Task1: Author and integrate the impact

**Files:** archive space-collision-35-2026-11-28 source/prompt/manifest; tools/graphics/space-backgrounds.mjs; src/services/remastered-artwork.ts; src/view/remastered-space.ts; unit/browser artwork/space fixtures; resource README and CHANGELOG.

- [x] Generate and inspect the collision master; preserve prompt and previous page.
- [x] Add failing dimension/cell/boundary/geometry fixtures; confirm RED.
- [x] Update loader height, append frame/dust/shockwave and pack seventh cell; confirm GREEN and prior pixels/hashes.
- [x] Capture actual scene and verify impact core/bounds/visibility, animation, fading/cache/fallback at both scales across three browsers.
- [x] Run npm test/build and legacy checks; verify docs/links/diff/Git locks and complete documentation.

Verification completed: all formatting/type/lint/unused checks and693 tests passed; production build passed. Space and legacy scenarios passed in Chromium, Firefox and WebKit, including cold/warm bodies, bright impact core, both scales, paused effects, sky fades, native reduced motion, cache/fallback and held-page readiness. Read-only review found no actionable issue. All38 source hashes, four runtime hashes and the archived preceding page/manifest match. Earlier three JPEG bytes and all six preceding cell decoded pixels remain identical. Minimum measured impact contribution was99.94%; saved geometry is completely clear. Final gameplay capture, local links, diff whitespace and absence of Git locks checked. Physical legacy devices were not tested.

Ruling: the first packing at y2 caused17 minor channel differences at the old JPEG bottom border through chroma interpolation. Final frame y6 and shockwave center y31 preserve a full dark MCU row while staying in the map's clear window. The packer now automatically compares every previously occupied cell before writing the page; zero differences confirmed. Source PNG bytes and historical hashes remain unchanged.
