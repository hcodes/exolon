# Remastered space expansion — 28 November 2026

Five new paintings were generated with the built-in `image_gen.imagegen` tool for the free sky areas in the saved maps. They are authored presentation assets, not historical platform evidence or golden references. Exact prompts are in [prompts.json](prompts.json). A targeted [brightness edit](pulsar-edit-prompt.json) strengthens the pulsar core and two narrow cyan beams; the original [pulsar.png](pulsar.png) is preserved, and [pulsar-brighter.png](pulsar-brighter.png) is active.

| Screen | Subject | Source |
| --- | --- | --- |
| 5 | Globular cluster, right of the ship | [globular-cluster.png](globular-cluster.png) |
| 8 | Supernova remnant, above the right platform | [supernova-remnant.png](supernova-remnant.png) |
| 11 | Binary stars, right of the missiles | [binary-stars.png](binary-stars.png) |
| 26 | Pulsar, between the columns and below the coils | [pulsar-brighter.png](pulsar-brighter.png) |
| 76 | Ice moon, beside the ship and above the rock | [ice-moon.png](ice-moon.png) |

Existing paintings move to clearer screens: ocean world 76 → 9, gas giant 26 → 10, comet 5 → 12. Earlier screen-specific shrinking and offsets are removed. The other paintings retain screens 1, 2, 3, 4, 6, 7, 51 and 101. All sixteen full-size panels render behind the unchanged structures. Painted skies replace only non-colliding decorative map planets; missing artwork retains the original sky and planets.

The runtime uses two bounded JPEG pages, `space.jpg` (1536×3168, twelve panels) and `space-extra.jpg` (1536×1056, four panels), each with two columns and 768×528 cells. Pages load independently after required sprites become ready. Either page can appear while the other is pending or unavailable; immutable merged updates retain already-loaded pages and disposal guards reject late installation. Stars and faint dust use the existing paused visual clock. No runtime archive reads, generation, manifest request or new dependency is added.

[manifest.json](manifest.json) records all source hashes, atlas hashes, page/cell assignments and packing fits. Existing panels retain their earlier stretch/cover rules and eclipse crop. New panels use uniform contain scaling, centered horizontally and top-aligned except for the vertically centered pulsar. A lower-field gradient preserves projectile contrast. The exact previous runtime atlas is preserved in [previous-space.jpg](previous-space.jpg); earlier source files and manifests stay unchanged in [space-backgrounds-2026-11-28](../space-backgrounds-2026-11-28/README.md).

Explicit offline repacking from the repository root:

```sh
node tools/graphics/space-backgrounds.mjs
```

The tool uses the installed Playwright Chromium encoder, so regenerated JPEG bytes can vary by browser version. Normal builds only copy saved src assets.

Verify with `npm run check:browser -- --remastered-space-only`. The scenario checks selected and untouched screens, both display scales, structure visibility, original-planets fallback, cache reuse/reset, frozen/live visual time and launch with either optional page held in Chromium, Firefox and WebKit. Unit checks also cover out-of-order page completion, partial/malformed pages and disposal. The geometry fixtures use saved map structure bounds; browser checks compare actual scene contribution with an isolated sky. Current gameplay captures are [preview.png](preview.png) and [all-screens.png](all-screens.png); they are review artifacts, not golden references. Legacy bundle checks do not establish physical Safari 9 device testing.

## Screens 13–17 continuation

This guide and manifest preserve the sixteen-screen version. The next five sources, current 21-screen assignments and manifest are in [space-screens-13-17-2026-11-28](../space-screens-13-17-2026-11-28/README.md). The base JPEG remains byte-for-byte unchanged; the extension grows to 1536×2640, with its previous bytes archived there as `previous-space-extra.jpg`. The offline tool now writes the continuation's manifest without replacing this one.
