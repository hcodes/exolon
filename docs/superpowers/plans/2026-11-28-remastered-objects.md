# Remastered Object Artwork Implementation Plan

**Goal:** Redraw the static Exolon object set from original silhouettes as high-resolution colored artwork and integrate shared reduced sprites throughout all 125 screens.

**Approach:** 35 shared object families cover 54 static source blocks. The existing mine and moving pump retain the operations artwork. Replace the three old static atlases with one 1536×1536 objects atlas; retain hero, enemies, operations and optional space assets. Preserve source maps, geometry, masks, controls and simulation. Use saturated original hue families, dark cavities and restrained highlights.

- [x] Audit original source subjects, reuse and silhouettes; export native and enlarged references with hashes.
- [x] Generate one transparent high-resolution master per unique family with built-in ImageGen; inspect silhouette, material, hue and real openings.
- [x] Archive prior static atlases; pack 35 masters into shared 256px cells with source-relative alpha bounds and no runtime archive reads.
- [x] Integrate complete bitmap dispatch, verified repeats and palette variants. Preserve separate moving barrels, flame geometry/thermal colors, real portal glass and 800ms fades.
- [x] Produce an 8-bit/master/game-size comparison catalog from actual runtime rendering, including all 55 visible static source records and the reused mine.
- [x] Verify coverage, unchanged original bytes and excluded actor/effect assets, all 125 ownership masks, open interiors, cache/reset, nozzle attachments, portal lenses and recoil. Run npm test and production build, then Chromium/Firefox/WebKit artwork checks and legacy checks on a fixed build snapshot.

**Validation:** 630 unit tests plus formatting, TypeScript, ESLint, Stylelint and Knip passed; production build passed. Full artwork and fixed-snapshot legacy scenarios passed in Chromium, Firefox and WebKit. The runtime comparison contains 55 block records (54 new static mappings plus the reused mine), with 59 verified PNG captures. Independent read-only review found no actionable correctness issues. Browser checks do not establish physical-device compatibility.

**Ownership:** Root owns generation, packing, provenance and documentation. The inventory worker owns source exports and the comparison archive. The integration worker owns object rendering, types, loading and existing typed fixtures. The verification worker owns new object coverage and browser tests. All preserve unrelated workspace edits. No commits, pushes, deployment or new dependencies.
