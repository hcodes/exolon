# Shared Remastered level artwork and original composition

Use the supplied five-row Exolon map as a reference for all five stages and 125 screens. The user requests modern artwork in Remastered, reuse of repeated sprites, and original object placement and overlap. The recovered `src/data/world.json` is authoritative for gameplay composition; generated scene illustrations are style references.

Use one additional shared transparent fixture atlas for double launchers, beacon heads/bases, hoppers, two fixed gun housings, suit chambers, yellow column sections and cyan/green crystals. Reuse existing scenery, machinery and rigged hero atlases. Do not install full generated level screenshots as backgrounds: they contain interpreted geometry and captured dynamic objects.

Derive original placement order, witnessed full object bounds, final visible ownership and separate foreground masks from the saved world. Restore action markers that inherit an earlier floor bitmap without treating genuine mine glyphs as floor. Do not invent entirely hidden geometry. Respect wrapped map origins and preserve transparent openings. Clip shared artwork to its source-owned cells, with foreground clipping separately constrained to overlay-zero cells. Retain animated projectiles, effects, turret recoil, player rig and the unchanged model.

Optional fixture loading uses content-versioned local assets through the existing Remastered installer and its cancellation/cache guards. Missing or malformed fixtures retain the existing three atlases and procedural fixture fallback. No new dependency, runtime generation, archive read, platform behavior, simulation, map data or golden reference changes.
