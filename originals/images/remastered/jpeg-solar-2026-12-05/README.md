# Optional solar JPEG conversion — 5 December 2026

The Moon and solar-system color images use JPEG quality 0.9 with separate lossless PNG alpha masks. Runtime composes each pair into one transparent Canvas surface after both files decode. This preserves all alpha values, dimensions, source centers, Saturn's rings and solar halos. Missing or malformed files retain the existing procedural fallback. Required gameplay sprite atlases remain PNG, and the four space pages were already JPEG.

| Image | Previous PNG | JPEG + alpha PNG | Reduction |
| --- | ---: | ---: | ---: |
| Moon | 1,730,245 bytes | 472,791 bytes | 72.7% |
| Solar system | 2,050,455 bytes | 877,515 bytes | 57.2% |
| Total | 3,780,700 bytes | 1,350,306 bytes | 64.3% |

`previous-moon.png` and `previous-solar-system.png` preserve the exact preceding runtime files. Their visible RGB and all alpha values match the historical ImageGen masters; preceding optimization changed hidden RGB bytes only. The historical masters and provenance in the November 29 archives remain unchanged. `manifest.json` records source and output hashes and exact-alpha verification.

Reproduce the saved resources explicitly from the preserved PNGs:

```sh
node tools/graphics/solar-artwork.mjs
```

This uses the existing PNG codec and Playwright Chromium with no additional dependencies. Normal builds only copy the saved resources. Browser checks compare restored transparency pixel-for-pixel against the preserved PNGs and limit mean alpha-weighted RGB error to 6/255.
