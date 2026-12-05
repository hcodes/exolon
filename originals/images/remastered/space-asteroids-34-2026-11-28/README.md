# Remastered screen 34 asteroid cloud — 28 November 2026

[asteroid-cloud.png](asteroid-cloud.png) is a newly authored transparent painted master generated with the built-in ImageGen tool. The user requested an asteroid cloud after the mixed29–33 skies. The exact request and placement frame are preserved in [prompt.json](prompt.json). These are presentation assets, not historical evidence or golden references; retain original source bytes and alpha.

Several larger craggy stones, medium chunks and smaller distant fragments form a loose horizontal cloud with dark transparent gaps. Muted slate-grey and rusty-brown surfaces distinguish them from bright game projectiles. Uniform alpha-bound packing fits the full cloud inside x88,y18,w120,h38 on the 256×176 playfield, centered in the saved clear upper opening between the left chamber and right fixtures. The lower area stays dark. Existing paused-clock dust and sky crossfades remain unchanged; no collision body, foreground structure or gameplay rule is added.

The cloud uses global atlas index36, fourth-page slot5 (source x768,y1056,w768,h528). It fills the final previously unused cell of `space-phenomena.jpg`, which remains 1536×1584. Page count, versioned URL, independent loading/failure behavior and cache lifecycle do not change. Earlier three JPEG pages remain byte-identical, and earlier five fourth-page paintings retain identical decoded pixels.

[manifest.json](manifest.json) records all37 source hashes, four runtime page hashes, exact cells, alpha crops/frames and the preceding manifest hash. [previous-space-phenomena.jpg](previous-space-phenomena.jpg) preserves the preceding five-scene page, matching its [historical manifest](../space-planets-29-33-2026-11-28/manifest.json). Earlier manifests remain unchanged.

Explicit offline packing from the repository root:

```sh
node tools/graphics/space-backgrounds.mjs
```

The tool verifies the first three saved pages, reuses the preceding five masters and composes the asteroid cloud into the last cell with the installed Playwright Chromium encoder. JPEG bytes may vary by encoder version. Normal builds copy/content-version saved src assets; no runtime generation, archive input, manifest fetch or new dependency is added.

Verify with `npm test`, `npm run build`, `npm run check:browser -- --remastered-space-only` and `npm run check:browser -- --legacy-only`. Units cover the new exact cell, missing-page fallback, unassigned screen35 and pure saved-map geometry. Browser checks cover all37 selected skies, cloud size/brightness and at least98% matched-dust painted contribution, both scales, cache/clock/fallback, sky crossfades, reduced motion and held-page launch. Automated legacy checks do not establish physical-device testing.

Review captures: [preview.png](preview.png) shows screen34 in the game; [all-screens.png](all-screens.png) shows all37 selected backgrounds. Captures are review artifacts, not goldens.

## Screen35 planetary collision

The next screen adds a two-planet impact in the clear upper-right sky. Its source/prompt, archived preceding page and current38-source manifest are in [space-collision-35-2026-11-28](../space-collision-35-2026-11-28/README.md). The fourth page grows to1536×2112; all six cells recorded here retain identical decoded pixels, and the first-three JPEG pages stay byte-identical. The offline packer now reuses these six masters before appending the collision; this historical manifest remains unchanged.
