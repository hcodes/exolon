# Remastered planets for screens 18–22

The user requests continuing with planets after screen 17. Preserve the established mixed bitmap/Canvas style, geometry-based placement and smaller celestial-object preference. Add exactly five moderate planets without moving saved structures or earlier backgrounds.

| Screen | Planet | Clear main region, game coordinates |
| --- | --- | --- |
| 18 | Cyan ice world with fractured surface | x=168..224, y=14..70 |
| 19 | Ochre desert world | x=40..104, y=10..76 |
| 20 | Violet banded gas giant | x=108..144, y=34..70, between full-width beams |
| 21 | Emerald clouded terrestrial world | x=56..92, y=34..70, left of the central support |
| 22 | Dark lava world with amber fissures | x=128..184, y=14..70 |

These are builder choices based on actual saved-map bounds. Screens 20–21 require a roughly 32px disk in their 40px-high opening. Other disks are about 50–54px across; preserve a dark lower playfield and readable surface detail after downsampling.

A third optional JPEG page (1536×1584, five cells and one unused) keeps individual decoded images below the established legacy budget. Extending the second page to fourteen panels exceeds that pixel budget; replacing all pages needlessly changes existing source-cell contracts. Keep the first two saved atlas pages byte-identical. Append global indices 21–25 to the new page, local slots 0–4. Add a separate optional spacePlanets field and independently streamed, versioned URL. A pending or malformed page must affect only its own screens, preserve other pages and required readiness, and never install after disposal. No new dependency, runtime manifest fetch or archive read.

Generate and archive five transparent planet masters/prompts. Offline alpha-bound cropping and uniform placement into the clear rectangles guarantees their size; runtime still draws complete precomposed backgrounds. Preserve source alpha bytes; preserve earlier manifests and write a new complete 26-screen packing report. Reuse full-size runtime panels, paused-clock dust, masks and cache reset. Check exact page/cell routing, all independent completion orders, malformed/missing pages, original-planets fallback, untouched screen 23 and stage boundaries, actual structure visibility, both scales and size limits. Run npm test, production build, three-browser space checks and legacy checks. No commit, push or deployment; automated checks do not establish physical-device compatibility.
