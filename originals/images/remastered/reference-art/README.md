# Remastered scene reference artwork

The user supplied four rendered scene references on 26 November 2026. `screen-001.png`, `screen-002.png`, `screen-003.png` and `screen-006.png` preserve those attachments byte-for-byte. They are visual references, not recovered game resources or gameplay golden images.

The built-in `image_gen` tool generated two scenery sheets and a modular astronaut sheet in the same style. The original generated scenery sheets are retained as `generated-scenery.png` and `generated-machinery.png`. A second image-generation pass removed their backgrounds, including the gantry, portal and generator openings. The hero sheet was generated with alpha directly. The selected tool outputs are stored unchanged as runtime PNGs:

- `src/assets/images/remastered/art/scenery.png`: 1254×1254, spacecraft, gantry, turret, yellow rock, radar, rocket, yellow crate, grayscale moon and crystalline ground.
- `src/assets/images/remastered/art/machinery.png`: 1536×1024, teleport frame, hollow sphere generator, green platforms, white stone support, white crate and yellow edging.
- `src/assets/images/remastered/art/hero.png`: 1536×1024, normal/armored/death upper bodies, thigh, shin and boot.

`prompts.md` records the generation briefs and final cutout prompts. `provenance.json` records the exact input/output SHA-256 hashes. The atlas crop rectangles in `src/view/remastered-art.ts` were checked against these saved files; the tool did not consistently produce the initially requested grid dimensions. There is no image generation, extraction or archive read during build or gameplay.

The Canvas renderer keeps the recovered object bounds and existing simulation. Static art uses the current-scene raster cache; tinted moons are small view-owned canvases. Hero textures follow the existing joint/gait solver, and the textured boot uses the same curved sole as the procedural drawing. Teleport scan, fixture lights, ship exhaust, projectiles, particles and enemy motion remain live Canvas passes. Other classic platforms and VR do not use the PNG atlases.

The ground turret's barrel is cropped from the same saved sprite and drawn separately from its cached housing, using the existing nine source recoil phases. Remastered uses a 32-pixel presentation stride and fuller thigh/shin textures. The complete torso and pelvic armor are preserved, with hip joints placed inside the suit. The recovery knee folds while the boot clears the floor by about 2.5 pixels; the other foot stays planted. Foot contact, movement speed and collision geometry are preserved. The shared VR gait retains its original stride and proportions. These are renderer changes; the saved PNG bytes and their hashes remain unchanged.

PNG requests are shared for the application's lifetime and never gate Start Game. A failed or malformed image retains the complete procedural presentation until the application is reloaded. Successful late loads update view caches only; graphics selection, music, timing and resumption remain owned by the current selection/controller.

Automated checks do not establish physical historical Safari, TV or headset performance. These new reference-derived assets do not replace or redefine any original-platform provenance or independent golden hashes.
