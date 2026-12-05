# Shared Remastered artwork implementation plan

**Goal:** Improve all 125 Remastered screens through shared sprites while preserving original object composition and overlap.

**Architecture:** One optional fixture atlas supplements the existing shared art. A pure cached layout adapter derives stable object bounds and final cell ownership from the saved world; scene and foreground rendering apply separate masks.

**Spec:** ../specs/2026-11-28-remastered-level-layout-design.md

## Tasks

- [x] Split the supplied 6400×910 atlas into 125 lossless 256×176 references; preserve the original and credit. Generate individual style studies, then follow user steering to unique shared assets instead of repeated full-screen textures.
- [x] Add independent unit fixtures for source placement, wrapped origins, marker inheritance, foreground masks, destruction/collection, cache identity and all125-screen coverage. Implement the pure layout adapter.
- [x] Generate and preserve the shared transparent fixture atlas and prompt/hash provenance. Add dimension-checked optional loading, reusable sprite crops and procedural fallback tests.
- [x] Reproduce the portal-opening ownership regression in Chromium using opaque replacement art. Integrate original-order rendering with independent scene/foreground cell masks and new unique sprites.
- [x] Verify shared assets, actual visuals, full test/build and relevant Chromium/Firefox/WebKit scenarios, including legacy. Review the integration independently and address material findings.
- [x] Record the exact all-screen composition audit and completed checks. Preserve unrelated changes; do not commit, push or deploy.

## Verification results

- `npm test`: all 598 tests passed; formatting, TypeScript, ESLint, Stylelint and Knip passed.
- `npm run build`: production modern/native/legacy output built successfully.
- `--remastered-artwork-only`: Chromium, Firefox and WebKit passed, including 125-screen layout/ownership coverage, 1245 visible objects, 27371 owned cells, fixed overlap/opening fixtures, all three crystal rows, 44 cached atlas frames per engine, turret recoil, clear openings and loading/disposal/fallback checks.
- `--machinery-only`, `--graphics-modes-only` and `--legacy-only`: Chromium, Firefox and WebKit passed.
- `--remastered-cache-only`: Chromium and Firefox passed 764 frames each. **WebKit remains failing the strict procedural-fallback pixel comparison**, with an observed 18/255 difference at an antialiased spacecraft shoulder edge (final-source first failure: screen 005, scale 2, tick 0, channel 142420). A separate screen 099 destruction variant differed in four edge channels. Mask bypass, path reset, self-copy and bounded readback experiments did not establish a safe fix. The thresholds and independent expectations remain unchanged; all actual-atlas cache comparisons pass.
- A fresh independent subagent review found no actionable integration issue. All 125 map cells were also audited for object-bound coverage and barrel ownership.
- Verified original map/world hashes, 125 source-crop hashes, 125 actual-renderer preview hashes, exact archive/active/dist fixture bytes, offline catalog links and clean diff whitespace. No Git locks were present. No commit, push or deployment.

The generated reference studies were superseded by the user's request to reuse unique sprites. All 125 screens now use shared resources; the 125 renderer previews and per-screen composition audit are retained for review. Entirely hidden, never-witnessed geometry is not inferred.
