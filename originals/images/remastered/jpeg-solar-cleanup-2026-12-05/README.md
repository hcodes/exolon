# Solar JPEG color cleanup — 5 December 2026

The initial JPEG conversion made hidden PNG RGB opaque before encoding. The source PNGs contain red, yellow, cyan and blue stripes both in fully transparent pixels and in almost invisible pixels with alpha near 1. Those colors waste JPEG space and can contaminate neighboring visible edges through compression.

`node tools/graphics/solar-artwork.mjs` starts from the verified PNGs in [the initial conversion archive](../jpeg-solar-2026-12-05/README.md). It retains source RGB where alpha is at least 16/255 and clears the remaining RGB to black. No border is added, and the silhouettes are never extended. The original alpha is stored separately and never changed. Almost invisible RGB can change, while both mask files remain byte-for-byte identical. Stars remain behind the planets.

The offline encoder is libjpeg-turbo `cjpeg`, quality 90 with full-resolution 4:4:4 color and optimized Huffman tables (`-quality 90 -sample 1x1 -optimize`). The saved outputs use version 3.2.0; the generator records the encoder version in its manifest. This optional resource tool requires `cjpeg` on PATH (for example, `brew install jpeg-turbo` on macOS), with no npm, runtime or normal-build dependency. JPEG decoding remains compatible with legacy browsers. Dimensions stay 1254×1254. The four space scenery JPEG pages already composite artwork over solid backgrounds; inspection found no corresponding stripes, so they remain unchanged. Gameplay sprite atlases stay PNG.

| Image | Previous JPEG | Cleaned JPEG | Unchanged alpha PNG | Current pair |
| --- | ---: | ---: | ---: | ---: |
| Moon | 355,958 | 394,909 | 116,833 | 511,742 |
| Solar system | 425,538 | 437,526 | 451,977 | 889,503 |
| Total | 781,496 | 832,435 | 568,810 | 1,401,245 |

The combined JPEG/mask pairs are 50,939 bytes (3.8%) larger than the first conversion because color is no longer subsampled. They remain 62.9% smaller than the preceding runtime PNGs. This trades a small download increase for cleaner edges without inventing an outline around the artwork.

`previous-moon.jpg` and `previous-solar-system.jpg` preserve the first conversion byte-for-byte. `manifest.json` records those hashes, the original source hashes, the cleanup parameters and the new runtime hashes. The earlier PNGs, manifests and historical ImageGen masters remain untouched.

The browser regression compares every restored alpha byte against the independent PNGs, limits mean alpha-weighted RGB error to 6/255 for the full images and separately for translucent edges (alpha 16–240), and checks that JPEG samples surrounded by a 17×17 fully transparent source region are black within a 3/255 decoding tolerance. The narrow sampling guard also detects unwanted extended borders. It runs with the Remastered title/SCORE scenario in Chromium, Firefox and WebKit.
