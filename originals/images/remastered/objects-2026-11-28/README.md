# Shared Remastered object artwork

This archive contains 35 high-resolution object-family masters used by 54 static source block IDs across all 125 screens. Runtime loads the saved 1536×1536 `objects.png` atlas from `src/assets/images/remastered/art/`. Mine block 12 and the moving pump at block 22 reuse the existing operations atlas. The hero, enemy and operations atlases remain separate.

Original colors, native repeating segments, object positions, transparent openings and final background/foreground ownership come from the saved source data. Palette variants reuse family artwork; ground beds, edging and barrel stacks repeat native segments. Moving turret barrels remain separate from fixed housings. Ship exhaust and the four painted portal-glass lights keep their own animation paths.

- `source-manifest.json` and `source/`: original block inventory, native masks, tile attributes and enlarged guides.
- `generation-prompts.json`, `generation.json` and `generation-revisions.json`: prompts and generation provenance, including retained earlier studies.
- `*-master.png`: selected high-resolution family artwork; `*-initial.png` and `*-study-2.png` preserve earlier generated variants where present.
- `packing.json`: active atlas dimensions, cell placement and hashes. The runtime atlas contains six columns and six rows of 256px cells, with 35 occupied family cells.
- `comparison.mjs`: exporter for the original ZX / saved master / actual runtime comparison catalog and overview images.
- [Comparison catalog](index.html): 55 source block records with native proportions, separate moving-barrel labels and the actual runtime palette/repeat rules. The four overview sheets cover [structures](overview-structures.png), [props](overview-props.png), [terrain](overview-terrain.png) and [planets](overview-planets.png).
- `portal-lenses.json`: measured raw and packed glass rectangles for the four portal lamps; cyan frame posts remain outside the animated crop.
- `previous/` and `previous-assets.json`: exact bytes and hashes of the replaced scenery, machinery and fixture atlases. Existing historical provenance remains unchanged.

Repack from the saved masters, using Node.js and the installed Playwright Chromium browser:

```sh
node tools/graphics/objects.mjs
```

To refresh the comparison after packing, keep the local site available at `http://127.0.0.1:8091/` and repository checks idle, then run:

```sh
node --experimental-strip-types originals/images/remastered/objects-2026-11-28/comparison.mjs
```

The comparison reads the actual source and runtime drawing factories. These are explicit offline operations. Normal builds copy saved runtime assets without reading this archive, running image generation or rebuilding the comparison.
