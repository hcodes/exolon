# Remastered space background pilot — 28 November 2026

Five original PNG paintings generated with the built-in `image_gen.imagegen` tool for Remastered stage-opening screens 1, 26, 51, 76 and 101. The user selected mixed painted artwork and Canvas animation. Full prompts are preserved in [prompts.json](prompts.json); initial source and runtime hashes are preserved in [manifest.json](manifest.json); the six-panel atlas is recorded in [manifest-v2.json](manifest-v2.json), and the seven-panel atlas is recorded in [manifest-v3.json](manifest-v3.json), and the eight-panel atlas is recorded in [manifest-v4.json](manifest-v4.json), and the current eleven-panel atlas is recorded in [manifest-v5.json](manifest-v5.json).

| Screen | Original | Subject |
| --- | --- | --- |
| 1 | [moon.png](moon.png) | Cratered blue-grey moon and cold crescent |
| 26 | [gas-giant.png](gas-giant.png) | Amber cloud bands and a small moon |
| 51 | [rings.png](rings.png) | Lavender planet with diagonal icy rings |
| 76 | [ocean.png](ocean.png) | Ocean planet, clouds and polar light |
| 101 | [twins.png](twins.png) | Overlapping copper planet and blue-grey moon |

These are newly authored presentation assets, not historical evidence or golden references. Preserve their source PNG bytes. The runtime consumes only [space.jpg](../../../../src/assets/images/remastered/art/space.jpg), an eleven-panel 1536×3168 JPEG atlas arranged in two columns, with one 768×528 panel per stage opening. Packing normalizes each painting to the game's 16:11 playfield and adds a dark lower-field gradient for projectile visibility. Existing map scenery is drawn above it.

Explicit offline regeneration from the repository root:

```sh
node tools/graphics/space-backgrounds.mjs
```

The tool uses the existing Playwright Chromium installation to decode and pack the saved source PNGs. It does not call image generation, read historical disks or run during regular builds. JPEG bytes can vary with the installed browser encoder; the manifest records the exact saved output.

Verify with `npm run check:browser -- --remastered-space-only`. Its contact sheet is written to `.cache/remastered-space.png`; [preview-v2.png](preview-v2.png) preserves the previous six-screen gameplay capture, not a golden reference.

## Screen 2 black hole

The sixth panel adds a black hole only on screen 2. [black-hole-balanced.png](black-hole-balanced.png) preserves the initial balanced source; [black-hole.png](black-hole.png) and [black-hole-dark.png](black-hole-dark.png) preserve the earlier bright and dark studies. The user requested intermediate brightness. The generation prompt is in [black-hole-prompt.json](black-hole-prompt.json), and both edit prompts are in [black-hole-edit-prompts.json](black-hole-edit-prompts.json). All were generated or edited with the built-in imagegen tool.

The original five-panel runtime atlas is preserved byte-for-byte as [space-stage-openings.jpg](space-stage-openings.jpg), matching the original manifest hash. The packing tool now writes manifest-v2.json and preserves the original manifest. [black-hole-preview.png](black-hole-preview.png) shows screen 2 inside the game.

## Smaller black hole and screen 3 Milky Way

[black-hole-small.png](black-hole-small.png) is now the active screen 2 painting. Its complete black hole and disk are reduced to approximately two thirds of their previous size around the same centre, preserving the balanced copper/amber lighting. [milky-way.png](milky-way.png) adds a diagonal galactic star band and dark dust lanes on screen 3. Their built-in imagegen prompts are preserved in [milky-way-and-size-prompts.json](milky-way-and-size-prompts.json).

The six-panel runtime atlas is archived unchanged as [space-with-black-hole.jpg](space-with-black-hole.jpg), matching manifest-v2.json. The packing tool writes manifest-v3.json and preserves both earlier manifests. [black-hole-small-preview.png](black-hole-small-preview.png) and [milky-way-preview.png](milky-way-preview.png) show the two selected runtime backgrounds in isolation, captured through the actual backdrop renderer. The subsequent full gameplay verification is captured in [preview-v4.png](preview-v4.png), including [black-hole-small-game.png](black-hole-small-game.png) and [milky-way-game.png](milky-way-game.png).

