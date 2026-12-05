# Turret barrel profile correction

The original turret stores each 8×8 glyph as eight consecutive row bytes, followed by the next glyph column. The previous review guide incorrectly interpreted those bytes as interleaved rows. This created a bulky middle sleeve in the first painted barrel, which was also stretched across the full 8px cell height.

`source-native.png` and `source-guide.png` decode the original first 16 bytes in the correct column order. The source has a compact 3px muzzle and a narrow 2px ribbed shaft. `generation.json` preserves the exact built-in ImageGen edit prompt, references, original output location and selected master hash. `barrel-master.png` is the unmodified high-resolution tool output. The previous master, atlas and packing metadata are retained separately.

The offline operations packer reduces the revised artwork into transparent bounds `(0,8,128,80)` within the same 128px cell. Runtime drawing retains the original 16×8 destination, eight recoil positions, clip, anchors and timing. No procedural duplicate is added. The other 23 cells have identical RGBA pixels to `previous-operations.png`.

The regression test checks the saved muzzle and shaft thickness and its firing height. Original maps, collision rules, historical source bytes and archived old guide remain unchanged. The [operations catalog](../operations-2026-11-28/index.html) uses the corrected guide; the [object catalog](../objects-2026-11-28/index.html) shows the updated moving barrel on both turret families.
