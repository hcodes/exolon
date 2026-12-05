# Remastered projectiles, mechanisms and effects

Created 28 November 2026 with the built-in `image_gen` tool. The selected artwork follows original ZX silhouettes and the colored Exolon fixture style: saturated enamel, dark recesses and controlled highlights. Full-resolution masters retain their generated alpha; the game reads only the reduced saved atlas in `src/assets/images/remastered/art/operations.png`.

Open [the comparison catalog](index.html) for original pixels, selected masters and actual downsampled runtime drawing. The three category sheets are [projectiles](overview-projectiles.png), [mechanisms](overview-mechanisms.png) and [effects](overview-effects.png). [Animation samples](overview-phases.png) cover the recovered explosion sequences and mechanism phases. Reused hostile missiles and the twin-ring pursuer are in the [enemy catalog](../enemies-2026-11-28/index.html).

## Provenance

- [barrel-profile-2026-11-28](../barrel-profile-2026-11-28/README.md) records the thinner turret barrel revision. Its corrected source guide decodes the two consecutive 8-byte glyph columns; the earlier interleaved guide and generated master remain archived. The runtime keeps the 16×8 recoil slot and uses a thin painted shaft with transparent padding. All other operation cells retain identical pixels.
- [generation.json](generation.json) contains the exact 24 prompts and original built-in output locations. The first reference is a decoded original silhouette; the second is existing colored Exolon fixture artwork for style.
- [generation-revision.json](generation-revision.json) records the final enemy energy point correction. The first study looked like a physical indicator; it is retained as `enemyShot-rejected-device.png` and is excluded from the atlas.
- `*-master.png` are selected high-resolution outputs, copied without editing. `source/` contains mechanically decoded silhouette guides. The guides for modern smoke, pickup, teleport and shot feedback illustrate the shared particle family; these effects do not have independent original object bitmaps.
- [packing.json](packing.json) records each selected master hash, alpha crop, destination cell bounds and final atlas hash. The catalog adds comparison capture hashes.
- [generation.json](generation.json) preserves the first 24 exact prompts. [generation-revision.json](generation-revision.json) records the final pure-energy hostile point; the framed-device study was rejected and retained separately.

## Shared runtime resources

Turret bullets reuse the same saved energy-point texture in a centered 6×6 visual halo. The original 2×2 body center, collision rules, movement and timing remain unchanged; no extra procedural lightpoint is drawn. The catalog records source size separately from display size. [Visibility evidence](../shot-visibility-2026-11-28/README.md) documents the change.

The 24 atlas cells are red generator sphere, player rocket, blaster, hostile point, turret barrel, exhaust, mine fire, voltage arc, beam, pump, floor lamp, ignition sparks, explosion bloom, late sparks, teleport shimmer, pickup sparkle, smoke, debris shard, muzzle flash, impact, mine, ceiling lamp, narrow panel lamp and wide panel lamp. Left/right shots and animation phases reuse these resources. Hostile missile families reuse the existing enemy atlas.

Muzzle flashes use the emission direction saved when the shot event arrives, including left-facing turrets. A later player turn cannot flip an existing flash. Player shot event coordinates are translated from the original center anchor to the visible gun mouth without changing projectile coordinates.

All four lamp variants retain the original 8×8 glyph padding and eight-color cycle, including black/off. The beam retains the centered source stripe. Pump positions and foreground cell masks, 16×8 recoil clips, low 16×8 mine fire and spacecraft nozzle anchors remain tied to source geometry. Generated red spheres retain their painted red palette and the original unmasked foreground pass. Texture tinting is cached and preserves soft alpha.

Teleport lamps use the four measured glass faces already painted in the portal artwork, with no additional fixture sprite. Small cached crops retain their original white highlights and alpha while fading between hues every 800ms on the paused visual clock. Other lamp variants keep their original source-cell positions and ink cycle. Portal map coordinates, collision rules and foreground ownership are unchanged.

Exhaust uses the saved painted white/yellow/orange palette throughout: spacecraft, standalone burners, rockets and the astronaut's jetpack retain the same thermal detail. Single source-ink tints are reserved for the other operations that require palette cycling. Standalone burners flicker subtly with the paused visual clock, retaining their exact 8×16 bounds; ship flame length continues to pulse at its original artwork anchors.

The original small particle sequence is shifted frames `[3,4,5,3,5,4,5,5,5,6]`; the large dissolve sequence is small-bank frames `[5,5,6,6,7,7,8,8,9,9,0]`. Terminal frames are blank. This catalog corrects the old review sheet's large-explosion sample labels without changing historical assets or original bytes. Modern interpolation and feedback remain presentation effects, not a claim of bitmap-exact original animation.

## Offline packing

Run `node tools/graphics/operations.mjs` from the repository root to reduce the selected saved masters into 24 shared 128px cells (six columns, four rows). Lamps use the original occupied glyph bounds inside their nominal cells; the beam retains a centered half-width stripe. Canvas performs high-quality downsampling. No image generation runs during packing or normal builds, and no new dependencies are required.

With the local server running, regenerate comparisons using `node --experimental-strip-types originals/images/remastered/operations-2026-11-28/comparison.mjs`. The generator imports the current factory through the existing test-only reference module service; its captures are review artifacts rather than independent gameplay goldens.
