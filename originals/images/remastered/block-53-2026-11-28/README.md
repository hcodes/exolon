# Block 53 frame redraw

The user requested replacement of the broken ladder-like Remastered rendition of original block 53. The existing comparison card supplies the original cyan rectangular perimeter and small central silver plate. The earlier fixture atlas supplies the polished enamel-metal style.

The built-in `image_gen` tool produced `generated-frame.png` on transparent alpha. `prompt.txt` records the exact brief; `provenance.json` records the input/output hashes and original generated file path. The frame has continuous side posts and top/bottom beams, no ladder rungs, clear openings and the original four-hole silver plate.

Offline Chromium Canvas 2D resampled the measured source rectangle to `frame.png` at 180×300. This mechanical packing maps the sprite into the original 24×40 game rectangle. The sprite was copied into unused atlas space at (920,700), preserving all 1,518,516 pixels outside that rectangle exactly. Earlier fixture bytes remain unchanged in `../level-remasters-2026-11-28/generated-fixtures.png`; historical provenance is retained.

The runtime uses one shared atlas crop for every block 53 placement, including background and foreground passes. Existing placement coordinates, source ownership, openings, collisions and map bytes remain unchanged. Builds only copy and version the saved atlas; image generation and packing are offline operations.

`comparison.png` compares the original and current runtime frame on screen 66; `screen-066.png` shows the full current playfield. These are derived review captures, not independent goldens. Their hashes are recorded in `provenance.json`. The browser check covers all 23 placements at both display scales with and without the scenery cache.
