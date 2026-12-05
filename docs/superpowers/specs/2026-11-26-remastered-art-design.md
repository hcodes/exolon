# Remastered reference artwork

Integrate the user's four reference images into the existing Remastered game: detailed cyan/yellow ship, lime gantry and turret, cratered planets, yellow rocks, white radar and rockets, cyan teleport frames and sphere generator, metal platforms, crystalline ground, white astronaut and neon instrument panel.

The references define presentation. Existing maps, coordinates, model, 30 Hz simulation, input, animated effects and all 125 screens remain authoritative. Keep other platforms and VR independent.

## Approaches

Use locally saved transparent raster atlases for detailed static objects and modular hero textures, with the existing Canvas rig, lights and effects. This is the proposed approach carried forward as the user supplied additional scene references. A purely procedural redraw would retain simpler surfaces; a single background screenshot would prevent correct animation, object removal and foreground occlusion.

Use the existing classic renderer and layer cache. Request the three atlases in the background only for Remastered or an active Split side. Optional textures must never gate Start Game. Cache loaded resources and pending requests; disposal must prevent late installation. Failed artwork loads retain the procedural renderer until the application reloads, following the existing optional-bank failure policy. Use versionAssetUrl and existing PNG copy/version support, without dependencies or runtime generation. Keep prompts, references and provenance in originals, and active atlases in src/assets/images/remastered.

Preserve geometry and source hue families. Crop sprites at their saved atlas coordinates and fit them to the existing object's bounds. Hero components follow the unchanged gait solver, including the original curved sole for exact floor contact. Render teleport pillars and generator pedestal in their existing foreground order, with the live scanning beam behind actors. HUD labels and values remain dynamic and accessible HTML controls remain intact.

Verify loading and disposal with unit tests; inspect real rendered screens, transparent openings, pickup/destruction, caching, Split and legacy in Chromium, Firefox and WebKit. Run npm test and npm run build before delivery. Physical Safari/TV/headset behavior is outside automated verification.
