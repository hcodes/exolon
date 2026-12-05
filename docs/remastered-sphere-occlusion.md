# Generated sphere occlusion

Small spheres emitted by sphere generators use a different original drawing path from the larger flying orb enemies.

In the original disassembly, [actions_spheres.asm](https://github.com/rusarh/exolon-esl/blob/main/asm/actions_spheres.asm) selects sprite 7 and calls `Sprite8x8_XOR_Preshifted` for both erasure and drawing. [graphics_sprites_code_8x8_preshifted.asm](https://github.com/rusarh/exolon-esl/blob/main/asm/graphics_sprites_code_8x8_preshifted.asm) XORs the pre-shifted bytes directly into screen memory without consulting `over_player_tab`. Small spheres can therefore remain visible over both vertical columns and horizontal panels; their movement and collisions are separate from this drawing rule.

The [16×16 drawing routine](https://github.com/rusarh/exolon-esl/blob/main/asm/graphics_sprites_code_16x16.asm) explicitly consults `over_player_tab` and masks the shifted sprite. That path applies to the larger flying orb enemies. Raffaele Cecco's original code was disassembled by Sergey Erokhin; the published disassembly is licensed CC BY-SA 3.0.

The existing ZX renderer preserves this distinction. Remastered previously drew all moving sprites before its shared scenery foreground pass. Columns were redrawn over small spheres, while horizontal ground/panel blocks were not part of that pass, causing inconsistent visibility. Remastered now draws generated spheres once in a separate pass after foreground scenery. Larger enemies, the pursuer, player, map coordinates, simulation and collision logic retain their existing paths.

`tests/browser/remastered-spheres.ts` compares six independent original foreground-cell fixtures: green horizontal platform, white support, green column, yellow horizontal edging, yellow column and later green panel. It verifies actual ZX XOR ink changes and small-sphere visibility in Remastered with procedural/atlas artwork at 2× and 4×. A larger flying-orb control retains column occlusion, and a playfield-edge control preserves the HUD. The scenario runs as part of `--remastered-artwork-only`.

## Verification on 28 November 2026

The new comparison passes in Chromium, Firefox and WebKit: six ZX fixtures and 24 Remastered variants per engine, plus four larger-orb/HUD controls. Procedural and textured material use their actual alpha; the larger-orb control bounds transmitted color by foreground opacity rather than assuming that generated atlas pixels are fully opaque. The new test first reproduced complete small-sphere occlusion behind textured white support block 24 on screen 3.

The full artwork scenario passed in Chromium and Firefox. WebKit passed the new sphere comparison, 125-screen composition check and actual artwork/cache checks, then timed out twice when its separate disposal scenario attempted to click Home → Platforms. That UI lifecycle failure is reported separately from the sphere fix. The independent legacy scenario passed in all three engines.

The original source files were read directly from the public ESL disassembly. Their SHA-256 values at verification were:

- `actions_spheres.asm`: `7723cb003fb271195f62908e9176f41a3d66fa822a68d93ea9f4748d7ede54aa`.
- `graphics_sprites_code_8x8_preshifted.asm`: `dd2e210bdb0b5c5068c9d4ebc102b3d7951fde7cb3f7d21063854a8d85368540`.
- `graphics_sprites_code_16x16.asm`: `8d161912b00d20a6130b261f8c273d4801470345da9edd0e42d60781801e5d1b`.

These identify external evidence; no recovered resource, historical hash or gameplay golden was changed.

## Actor occlusion correction on 28 November 2026

The original [24×32 player routine](https://github.com/rusarh/exolon-esl/blob/main/asm/graphics_sprites_code_24x32.asm), like the 16×16 enemy routine, reads `over_player_tab` and masks the shifted sprite before drawing. This applies to both astronaut suits. Its SHA-256 at verification was `7b52fcf5cced56976526e92c7d5418f9917ddee078d08615547da2ac29a47e93`; the two smaller routines still match the hashes above.

Remastered's foreground pass selected columns, supports and several special fixtures by block family. That omitted horizontal panels and the spacecraft hull despite their original foreground cells. The pass now reuses the static artwork dispatcher inside every item's final `foregroundCells` mask, retaining the special portal, suit-chamber and sphere-generator front pieces. Original cell ownership controls layering; the saved artwork's alpha still preserves openings. The separate generator-sphere pass remains after the foreground and before the HUD.

`tests/browser/remastered-occlusion.ts` contains 13 independent saved-map fixtures for blocks 2, 10, 14, 23, 24, 25, 33, 34, 38, 52, 54, 60 and 61. Each compares the ZX foreground's actual ink with and without the ordinary astronaut, armored astronaut, larger flying orb and pursuer. Remastered checks both rendering scales and cached composition, bounds transmitted actor color by actual foreground alpha, and disables each fixture's mask as a positive control to ensure real actor pixels were sampled. Per browser this covers 52 ZX and 104 Remastered actor/foreground combinations. Run it with `npm run check:browser -- --remastered-occlusion-only`; it is also included in `--remastered-artwork-only`. The test reproduced a missing foreground hull before the correction and passes in Chromium, Firefox and WebKit afterward.

### Support/panel junctions

The saved textures retain transparent edge padding and irregular silhouettes. Even correctly ordered foreground artwork therefore left roughly one or two game pixels between some adjoining supports and panels. The earlier actor test sampled only opaque artwork, so it did not detect these gaps.

`src/view/remastered-junctions.ts` adds narrow opaque connection collars beneath the artwork in both scenery passes. A collar requires adjoining foreground cells from a surviving support and panel at the support's outer boundary; it cannot extend into an interior opening, background cell or missing neighbor. The collars use the support's shaded palette color and share the existing scene cache lifecycle. Source maps, collisions, atlas bytes and generated-sphere layering remain unchanged.

`tests/browser/remastered-junctions.ts`, included in the occlusion scenario, first reproduced the upper white-support gap on screen 3. Eight hand-checked map contacts cover top, bottom and side abutments on screens 3, 6, 11 and 53. At 2× and 4×, the test requires opaque seams in direct and cached foreground rendering, checks 64 astronaut/enemy/pursuer combinations with exposed-mask positive controls, and verifies open-frame holes and removal of a destroyed support's collar.

Verification after this correction: `npm test` passed all 691 unit tests and static checks; `npm run build` passed. Both the full `--remastered-artwork-only` scenario (including all 125 screen compositions and disposal) and `--legacy-only` passed in Chromium, Firefox and WebKit. These are browser checks, without physical legacy-device testing.
