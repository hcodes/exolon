# Remastered planets on screens 18–22 — 28 November 2026

Five transparent painted planet masters were generated with the built-in `image_gen.imagegen` tool to continue the user's requested backgrounds. They are newly authored presentation assets, not historical platform evidence or golden references. Exact prompts and intended clear frames are in [prompts.json](prompts.json); original PNG bytes and alpha remain preserved.

| Screen | Subject | Source | Maximum clear frame in 256×176 game coordinates |
| --- | --- | --- | --- |
| 18 | Fractured cyan ice world | [cyan-ice-planet.png](cyan-ice-planet.png) | x=168, y=14, 56×56 |
| 19 | Ochre desert world with canyons | [ochre-desert-planet.png](ochre-desert-planet.png) | x=42, y=12, 60×60 |
| 20 | Violet banded gas giant | [violet-gas-planet.png](violet-gas-planet.png) | x=108, y=34, 36×36 |
| 21 | Emerald terrestrial world | [emerald-planet.png](emerald-planet.png) | x=56, y=34, 36×36 |
| 22 | Dark lava world with amber fissures | [lava-planet.png](lava-planet.png) | x=128, y=14, 56×56 |

Sizes follow the user's preference for moderate celestial objects. The smaller worlds on screens 20–21 fit inside the saved 40px beam openings. Offline packing crops alpha bounds above 8/255 and uniformly contains each source inside its clear frame, centering both axes and preserving a circular silhouette. The frame is fixed in the saved background, not a runtime image transform. Each full 768×528 cell has a nearly black background and the established dark lower-field gradient. Runtime stars and subtle dust use the paused visual clock, with reservations matching the planet frames. Saved maps, structure ownership, actor rules and all earlier assignments remain unchanged.

The runtime adds `space-planets.jpg` (1536×1584), an independently loaded optional third page containing five paintings and one unused cell. Global indices 21–25 use local slots 0–4. Earlier `space.jpg` (1536×3168) and `space-extra.jpg` (1536×2640) remain byte-identical, including the reduced red body on screen 17. A third bounded image avoids growing the second beyond the existing legacy pixel budget. No dependency, runtime manifest request, generation or archive read is added.

Each successful page publishes an immutable merged artwork snapshot through the existing disposal guard. Missing or malformed pages keep only their own screens on the original sky and decorative map planets; pending pages never delay the others or required sprite readiness. Cache reset uses the existing artwork installer. All six page completion orders and late disposal are covered by focused tests.

[manifest.json](manifest.json) records all 26 source hashes, three saved page hashes, source cells and the new alpha crops/placement frames. Earlier reports remain unchanged, and the preceding [manifest-v2.json](../space-screens-13-17-2026-11-28/manifest-v2.json) is recorded by hash.

Explicit offline packing from the repository root:

```sh
node tools/graphics/space-backgrounds.mjs
```

The current tool verifies both earlier saved pages against their historical manifest and composes only the new planet page using the installed Playwright Chromium encoder. JPEG output may vary with browser version; the manifest records the exact current bytes. It does not regenerate or overwrite earlier pages or manifests. Normal builds only copy and content-version saved src assets.

Verify with `npm test`, `npm run build`, `npm run check:browser -- --remastered-space-only`, `npm run check:browser -- --remastered-artwork-only` and `npm run check:browser -- --legacy-only`. Browser checks cover all 26 selected screens and unassigned screen 23/stage boundaries, original-planets fallback, actual painted visibility, pixel size limits, both scales, live/frozen time, cache reset and startup while any of the three pages is held. Unit geometry checks use the saved map structure bounds. Painted contribution compares matched painted/flat skies under identical dust, retaining a minimum 98% for the new subjects. Moving projectiles and actors retain their normal gameplay layers.

[preview.png](preview.png) shows the five new gameplay scenes; [all-screens.png](all-screens.png) shows all 26 selected backgrounds. These are review captures, not golden references. Automated legacy-browser runs do not establish physical Safari 9 device testing.

## Continuation after screen 22

The next five planet masters and current complete 31-screen manifest are in [space-planets-23-28-2026-11-28](../space-planets-23-28-2026-11-28/README.md). Screens 23,24,25,27,28 receive new planets; pulsar26 stays unchanged. The third page grows to 1536×2640 with ten occupied cells. The first five cells retain identical decoded pixels, the first two JPEG pages remain byte-identical, and this earlier manifest remains unchanged. The current offline packer reuses these five preserved masters before appending the new ones.
