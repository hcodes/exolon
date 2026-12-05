# Exolon level studies and shared fixtures

The user supplied the original 6400×910 five-row map on 28 November 2026. `source-map.png` preserves the attachment byte-for-byte. The first 880 rows comprise five stages of 25 screens, each 256×176. The final 30 rows preserve the map-maker credit: Exolon; Map created by Pavero, 2002; http://zx-spectrum.wz.cz.

Each `stage-NN/source/level-NN.png` is an exact lossless crop. `manifest.json` records all 125 crop rectangles and SHA-256 hashes. Source crops and the map are references, not replacements for recovered game data or independent golden images.

The built-in `image_gen` tool generated 37 individual style studies before the user clarified that Remastered should reuse unique sprites across levels. These are retained in `stage-NN/modern/`; their full prompts, exact tool output origins and hashes are recorded in `worker-*.json`. The differing worker record shapes reflect independent subagent logs. No absent study is represented as generated. `style-prompt.txt` records the common initial brief.

`unique-fixtures-source.png` mechanically assembles nine original silhouettes for the fixture brief; `unique-fixtures-source.json` records the original screen/instance/crop selection. The final brief explicitly replaces the thin last-cell green platform with cyan/green rock terrain. The built-in tool produced `generated-fixtures.png` with actual dimensions 1254×1254, rather than the requested 1536×1536. This exact output is copied to `src/assets/images/remastered/art/fixtures.png`; `fixtures-provenance.json` records the prompt, inputs, origin, actual dimensions and hashes. Hand-checked source rectangles in `src/view/remastered-art.ts` are authoritative, not the requested grid dimensions.

There is only one shared sprite for each new object family: double launcher, beacon head, beacon base, hopper, upper gun housing, lower gun housing, suit chamber, yellow column and cyan/green crystal strip. Existing scenery, machinery and hero atlases remain shared. Gun barrels, projectiles, portal scans, fixture effects and the astronaut rig remain animated separately. Optional fixture failure preserves existing textures and procedural fixture fallback.

Generated scenes can reinterpret tiny shapes or include captured dynamic effects. Runtime therefore never loads them as complete level backgrounds. The original saved world supplies all 125 screen compositions, coordinates, painter order and masks. `layout-audit.json` records all 1319 placements, including 1245 visible objects, witnessed full bounds, final background ownership and overlay-zero foreground ownership per screen. This audit is derived from the saved world and is not an independent gameplay golden.

All operations here are offline. Normal builds copy the selected shared PNG; they do not generate, crop, read this archive, or depend on the supplied attachment.

`stage-NN/rendered/level-NN.png` contains all 125 actual game-renderer previews at 1024×704. `index.html` is an offline review catalog with original-screen links; each stage has a five-by-five `overview.png` in level order. These captures are derived review artifacts, not runtime assets or independent goldens. Their hashes are recorded in `manifest.json`.
