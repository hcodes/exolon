# Mixed Remastered space on screens 29–33 — 28 November 2026

The user clarified that continuing backgrounds must mix planets, galaxies, effects and phenomena, and explicitly chose both painted portals/rifts and smooth sky changes between screens. This batch contains two planets and three other cosmic subjects. Sources are newly authored presentation assets, not historical platform evidence or golden references.

| Screen | Active subject | Source | Maximum clear frame x,y,w,h |
| --- | --- | --- | --- |
| 29 | Amber storm planet, right of the ship | [amber-storm-planet.png](amber-storm-planet.png) | 174,10,60,60 |
| 30 | Compact stellar stream in the beam gap | [stellar-stream.png](stellar-stream.png) | 76,19,42,26 |
| 31 | Edge-on galaxy above the gun | [edge-on-galaxy.png](edge-on-galaxy.png) | 82,8,120,28 |
| 32 | Cyan/violet spatial rift | [spatial-rift.png](spatial-rift.png) | 152,8,80,64 |
| 33 | Olive planet with near-vertical rings | [olive-vertical-rings.png](olive-vertical-rings.png) | 80,6,70,78 |

Exact active ImageGen prompts and frames are in [prompts.json](prompts.json). All PNG source bytes and transparent alpha remain preserved. Alpha-bound cropping above 8/255 and uniform contain placement preserve source proportions and complete rings. The stream and galaxy intentionally occupy thin silhouettes rather than filling rectangular frames. The lower playfield stays nearly black. Runtime dust and faint moving energy arcs animate the rift with the existing paused visual clock; structures, maps, actors and projectile rules remain unchanged.

Three earlier planet studies became unassigned when the user requested a mixed sequence: [silver-impact-moon.png](silver-impact-moon.png), [rose-cloud-planet.png](rose-cloud-planet.png) and [cyan-rift-planet.png](cyan-rift-planet.png). Their exact original requests are in [planet-studies-prompts.json](planet-studies-prompts.json), and byte hashes in [unused-studies.json](unused-studies.json). They remain available for future art direction and are never loaded by runtime.

The new independently streamed optional `space-phenomena.jpg` is 1536×1584, with five 768×528 cells and one unused cell. Existing global indices 0–30 retain their assignments; new indices 31–35 use fourth-page local slots 0–4. All earlier three JPEG pages remain byte-identical. [manifest.json](manifest.json) records the full 36-source/page mapping, source crops/frames and all four runtime hashes, referencing the preceding [manifest](../space-planets-23-28-2026-11-28/manifest.json) by hash. Earlier reports stay unchanged.

Repack explicitly from the repository root:

```sh
node tools/graphics/space-backgrounds.mjs
```

The offline tool verifies all three earlier saved pages and composes only the mixed continuation page using the installed Playwright Chromium encoder. JPEG bytes can vary across encoder versions. Normal builds copy/content-version saved src assets without generation, archive reads or a runtime manifest request. Each page remains optional; any pending/missing/malformed page preserves the other pages and sprite readiness. All 24 completion orders, immutable updates and disposal are tested.

## Smooth sky-only transitions

Adjacent gameplay screens crossfade their backdrop imagery over 450 ms using simulation-derived visual time. Structures and actors immediately render from the destination screen, so the blend never delays input or changes gameplay. Pause freezes an existing blend; selecting a different level while paused shows that level immediately. Reduced-motion preference snaps directly to the new sky; jumps, clock rollback, artwork replacement, reset and menus clear transition state. Rapid repeated crossings start from the currently visible blend rather than an obsolete source image.

A separate backdrop compositor owns at most three bounded raster buffers. The current sky stays cached; temporary blend buffers are released when the transition finishes, and every buffer is released on reset. Existing structure caches remain separate. No wall clock, timer, RAF, listener or model mutation is added.

Verify with `npm test`, `npm run build`, `npm run check:browser -- --remastered-space-only`, `npm run check:browser -- --remastered-artwork-only` and `npm run check:browser -- --legacy-only`. Unit checks cover exact atlas routing and page failures, pure saved-map geometry, blend timing/pause/interruption/reduced motion/reset and buffer release. Browser checks cover all 36 skies, untouched screen 34 and stage boundaries, both scales, bounded size/brightness, matched-dust painted visibility, held-page launch, cold/warm caches, actual start/middle/end blend pixels, immediate destination structures, pause/reset and native reduced-motion preference. Automated legacy checks do not establish physical-device testing.

Review captures: [preview.png](preview.png) shows the mixed five-screen sequence, [all-screens.png](all-screens.png) shows all 36 selected backgrounds, and [sky-transition.png](sky-transition.png) shows crossing/middle/completed sky states. These are presentation review artifacts, not goldens.

## Screen34 asteroid cloud

The final unused fourth-page cell now holds a restrained asteroid cloud on screen34. Its master, exact clear frame, preserved preceding JPEG and current37-source manifest are in [space-asteroids-34-2026-11-28](../space-asteroids-34-2026-11-28/README.md). Page dimensions and four-page loading contracts stay unchanged. The five paintings recorded here retain their decoded pixels, and all first-three page bytes remain identical. The offline packer now reuses these masters and appends the asteroid source; this historical manifest remains unchanged.
