# Remastered phenomena 36–39 — 28 November 2026

Four transparent painted masters were generated with built-in ImageGen for the user's continuing Remastered background requests. The user rejected a distracting galaxy cluster and requested a simple eclipse instead. The galaxy study is preserved separately and is not shipped. [prompts.json](prompts.json) records exact prompts, screen assignments and frames. These illustrations are authored game presentation, not telescope photographs, historical evidence or golden references.

| Screen | Master | Clear rectangle x,y,w,h | Fourth-page slot |
| --- | --- | --- | --- |
| 36 | [eclipse.png](eclipse.png): quiet dark disc, compact gold corona | 188,30,62,62 | 7: x768,y1584 |
| 37 | [pillars.png](pillars.png): three branching dust columns | 88,6,150,94 | 8: x0,y2112 |
| 38 | [egg.png](egg.png): concentric shells and bipolar searchlight beams | 28,10,84,78 | 9: x768,y2112 |
| 39 | [aurora.png](aurora.png): small banded gas giant with a polar glow | 128,6,52,52 | 10: x0,y2640 |

The themes use visual descriptions from NASA: [Pillars of Creation](https://science.nasa.gov/asset/webb/webbs-new-view-of-the-pillars-of-creation-nircam/), [Egg Nebula](https://science.nasa.gov/asset/hubble/egg-nebula/) and [Jupiter's aurora](https://science.nasa.gov/missions/webb/nasas-webb-reveals-new-details-mysteries-in-jupiters-aurora/). No agency photograph is embedded or claimed as generated source art.

Uniform alpha-contain packing preserves complete shapes; the standard vertical shade keeps the lower movement area dark. The eclipse and auroral planet reserve stars over their silhouettes; diffuse nebulae retain live stars. Existing faint dust, paused visual time, reduced-motion behavior and450 ms sky crossfades remain. No structures, collision bodies, actors or rules change. The earlier eclipse on7 remains;36 is a compact calmer variation requested by the user.

Only `src/assets/images/remastered/art/space-phenomena.jpg` grows, from1536×2112 to1536×3168, eleven occupied cells and one spare cell. Global indices38–41 follow the previous38 scenes. All cells remain768×528. The four optional URLs/API fields, independent streaming and required-sprite readiness remain unchanged; the loader validates the new dimensions and keeps fallback scenery if the page is missing or malformed.

[manifest.json](manifest.json) records all42 source hashes and cells, four runtime hashes, alpha crops, exact clear frames and preceding manifest/page hashes. [previous-space-phenomena.jpg](previous-space-phenomena.jpg) matches the preceding [collision manifest](../space-collision-35-2026-11-28/manifest.json). Prior reports and source PNG bytes remain unchanged.

Explicit offline packing from repository root:

```sh
node tools/graphics/space-backgrounds.mjs
```

The installed Playwright Chromium encoder composes the saved JPEG. Before writing, the tool verifies the first three runtime page hashes and compares every RGBA channel in the previous seven occupied cells against the archived preceding JPEG. Normal builds copy saved bytes without image generation, archive reads or runtime manifests. No dependency was added.

Verification: `npm test`, `npm run build`, `npm run check:browser -- --remastered-space-only` and `npm run check:browser -- --legacy-only`. Unit fixtures cover dimensions/old-size rejection, exact slots, unassigned40, independent failures/orders and pure saved-map geometry. Browser checks cover whole-subject bounds, brightness above the dark lower field, dark eclipse core, cool polar aurora, at least98% visible matched-dust painted contribution, both raster scales, caches/fallback, pause/reset, sky fades, native reduced motion and held-page startup. Browser legacy checks do not establish physical-device testing.

[preview.png](preview.png) shows the four composed screens; [all-screens.png](all-screens.png) shows all42 selected skies. Review captures are not independent goldens.
