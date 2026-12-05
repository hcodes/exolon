# Remastered screen 35 planetary collision — 28 November 2026

[planet-collision.png](planet-collision.png) is a transparent painted cosmic-event master generated with built-in ImageGen for the user's request: a powerful collision of two planets. Exact prompt, clear frame and tool provenance are in [prompt.json](prompt.json). The PNG bytes and alpha remain preserved. This is authored presentation art, not historical platform evidence or a golden reference.

A cold blue-grey rocky world and a smaller copper world visibly fracture into each other at a compact white-gold/orange impact seam. Cracked crust, glowing fissures, ejected rock and a broad shock front convey the collision while keeping both bodies recognizable. Uniform alpha packing places the whole event in x150,y6,w102,h50 on the 256×176 playfield, beside the central suit chamber and above the supplies. The lower gameplay area stays dark; no whole-screen flash, collision body, structure or physics change is added.

Existing dust light and a faint expanding amber ellipse use the paused visual clock. The ellipse stays inside the clear impact region, fades as it expands and adds no timer/RAF or model mutation. Existing sky crossfades, reduced-motion handling, independent optional loading, disposal guards and caches retain their contracts.

The event occupies global index 37, fourth-page local slot 6 (source x0,y1584,w768,h528). `space-phenomena.jpg` grows from 1536×1584 to 1536×2112, seven paintings and one unused cell, within the established image budget. The same four optional URLs and API fields remain. Loader validation rejects the former height without blocking the other pages or required sprite readiness. Earlier six cell pixels and first-three JPEG bytes remain unchanged.

[manifest.json](manifest.json) records all 38 source hashes, four saved runtime hashes, exact cells, alpha crops/frames and the preceding manifest hash. [previous-space-phenomena.jpg](previous-space-phenomena.jpg) preserves the prior six-scene page, matching the earlier [manifest](../space-asteroids-34-2026-11-28/manifest.json). Historical reports remain unchanged.

Explicit offline packing from the repository root:

```sh
node tools/graphics/space-backgrounds.mjs
```

The tool verifies the first three pages, reuses the preceding six masters, decodes both versions to reject any changed prior-cell pixels, and appends the impact with the installed Playwright Chromium encoder. JPEG bytes can vary by encoder version. Normal builds copy/content-version saved src assets without generation, archive input, runtime manifest request or new dependencies.

Verification uses `npm test`, `npm run build`, `npm run check:browser -- --remastered-space-only` and `npm run check:browser -- --legacy-only`. Units cover new dimensions/old-size rejection, exact slot, unassigned screen 36, independent page failure/order and pure saved geometry. Browser checks cover distinct cold/warm bodies and a bright impact core, complete size/brightness, at least 98% matched-dust painted contribution, both raster scales, live/frozen effects, cache/fallback, sky fades, native reduced motion and held-page readiness. Automated legacy checks do not establish physical-device testing.

[preview.png](preview.png) shows the composed screen; [all-screens.png](all-screens.png) shows all 38 selected skies. These are presentation review captures, not goldens.

Packing keeps the first 16 atlas rows of the new cell dark, preventing JPEG chroma interpolation across the preceding row boundary. The final placement was shifted down four game pixels within the clear map window; source PNG bytes remain unchanged.

Screens36–39 continue in [space-phenomena-36-39-2026-11-28](../space-phenomena-36-39-2026-11-28/README.md). Its expanded fourth page retains every decoded pixel of these seven occupied cells; this historical38-source manifest remains unchanged.
