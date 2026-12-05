# Remastered space expansion and reassignment

The user authorized continuing the backgrounds and explicitly selected reassigning paintings to screens where their subjects fit the saved geometry. Keep the existing mixed bitmap/Canvas style, dark lower playfield and paused-clock animation.

## Assignment

Keep the moon on 1, black hole on 2, Milky Way on 3, Andromeda on 4, Horsehead on 6, eclipse on 7, ringed world on 51 and twin planets on 101. Move the ocean world to 9, gas giant to 10 and comet to 12. Add a compact globular cluster on 5, supernova remnant on 8, binary stars on 11, pulsar in the central free window on 26 and ice moon beside the ship on 76. Use natural full-frame compositions rather than shrinking old paintings around foreground structures.

## Architecture

One ever-growing JPEG would exceed the current bounded page dimensions. Keep twelve panels in a 1536×3168 base image and four panels in a 1536×1056 extension. Runtime URLs remain explicit and content-versioned. Decode optional pages independently, merge successful pages in the loader and guard installation through the existing disposal-aware controller. Missing pages keep their own screens on the original sky; one pending page must not delay another page or required sprites.

Keep maps, physics, clocks, actor geometry and required sprite ownership unchanged. Preserve source PNGs, previous atlas bytes and manifests. Old atlas panels retain their packing; new paintings use aspect-preserving contain placement. The pulsar is vertically centred to occupy its narrow geometry window; other new subjects stay high.

Verify exact assignments, independent page readiness/failure/disposal, clear subject regions against original structures, both raster scales, old-sky fallback, caching and legacy operation. Run npm test, production build and Chromium/Firefox/WebKit scenarios; browser tests do not establish physical-device performance.
