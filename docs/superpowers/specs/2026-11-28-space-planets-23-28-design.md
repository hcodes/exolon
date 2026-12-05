# Remastered planets after screen 22

Continue the established planet series at moderate sizes, choosing free sky by saved map geometry. Screen 26 already has a pulsar and remains unchanged; add five new planets on screens 23, 24, 25, 27 and 28.

| Screen | Subject | Clear maximum frame (x,y,w,h) |
| --- | --- | --- |
| 23 | Blue planet with thin icy rings | 146,10,96,68 |
| 24 | Night city planet with cyan atmosphere | 28,8,64,64 |
| 25 | Pearl cloud world | 166,12,52,52 |
| 27 | Copper crater world | 146,12,60,60 |
| 28 | Amethyst mineral world | 52,14,56,56 |

These composition choices are based on saved structures. The ring system must fit wholly inside its frame with a smaller spherical body; retain aspect ratio. Other worlds remain around 50–60px across, with distinct readable broad features and dark lower sky. Use transparent painted masters and the existing offline alpha crop/contain packing. No runtime destination shrinking.

The third page grows from five to ten cells, 1536×2640, within the established legacy image budget. Keep first two JPEG pages byte-identical, earlier third-page cells pixel-identical and global indices 0..25 unchanged. Append indices 26..30 with third-page slots 5..9. Validate the new third-page height, retain three independently streamed optional pages, disposal guards, cache reset, page-local original-sky fallback and paused-clock effects. Do not add a fourth request, dependency, runtime manifest or archive read.

Preserve source PNGs, exact prompts, previous third-page bytes and historical manifests. Write a new complete 31-screen manifest. Check independent loading/failure, exact cells/boundaries, actual structure visibility, size/brightness, both scales, unchanged pulsar26 and all earlier assignments. Run npm test, production build, relevant Chromium/Firefox/WebKit and legacy scenarios. No commit, push or deployment. Browser runs do not establish physical-device compatibility.