## Screen 4 Andromeda

[andromeda.png](andromeda.png) adds the tilted Andromeda galaxy on screen 4, with a muted warm core and dark dust lanes. Its built-in imagegen prompt is in [andromeda-prompt.json](andromeda-prompt.json); [andromeda-preview.png](andromeda-preview.png) captures screen 4 in the full game; [preview-v4.png](preview-v4.png) shows all eight selected screens. The eight 768×528 panels are packed in two columns and four rows, with exact source rectangles recorded in manifest-v4.json.

The previous seven-panel runtime image is preserved unchanged as [space-with-milky-way.jpg](space-with-milky-way.jpg), matching manifest-v3.json. Earlier paintings and manifests remain unchanged.

## Screens 5–7: comet, Horsehead and eclipse

The active sources are [comet-positioned.png](comet-positioned.png) for screen 5, [horsehead.png](horsehead.png) for screen 6 and [eclipse-positioned.png](eclipse-positioned.png) for screen 7. Their built-in imagegen prompts and the eclipse composition edit are in [screens-5-7-prompts.json](screens-5-7-prompts.json). The initial eclipse study is preserved as [eclipse-study.png](eclipse-study.png); the final composition contains only the eclipsing disk and corona.

The three new panels use centre-cropping to preserve their source aspect ratios and the eclipse circle; earlier panels retain their saved framing. The manifest records each panel fit. The complete eleven-panel atlas has two columns and six rows, with one unused black cell. The previous eight-panel atlas is preserved byte-for-byte as [space-with-andromeda.jpg](space-with-andromeda.jpg), matching manifest-v4.json. The tool writes manifest-v5.json without rewriting earlier manifests.

Gameplay captures: [comet-preview.png](comet-preview.png), [horsehead-preview.png](horsehead-preview.png), [eclipse-preview.png](eclipse-preview.png), and the complete [preview-v5.png](preview-v5.png).

Composition was adjusted after checking the actual saved map: the comet nucleus moves into the free upper-right area on screen 5, and the eclipse moves above the raised platform and supplies on screen 7. Placement edit prompts are in [screens-5-7-placement-prompts.json](screens-5-7-placement-prompts.json). Earlier comet and eclipse paintings remain preserved. During packing, the eclipse is shifted up by 24 atlas pixels (8 display pixels) inside a clipped panel; the manifest records this offset. The earlier packing study is preserved as [space-screens-5-7-study.jpg](space-screens-5-7-study.jpg) with [manifest-v5-study.json](manifest-v5-study.json).

A compact side-by-side gameplay capture is [screens-5-7-preview.png](screens-5-7-preview.png).

## Background visibility revision

The renderer now replaces original decorative planet blocks only when a painted sky is available; all six original planet families have collision zero in the saved map. Missing optional artwork and other screens preserve the original planets. No map bytes, structures, collisions or actor rules change.

Runtime framing fits screen 26’s giant into the central gap, shifts screen 76’s ocean world beside the ship and moves screen 5’s comet below the hull. Dust and star-occlusion bounds share the image transform. Each frame clears and clips the entire playfield to prevent stale edges and HUD spill. The source PNGs, runtime JPEG and archived manifest hashes remain unchanged.

The regression fixtures use the actual saved structure bounds; before the change their selected subject regions were only 42.3%, 76.5% and 89.7% clear. Browser checks also compare the painted scene’s contribution with the standalone background and verify original-planets fallback. Updated captures are [visibility-preview.png](visibility-preview.png) and the complete [visibility-all-screens.png](visibility-all-screens.png). Earlier captures remain historical presentation snapshots, not golden references.

## Subsequent geometry-based reassignment

This document records the earlier versions. Current assignments, five additional paintings and the two-page runtime layout are documented in [space-expansion-2026-11-28](../space-expansion-2026-11-28/README.md). The offline packer now writes that expansion's manifest; the historical manifests in this directory stay unchanged. The ocean world moves to screen 9, gas giant to 10 and comet to 12, with full-size rendering and no screen-specific runtime offsets. The previous eleven-panel runtime bytes are preserved as the expansion's `previous-space.jpg`.
