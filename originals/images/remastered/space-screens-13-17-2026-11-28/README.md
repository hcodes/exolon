# Remastered space screens 13–17 — 28 November 2026

Five newly authored painted cosmic backgrounds continue the mixed bitmap/Canvas style only in Remastered. They are presentation assets, not historical platform evidence or golden references. Exact built-in ImageGen requests are preserved in [prompts.json](prompts.json). Source PNGs remain untouched; the initial nebula study is retained alongside its positioned revision.

| Screen | Subject | Active source | Geometry choice |
| --- | --- | --- | --- |
| 13 | Interacting spiral galaxies and tidal bridge | [interacting-galaxies.png](interacting-galaxies.png) | Compact upper pair, above the left platform and right upper chamber |
| 14 | Turquoise/amber planetary nebula | [ring-nebula-positioned.png](ring-nebula-positioned.png) | Upper right, beyond the raised sphere chamber |
| 15 | Blue/gold meteor stream | [meteor-stream.png](meteor-stream.png) | Separate narrow trails in the upper gap between chambers |
| 16 | Protoplanetary dust disk | [protoplanetary-disk.png](protoplanetary-disk.png) | Broad inclined ellipse above the right machine |
| 17 | Red supergiant with prominences | [red-supergiant-small.png](red-supergiant-small.png) | Compact upper-left star with clear loops above the turret |

The [nebula placement edit](ring-placement-prompt.json) reduces the initial [ring-nebula.png](ring-nebula.png) and moves its complete filament shell clear of screen 14's raised object. All runtime panels still occupy the full 256×176 playfield, with no per-screen destination shrinking or offset. Earlier sixteen assignments, map bytes, structure masks and gameplay rules remain unchanged. Dust and stars use the existing paused visual clock; the lower playfield remains dark.

Runtime retains the byte-identical 1536×3168 base `space.jpg` and extends the independently loaded optional `space-extra.jpg` to 1536×2640: nine painted cells plus one unused black cell. Each cell is 768×528. New atlas indices 16–20 use extension rows 2–4. Each image remains below the existing per-image dimension and pixel budget; no third request or new dependency is added. Missing/malformed extension data keeps its screens on their original sky and decorative planets, without delaying launch or the base page. Existing out-of-order loading and disposal guards remain in place.

[manifest.json](manifest.json) records the complete 21-screen assignment, page/cell coordinates, original PNG hashes and saved JPEG hashes. [previous-space-extra.jpg](previous-space-extra.jpg) preserves the prior four-panel extension byte-for-byte, matching the previous [expansion manifest](../space-expansion-2026-11-28/manifest.json). Earlier manifests stay unchanged. Sources use the existing uniform contain packing and lower-field gradient, with no runtime archive reads.

Repack explicitly from the repository root:

```sh
node tools/graphics/space-backgrounds.mjs
```

This offline tool uses the installed Playwright Chromium encoder; browser versions can produce different JPEG bytes. Normal builds only copy saved src assets and content-version their URLs.

Verification uses `npm test`, `npm run build`, `npm run check:browser -- --remastered-space-only` and `npm run check:browser -- --legacy-only`. Unit fixtures assert exact atlas cells, new extension dimensions, old-size rejection, independent page loading/failure, untouched boundaries and clear subject regions against saved structure bounds. Browser checks cover all 21 selected screens, screen 18 and other untouched boundaries, two raster scales, animation/frozen time, cache reuse/reset and held-page launch. Painted visibility compares the composed scene with matching isolated painted/flat skies under identical translucent dust, so lighting attenuation is not mistaken for foreground occlusion. Main regions for the new scenes must retain at least 98% of their painted contribution.

[preview.png](preview.png) shows the five new gameplay compositions; [all-screens.png](all-screens.png) shows all 21 painted scenes. These captures are review artifacts, not goldens. Automated legacy-browser runs do not establish physical Safari 9 device testing.

## Smaller screen 17 object

The user requested a smaller red object. [red-supergiant-small.png](red-supergiant-small.png) reduces the body and both prominence loops to approximately two thirds of the prior linear size around the same upper-left area. The full [edit prompt](star-reduction-prompt.json) is preserved; [red-supergiant.png](red-supergiant.png) remains unchanged. Runtime still uses a full-size panel, with a smaller star-occlusion reservation matching the new silhouette.

The current packing report is [manifest-v2.json](manifest-v2.json); the earlier manifest stays unchanged. [space-before-star-reduction.jpg](space-before-star-reduction.jpg) preserves the previous nine-panel extension and matches its original manifest hash. Other panels and base atlas remain unchanged. The browser scenario checks the red body's rendered width at both scales, along with the existing brightness and visibility checks. The individual frame is [screen-17-small-star.png](screen-17-small-star.png). Updated gameplay captures are [preview-small-star.png](preview-small-star.png) and [all-screens-small-star.png](all-screens-small-star.png).

## Planets on screens 18–22

The next five transparent planet masters, their exact clear-sky placements, third runtime page and current complete 26-screen manifest are in [space-planets-18-22-2026-11-28](../space-planets-18-22-2026-11-28/README.md). Both runtime pages recorded in manifest-v2.json remain byte-identical. The current offline packer verifies those saved pages and composes only the new planet page; earlier source masters and packing reports remain preserved here.
