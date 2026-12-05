# Remastered space background pilot

Create five distinct backgrounds for stage-opening screens 1, 26, 51, 76 and 101 in Remastered. The user selected a mixed approach: saved painted space artwork with lightweight Canvas animation. This is a five-screen visual pilot before considering the remaining 120 screens.

## Approaches

Procedural-only scenery is compact but limits texture detail. Fully painted frames give composition control but cannot animate independently. The selected mixed approach combines one saved five-panel background atlas with the existing deterministic stars and subtle atmospheric animation.

## Composition

1. Cratered blue-grey moon, upper centre-right; leave the launch ship readable.
2. Amber gas giant in the upper right, curved cloud bands and a dark hemisphere.
3. Ringed planet in the upper centre-left, diagonal rings above the elevated platform.
4. Ocean world in the upper right, blue atmosphere and white cloud systems.
5. Two eclipsing planets towards the upper right, clear of the central ship.

Keep the lower playfield dark and preserve the saved map's planets, machinery, collision geometry, actors and HUD. Artwork belongs behind existing scenery. The title and other screens retain their existing presentation. Split's Remastered side uses the same renderer.

## Delivery and constraints

Save generated originals and prompts outside dist; ship a compact JPEG atlas under src/assets/images/remastered/art/. Decode it only for selected Remastered, through a content-versioned URL, independently of required sprite readiness. Late success or failure must respect application disposal. Missing optional background artwork preserves the existing background. Reuse the current per-screen raster cache and its disposal. Introduce no runtime dependencies, timers or model changes. Retain Canvas 2D and the legacy build.

Verify screen selection, optional-image failure, cache reuse and reset, animation, readable silhouettes and unaffected other screens. Run npm test, production build, targeted Chromium/Firefox/WebKit checks and legacy checks. Automated checks do not establish physical-device performance.
