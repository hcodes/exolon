# Native object proportions — 5 December 2026

The preceding atlas normalized every family to a 256×256 square. Its renderer then stretched the square into the original display rectangle. The user requested that those proportions be represented in the atlas itself, with no aspect-ratio correction during drawing.

All 35 families were checked against the historical native dimensions and their placements across all 125 screens. Twenty-nine families are rectangular; six are square. Repeated beds, platforms, edging and barrel stacks retain their native segment dimensions. Planet variants remain uniformly scaled circles. The maps, tile ownership, collision geometry, source masters and historical metadata are unchanged.

The new atlas retains its 1536×1536 dimensions, six-column order and 256px slots. Inside each slot, the largest integer-pixel rectangle with the exact native aspect ratio is centered with transparent padding. Only this rectangle is sampled at runtime. Both display axes use a single scale; a destination with a different shape contains the sprite without stretching it. Portal glass is sampled from the corresponding rectangular frame, preserving its measured location and uniform scale. Laser and ship nozzle positions retain their existing placement coordinates.

Title planets also retain their circular proportions throughout the black-hole flight. Their rotation, inward trajectory, fading and uniform shrinking remain; the previous opposing horizontal/vertical stretch was removed. The browser title scenario checks both transformed dimensions directly.

- `previous-objects.png` is the byte-for-byte preceding atlas, SHA-256 `3d7262d1f6e7286958ff2c8e249779e629e97faa3af3be5c00d0a9e36035e542`.
- `previous-objects.mjs` preserves the previous offline packer as historical reference, without changing its bytes or paths. It is not the active repacking command.
- `manifest.json` records every family, original display dimensions, new frame coordinates, source hash and the generator's PNG output hash.
- `optimization.json` records the subsequently recompressed runtime PNG. Reproducing the generator's recorded output and decoding both PNGs confirmed that every RGBA byte is identical; only PNG encoding changed, from 2,559,321 to 1,979,993 bytes. The generator's original hash remains preserved.

Reproduce the atlas explicitly with the installed Node.js and Playwright Chromium:

```sh
node --experimental-strip-types tools/graphics/objects.mjs
```

The tool reads the verified preceding atlas, bakes the established game proportions into its pixels and validates the new frame ratios against the independent historical native dimensions. It does not regenerate artwork or overwrite earlier archives. Normal builds only copy the saved PNG.

Most frames use smooth offline resampling. The ship uses nearest-neighbor transfer to retain the opacity of its thin masts; smoothing it both during packing and during display reduced their coverage. The per-family sampling method is recorded in the manifest. Runtime retains its normal image smoothing and always uses a uniform scale.

Unit coverage verifies uniform scaling even in differently shaped target rectangles, native repeats, palette caches and mirroring. Browser coverage checks all 35 raw atlas frames for empty surrounding padding and compares their native-size local colors against the preceding atlas. RGB is averaged over 2×2 gameplay pixels before applying an 8/255 error limit, because browsers use different filtering kernels for anisotropic and uniform image resampling. Exact frame ratios and uniform draw scales are checked separately, without a visual tolerance. Existing all-screen ownership, openings, portal, nozzle and compatibility checks remain unchanged. Browser checks do not establish physical-device testing.

## Verification

- The targeted object, column, portal, exhaust, startup, layout, sphere and operations scenarios passed in Chromium, Firefox and WebKit. Each engine checked all 35 families and 125 layouts; the maximum local RGB error was 4.49/255, 6.12/255 and 6.08/255 respectively.
- The final production build, title/SCORE scenario (including circular planet transforms) and ES5 legacy scenario passed in all three engines.
- All 67 focused artwork, object and operations unit tests passed. The initial full `npm test` passed formatting, types, linting and 723 of 724 unit tests. The archival-resource failure was subsequently fixed by [restoring the verified intro originals](../archive-recompression-2026-12-05/README.md); the final full suite passed 724/724 without changing any independent expected hashes.
- The aggregate `--remastered-artwork-only` scenario stops in the existing ship/astronaut occlusion check on screen 1 at scale 2. That same failure was reproduced with both drawing modules from HEAD and the exact preceding atlas substituted through test-only routes. The remaining relevant scenarios were run separately, without changing or disabling that check in the repository.
