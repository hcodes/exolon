# Remastered planet relocation — 28 November 2026

The user requested removing tiny planets from scenes crowded with panels and moving them to other levels. Screens20–21 had36px planets between full-width horizontal beams. Their saved masters now occupy88px frames in open sky:

| Planet | Previous screen/frame x,y,w,h | New screen/frame x,y,w,h | Unchanged third-page cell |
| --- | --- | --- | --- |
| Violet gas world | 20 / 108,34,36,36 | 41 / 136,8,88,88 | column0,row1 |
| Emerald world | 21 / 56,34,36,36 | 46 / 4,8,88,88 | column1,row1 |

Screen41 has no upper structures in this frame; screen46's panels and machinery are farther right. The original20–21 maps have no decorative planet blocks, so removing their painted backgrounds leaves ordinary dark stars between the panels. Only Remastered presentation changes. Maps, collisions, simulation, other platforms and all source PNGs remain unchanged.

The original [violet](../space-planets-18-22-2026-11-28/violet-gas-planet.png) and [emerald](../space-planets-18-22-2026-11-28/emerald-planet.png) masters retain their source hashes, alpha crops, aspect ratios and standard lower-sky shading. No new illustration, runtime transform, request, dependency or atlas slot is needed. Star reservations and paused-clock dust follow the new positions. Optional loading, fallback and sky transitions use the existing code paths.

[previous-space-planets.jpg](previous-space-planets.jpg) preserves the preceding third-page bytes. [manifest.json](manifest.json) records all42 assignments, source hashes, frames, four runtime page hashes and the hash of the preceding [phenomena manifest](../space-phenomena-36-39-2026-11-28/manifest.json). Historical manifests remain unchanged.

Run `node tools/graphics/space-backgrounds.mjs` explicitly to pack the third page from saved masters. Before writing, it verifies every source, the archived preceding page and all three other runtime pages. It also compares all RGBA channels of the eight unaffected third-page cells with the preceding page. Normal builds only copy the saved JPEGs. The atlas remains1536×2640, with ten768×528 cells.

Validation commands: `npm test`, `npm run build`, `npm run check:browser -- --remastered-space-only`, and `npm run check:browser -- --legacy-only`. The unit checks cover new page routing, missing-page fallback, no painted backdrop on20–21 and completely unobstructed88px frames. Browser checks inspect actual visible artwork, size, placement, both rendering scales,42 skies, unassigned screens, caches, paused effects, transitions and optional-page startup in Chromium, Firefox and WebKit. Browser legacy results do not establish physical-device testing.

Verification completed: all697 tests and production build passed. Remastered-space and legacy checks passed in Chromium, Firefox and WebKit. Initial shared-workspace attempts encountered concurrent dist rewrites; final checks used a separate source copy and local port8092, with only the browser-test server origin adjusted. Both relocated planets showed100% visible painted contribution at both scales. [preview.png](preview.png) shows the new41/46 compositions alongside the existing36–39 skies; it is a review capture, not a golden reference.
