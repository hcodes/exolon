# Remastered planets after screen 22 — 28 November 2026

Five newly authored transparent planet masters continue the user's requested Remastered skies at moderate sizes. They are presentation assets, not historical platform evidence or golden references. Exact built-in ImageGen requests and intended frames are preserved in [prompts.json](prompts.json); all source PNG bytes and alpha remain untouched.

| Screen | Subject | Source | Maximum frame in game coordinates |
| --- | --- | --- | --- |
| 23 | Blue world with complete icy rings | [blue-ringed-planet.png](blue-ringed-planet.png) | x146,y10,96×68 |
| 24 | Night city world with cyan atmosphere | [night-city-planet.png](night-city-planet.png) | x28,y8,64×64 |
| 25 | Pearl-white cloud world | [pearl-cloud-planet.png](pearl-cloud-planet.png) | x166,y12,52×52 |
| 27 | Copper crater world | [copper-crater-planet.png](copper-crater-planet.png) | x146,y12,60×60 |
| 28 | Amethyst mineral world | [amethyst-planet.png](amethyst-planet.png) | x52,y14,56×56 |

Screen 26 already has a pulsar and keeps its original painting, page/cell and effects. The new selections occupy actual clear sky windows above or beside the saved structures. The ring system fits as a complete ellipse without distortion; the spherical body remains smaller than the full ring frame. Existing alpha-bound cropping above 8/255, uniform contain placement and lower-field shading compose each full-size 768×528 background offline. No per-screen runtime destination transform, map change or structure removal is added. Stars and subtle dust retain the paused visual clock; dynamic actors and projectiles keep their normal layers.

The independently loaded optional third page, `space-planets.jpg`, grows to 1536×2640 with ten occupied cells. New global indices 26–30 use local third-page slots 5–9. Earlier first-two JPEG pages remain byte-identical; the five earlier third-page paintings retain identical decoded pixels. The old third-page bytes are preserved as [previous-space-planets.jpg](previous-space-planets.jpg), matching the preceding [manifest](../space-planets-18-22-2026-11-28/manifest.json). Current [manifest.json](manifest.json) records all 31 source hashes, three page hashes, stable cells, alpha crops, exact frames and the preceding manifest hash. Historical manifests stay unchanged.

Repack explicitly from the repository root:

```sh
node tools/graphics/space-backgrounds.mjs
```

The offline tool verifies the first two saved pages, reuses the prior five transparent masters and appends the new five using the installed Playwright Chromium encoder. JPEG bytes may vary by encoder version; the report records the exact saved output. Normal builds only copy and content-version src assets. No fourth image request, runtime archive/manifest read, image generation prerequisite or dependency is added.

Verification commands: `npm test`, `npm run build`, `npm run check:browser -- --remastered-space-only` and `npm run check:browser -- --legacy-only`. Units cover exact appended cells, retained pulsar26, new dimensions and rejection of the former third-page height, six completion orders, page-local failure and pure saved-map geometry. Browser checks cover all 31 selected scenes, unpainted screen29 and other boundaries, both scales, readable size/brightness, at least 98% matched-dust painted contribution for new subjects, original-planets fallback, frozen/live clock, cache reset and launch with any optional page held. Automated checks do not establish physical legacy-device testing.

Gameplay captures: [preview.png](preview.png) for the five new scenes and [all-screens.png](all-screens.png) for all 31 selected skies. These are review captures, not goldens.

## Mixed continuation and sky transitions

The following29–33 sequence mixes two planets with a stellar stream, edge-on galaxy and spatial rift as requested by the user. Sources, unassigned planet studies and current36-source provenance are in [space-planets-29-33-2026-11-28](../space-planets-29-33-2026-11-28/README.md). A fourth optional JPEG holds the new scenes; all three pages recorded here remain byte-identical. Runtime now also crossfades sky imagery between adjacent gameplay screens while structures and actors switch immediately. The current offline packer verifies all three earlier pages and writes only the mixed continuation page.
