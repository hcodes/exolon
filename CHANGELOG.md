## 05.12.2026

- Send Metrika visit parameters through `metrikaParams()` with the `Action → name → value` hierarchy for opening Settings, toggling Fullscreen, clicking Home and choosing a platform on the home picker. Share reporting across classic, native and VR controls, preserve one page view per document and tolerate blocked analytics transports.

- Replace the home picker’s VR banner with Split and a ZX Spectrum/Remastered comparison preview. Preserve the eight-banner layout, modern/legacy input and title audio, and keep VR code and guarded direct URL entry available.

- Add direct launch links for all platforms and modes to the README list.

- Rename the Amstrad CPC launch URL to `platform=amstrad-cpc` across direct entry, picker links and Version changes. Retain the internal `cpc` graphics identifier, stored preferences and resource paths; the former `platform=cpc` value now opens the platform picker.

- Record compression of the remaining 11 JPEG images and consolidate the favicon's shared yellow fill, saving 179,863 bytes (10.9%) across these assets. Preserve every decoded JPEG pixel and dimension, along with all favicon paths and effective fills.

- Verify archived PNGs and native banners by dimensions and decoded RGBA hashes instead of encoded file bytes, retaining all 31 previous image samples and independent references captured from verified pre-compression Git sources. Keep exact byte checks for other original resources and preserve historical source hashes. Support optimized grayscale PNGs, including the one-bit Sharp banner; test that re-encoding passes while color, alpha and dimension mutations fail.

- Record compression of 936 PNG files across runtime artwork and image archives, reducing their combined size from 473,189,837 to 365,277,717 bytes (22.8%) while retaining every image's dimensions. Keep historical byte hashes unchanged; the existing archival and native-banner byte-preservation checks report the recompressed files.

- Decode optimized indexed PNGs in the offline graphics codec, including 1/2/4/8-bit palettes, packed scanlines and palette transparency. Restore complete social-preview builds from the compressed loading banner without rewriting source artwork or archival hashes; verify its pixels against the preserved independent RGBA hash.

- Show a compact spinner while a platform's code, initial game resources or selected graphics are loading. Hide it on readiness, failure and cancellation; preserve the current game view, input, reduced motion and compatible builds without adding a loading cover or progress text.

- Replace the Remastered teleport's swelling synth sound with the original Exolon AY tone/noise sequence and fading pulses. Retain all 74 driver frames, soften high-frequency edges and add only short stereo reflections; preserve single playback on departure, re-entry, pause and the original platform sound banks.

- Align the game viewport frame with the actual contained canvas image instead of its letterboxed container. Preserve classic and native screen ratios, resize/orientation/Fullscreen behavior and game input; observe layout changes with a polling fallback for older browsers and dispose every observer, listener and scheduled update on unmount.

- Restore the two preserved Remastered intro JPEGs byte-for-byte from their verified Git originals after recompression broke the archival-resource test. Keep both recompressed copies in a separate archive with provenance; retain all independent expected hashes.

- Bake the native aspect ratios of all 35 Remastered object families into their shared atlas, correcting the 29 rectangular families previously stored as squares. Draw cropped frames with a single uniform scale, retaining repeating sections, palette variants, mirrored rails, original placements and collision geometry. Update portal-glass sampling for the new frames and keep title planets round throughout their black-hole flight. Verify all families and all 125 screens against the preserved preceding artwork.

- Rebuild the optional Moon and solar-system JPEGs from the preserved PNGs, clearing hidden and nearly transparent RGB without extending their silhouettes. Use full-resolution 4:4:4 color to reduce edge artifacts, preserve both alpha masks byte-for-byte and keep stars behind the planets. Check raw backgrounds and translucent edges against the independent PNGs.

- Remove the redundant CHEAT MODE description from Settings and close the resulting space above its options.

- Restore the five native platform banner PNGs byte-for-byte from their verified historical versions after recompression changed their encoding. Preserve the independent PNG/RGBA hashes and repair static social-preview generation without weakening tests or changing the artwork.

- Move keyboard, TV remote and VR controller reference text into a shared Controls group in Settings. Remove the former Home/footer copies while preserving the original Controls/Define Keys entry, accessible game descriptions and live touch controls.

- Convert optional Remastered Moon and solar-system color artwork to JPEG with separate lossless PNG alpha masks, reducing their combined download from 3,780,700 to 1,350,306 bytes. Compose each transparent surface once after both files decode; preserve optional loading, original dimensions, rings, halos and procedural fallbacks. Keep all gameplay sprite atlases in PNG and archive the exact preceding files.

- Add double-chevron screen-selection buttons for ten-screen jumps beside the single-chevron one-screen buttons in classic, native and VR applications. Preserve each platform's boundary behavior and keep all four controls clear of Home and Fullscreen on narrow displays.

- Animate Remastered laser fire with travelling texture folds, changing length and independently bending plumes anchored at each nozzle. Keep the saved thermal colors and simulation-clock pause; verify visible 100ms motion at native size beyond brightness flicker.

- Align both Remastered laser exhausts with the cyan nozzle mouths measured in the saved emitter artwork. Preserve map coordinates, beam collisions and flame timing; check all ten placements at both scales with direct and cached scenery.

- Hide the Remastered mine body after contact, retaining its separate flame and the original explosion and respawn rules. Check all 53 mine placements and the procedural fallback.

## 29.11.2026

- Add a golden-yellow Moon after Venus and before Earth in Remastered SCORE. Raise and settle the Moon above Earth’s left horizon, retaining both bodies in the finale and reduced motion. Load its detailed transparent artwork independently with a matching yellow procedural fallback; preserve the wide Earth, its timing and the score table.

- Limit the Remastered SCORE flight to Sun → Mercury → Venus → Earth. Begin Earth’s approach after Venus and settle the wide Earth finale at 14 seconds, retaining the corrected relative sizes, reduced motion and score-page duration.

- Move the Remastered SCORE Saturn pass inward so its complete ring artwork stays inside the screen after the planet-size correction, preserving its globe size and flight timing.

- Size the Remastered SCORE planets from NASA equatorial diameters on a shared square-root display scale, preserving the globe-size order and readable rocky worlds. Keep the Sun larger than every passing planet, correct Uranus versus Neptune, and grow Earth from its nominal size during the final close-up while retaining its stopped 248px finale.

- Reduce the Remastered SCORE panel's background blur by doubling its downsample buffer resolution, preserving the translucent panel and sharp score text.

- Replace the Remastered SCORE looping planets with a flight from the Sun past Mercury, Venus, Mars, Jupiter, Saturn, Uranus and Neptune, ending at Earth. Raise the 248px Earth from below, stop its upper edge at mid-screen and hold it behind the score table. Restart on score entry and show the settled Earth for reduced motion. Use a new detailed transparent ImageGen atlas with solar granulation/corona, rocky craters, gas bands, Saturn rings, Earth continents and cloud systems; load it independently after required sprites with a procedural fallback.

- Gently wave the Remastered EXOLON letters vertically with separate sine phases after their entrance. Ease in the motion, preserve the frozen title clock and keep the settled letters still for reduced motion.

- Reveal the Remastered title's EXOLON word upward from a horizontal line, clip the hidden letters below it and fade the line away once the word has risen. Start the entrance after artwork is ready, replay it on title return and show the finished logo immediately for reduced motion.

- Lower the Remastered title wireframe funnel by 6 native pixels and move the planet infall destination with it.

- Spread the rising Remastered SCORE planets across separate horizontal lanes at different initial heights, keeping their silhouettes apart throughout repeated vertical passes.

- Animate Remastered SCORE planets smoothly from bottom to top, with larger, nearer planets moving faster and returning below the screen only after fully leaving the top. Preserve the edge layout, reduced motion and frozen animation clock.

- Remove the solid sphere and filled glow from the Remastered title black hole, leaving only the animated cyan wireframe. Tilt the funnel opening toward the viewer and align its throat with the planets’ shared destination.

- Reduce the vertical Remastered title caption size by 25%.

- Rotate the muted Remastered title caption 90 degrees clockwise and place it beside the final N in EXOLON.

- Give the first-screen Remastered ship a gentle 3px vertical hover after descent, with smooth turns and a continuous phase into gameplay. Keep its hull, exhaust and teleport beam attached, and freeze the motion with the game clock.

- Rework the Remastered title black hole as a shaded vector sphere above a cyan gravity-well wireframe, following the supplied reference. Animate the grid contours inward and gently twist its meridians on the shared title clock, retaining simultaneous planet infall, reduced motion and legacy Canvas support.

- Lower the Remastered title caption by 6px and give it a muted blue-gray color.

- Add a first-screen Remastered arrival: the ship descends from above, projects a white teleport beam and reveals the astronaut at the original spawn. Hold gameplay until the sequence completes, preserve pause/resume, replay on new games and restarts, and support Split and legacy rendering without changing the original model.

- Align both Remastered spacecraft flames with the nozzle mouths in the current packed ship artwork. Check both attachments and continuous flame pixels below the rims across all ship placements and rendering scales.

- Add a glowing black hole above the Remastered title, with simultaneous spiral motion of all planets, gradual shrinking and disappearance, followed by a slow scene reset. Lower the logo and captions, freeze the new animation for reduced motion, and preserve the static score-screen planets.

- Restore clearly visible Remastered star twinkling with quicker independent brightness rhythms and a wider contrast range. Verify repeated half-second changes at native display size, while retaining fixed positions, persistent cores and pause behavior.

- Raise the absolutely positioned screen selector by 12px while preserving the original game field size and legacy layout calculations.

- Give the Remastered scrolling scores panel a dark background at 25% opacity with blurred scenery, keeping names and numbers sharp. Reuse a small Canvas buffer for legacy-compatible blur and release it on renderer reset.

- Lower the EXOLON logo slightly on the Remastered scores screen.

- Make Remastered background stars persist at fixed positions with gentle, independent brightness variations. Replace repeated disappearances, relocations and ray flashes with steady cores and soft halos; retain colors, planet occlusion and the paused visual clock.

- Remove the redundant HALL OF FAME label from the Remastered scores and name-entry screens.

- Launch Remastered bullet artwork from the same painted barrel tips as muzzle flashes, interpolating the initial flight segment and retaining each round's launch height after the astronaut moves, turns or changes suits. Preserve the original simulation positions, collision checks and five-substep speed; clear presentation history on resets and screen changes. Check both barrels, directions, poses, scales and real model firing.

- Remove the Remastered sky crossfade between gameplay screens. Show each destination background immediately, reuse the scenery cache and remove the temporary blending buffers. Update browser checks for immediate and rapid crossings at both rendering scales.

- Break the Remastered astronaut into rotating fragments of the current suit on defeat, then fade them out before respawn. Anchor debris at the impact position, freeze it with the simulation clock, keep the astronaut hidden at game over and preserve original life-loss timing. Add `--remastered-death-only` browser checks for both suits, directions and scales, pause, late graphics selection and repeated deaths.

- Fill only the Remastered title's EXOLON letters with the saved yellow artwork, starting at the soldier's face before panning to the green weapon. Slowly pan the picture vertically with sinusoidal sideways motion, preserve the letter holes and surrounding scene, and freeze the crop for reduced motion. Reuse the versioned banner with a gradient fallback if it cannot decode.

- Attach Remastered muzzle flashes and sparks to the painted rifle tips using the astronaut's interpolated position, body offset and lean. Measure each suit's barrels from the saved atlas, retain firing direction and barrel count after emission, and check standing, crouching, walking and jumping in both directions and rendering scales.

- Make the Remastered pursuer continuously emit animated fire: layered bending flame tongues, pulsing heat, drifting residual wisps and outward-moving embers. Reuse the saved thermal exhaust artwork, retain simulation-clock pause and foreground occlusion, and verify visible 100ms flame changes at native game size with the body and emission history held still.

- Add intermediate Remastered astronaut poses for crouching, standing, takeoff, jump descent and landing recovery. Interpolate foot targets with constant-length legs on the simulation clock, preserve immediate controls and original collisions, and reset transitions on discontinuities. Cover both suits, directions and scales, pause and rapid crouch reversals.

- Smooth the Remastered player's rocket heading independently of position interpolation, preventing overshoot and reverse turns between measured flight directions. Keep the body, nozzle and flame aligned, retain source motion and collisions, and preserve hostile rockets and VR sampling. Check both directions and rendering scales, frozen clocks and fresh launches.

- Give the Remastered player rocket a realistic jet ignition and a separate rushing arrival with a low impact, using deterministic stereo PCM through the existing Web Audio bank. Identify player-rocket explosions at every flight end, stop the launch on early impact, and retain other explosions and original sound banks. Add a focused `--rocket-audio-only` browser check for native playback, pause and bank switching.

- Move the tiny violet and emerald planets out of panel-heavy Remastered screens20–21 to open sky on41 and46, enlarging their frames from36 to88px. Leave a clear starfield between the original panels, align star reservations and dust with the new positions, and preserve maps, source masters, the other eight planet cells and three unchanged atlas pages. Archive the preceding planet page and updated42-scene manifest.

- Restore the Remastered idle pursuer's burning trail with a ten-tick history of stationary fire particles, matching the existing original-mode emitter. Reuse saved flame artwork, freeze emission and fading with the simulation clock, preserve foreground occlusion, and clear the trail on scene changes and resets. Add rendered checks for visible fire, pause, expiry and reset at both scales.

- Seal Remastered support/panel junctions with narrow opaque collars behind the saved artwork, using only adjacent surviving foreground cells. Close top, bottom and side gaps caused by transparent sprite edges while preserving open frames, destroyed supports and the separate small-sphere pass. Verify both astronaut suits, flying enemies and the pursuer at both rendering scales with direct and cached scenery.

## 28.11.2026

- Make Remastered orb plasma visibly flow at native 12–16px sizes with faster filament motion, a wandering core and bright energy packets travelling toward the chamber wall. Verify 100ms motion through the public renderer at both internal scales while retaining the frozen simulation clock and intact shell.

- Continue Remastered skies with a quiet eclipse on36, Pillars of Creation on37, Egg Nebula on38 and an auroral Jupiter on39. Replace the proposed distracting galaxy field with the eclipse, fit each complete subject to an unobstructed map window and preserve dark movement areas. Extend the existing fourth optional page to1536×3168, retaining earlier decoded cells, three JPEG pages, four independent optional requests and gameplay. Archive four ImageGen masters, exact prompts, prior page and42-source manifest.

- Add animated plasma cores and flowing energy filaments inside Remastered flying orb enemies, preserving their metal silhouettes, source colors, interpolated sizes and foreground occlusion. Drive the effect from the simulation visual clock so it freezes with gameplay.

- Add a powerful two-planet collision to Remastered screen35, with distinct cold/copper crusts, a compact hot impact seam, molten fissures, ejecta and a restrained paused-clock shockwave. Fit the complete event inside the clear upper-right window and enlarge only the existing fourth optional page to1536×2112. Preserve the earlier six cells pixel-for-pixel, first-three JPEG bytes, maps and gameplay; archive the prior page, exact prompt and complete38-source manifest.

- Add a restrained asteroid cloud to Remastered screen34, placing irregular rocks at different apparent depths inside the saved upper sky opening. Fill the final fourth-page cell without changing loader dimensions or request count, preserve earlier backgrounds and transitions, and archive the previous page, exact prompt and complete37-source manifest. Verify the cloud's frame, brightness and structure visibility at both scales.

- Fix Remastered actor occlusion by applying the original foreground-cell mask to every static artwork family, including horizontal panels and spacecraft hulls. Keep both astronaut suits, larger flying enemies and the pursuer behind solid foreground material, preserve transparent openings and the separate small-sphere pass, and verify 13 saved-map fixtures against ZX at both rendering scales in Chromium, Firefox and WebKit.

- Add a mixed Remastered sequence on screens29–33: an amber storm planet, compact stellar stream, edge-on galaxy, cyan/violet spatial rift and olive world with near-vertical rings. Fit each subject to saved clear sky, animate restrained rift arcs and preserve unused planet studies after the user's mixed-phenomena clarification. Add a fourth bounded, independently streamed optional page while preserving the first three JPEGs and previous31 assignments.

- Crossfade only Remastered skies over450ms between adjacent gameplay screens using simulation-derived visual time. Preserve immediate structures, actors and input; freeze on pause, snap for reduced motion, resets and jumps, and continue rapid crossings from the currently visible blend. Cache the current backdrop separately from structures, release temporary buffers after completion and all buffers on reset, and verify real-browser start/middle/end, pause, reset and native reduced-motion behavior.

- Continue Remastered planet backgrounds on screens 23, 24, 25, 27 and 28 with a blue ringed world, illuminated city world, pearl cloud world, copper crater world and amethyst world. Preserve screen 26's pulsar, fit full silhouettes to saved clear sky windows, and extend the third optional atlas to ten cells within the established image budget. Retain the first two pages byte-for-byte and earlier third-page cells pixel-for-pixel; archive the prior page, new masters, exact prompts and complete 31-screen manifest.

- Add five moderate Remastered planets to screens 18–22: cyan ice, ochre desert, violet gas, emerald terrestrial and dark lava worlds. Compose transparent painted masters into saved-map clear sky frames, with smaller disks inside the beam gaps on screens 20–21. Preserve the earlier two JPEG pages byte-for-byte, stream a third bounded optional page independently, and retain per-page fallback and disposal guards. Verify all six completion orders, exact page routing, rendered size and structure visibility.

- Make Remastered turret bullets readable by drawing the existing painted lightpoint as a centered 6×6 halo, preserving the original 2×2 collision body, trajectory and speed. Check the bright core at 1×, 2× and 4× display scales and update the comparison catalog.

- Reduce the red celestial body and prominence loops on Remastered screen 17 to roughly two thirds of their previous size. Retain the dark composition and surface colors, align the star reservation with the smaller silhouette, and preserve the earlier source, extension atlas and manifest. Add a rendered-size check at both scales.

- Slim the shared Remastered turret barrel to a compact gold muzzle and narrow ribbed shaft. Correct the review guide's column-major glyph decoding, retain the original 16×8 recoil slot and firing height, and preserve the other 23 operation atlas cells byte-for-byte at the pixel level.

- Add Remastered backgrounds for screens 13–17: interacting galaxies, a ring-shaped planetary nebula, a meteor stream, a protoplanetary disk and a red supergiant with prominences. Fit the main subjects to clear saved-map sky windows, adjust the nebula away from screen 14's upper weapon, preserve the earlier sixteen assignments and base atlas bytes, and enlarge only the independently loaded optional extension page. Archive source prompts, the previous extension and current packing hashes; verify actual foreground visibility, both scales, animation, caching and fallback.

- Align Remastered mines and spent-mine fire with their original two floor glyphs instead of lifting them one tile above the platform. Check all 53 mine placements, including raised platforms, without changing source maps or collision rules.

- Expand Remastered space scenery to sixteen screens with a globular cluster (5), supernova remnant (8), binary stars (11), pulsar (26) and ice moon (76). Move the ocean world to 9, gas giant to 10 and comet to 12 to match clear sky geometry, replacing runtime shrinking and offsets with full-size backgrounds. Stream two bounded optional atlas pages independently without delaying required sprite readiness, retain per-page original-sky fallback and disposal guards, and preserve earlier source images, manifests and atlas bytes.

- Redraw all Remastered static objects as 35 shared high-resolution families covering 54 source block IDs across all 125 screens. Replace the scenery, machinery and fixture atlases with one saved 1536×1536 object atlas, preserve original color variants, transparent openings, native tiling and foreground masks, and retain separate turret recoil, ship exhaust and portal lights. Reuse the existing operations textures for mines and the moving pump; archive original references, prompts, masters, prior atlas bytes and an updated comparison. Add an explicit offline object packer without adding generation or archive dependencies to normal builds.

- Align Remastered teleport lights with the four painted glass faces instead of overlaying separate lamp-panel sprites at the original tile positions. Preserve white highlights, fade smoothly between source hues every 800ms using the paused visual clock, retain source foreground masks and release the small tint cache on reset. Check all 70 portal placements and their color cadence.

- Preserve the painted white core and yellow/orange thermal folds of Remastered exhaust instead of flattening ship and standalone flames to a single source ink. Retain exact nozzle anchors, flame bounds and paused-clock flicker; verify both rendered heat-color ranges and all ship attachments.

- Fold both Remastered astronaut knees forward in the hit pose and raise both boots, replacing the nearly straight near leg. Keep the two feet visibly separated, preserve the shared classic/VR pose and gameplay geometry, and check both textured legs at two display scales and facing directions.

- Redraw Remastered projectiles, animated mechanisms and effects from original ZX silhouettes as 24 high-resolution colored masters, reduced into one shared operations atlas. Cover player shots, red generator spheres, turret barrels, four lamp shapes, pumps, mines, exhaust, voltage, beams, explosions, teleportation, feedback and debris. Preserve original coordinates, clipping, recoil, palette cycles, simulation and effect lifetimes; require the complete atlas before rendering, and add an updated 8-bit/master/game-size comparison.

- Keep Remastered space artwork visible by replacing duplicate non-colliding map planets on painted skies, fitting screen 26's gas giant between the columns, moving screen 76's ocean world beside the ship, and placing screen 5's comet below the hull. Keep original planets when no replacement background is available, align dust and star masks with each fitted frame, and preserve maps, collisions and foreground structures.

- Add a two-tailed comet on Remastered screen 5, the Horsehead Nebula on screen 6 and a total eclipse on screen 7. Keep the subjects above the dark playfield, preserve the eclipse's circular silhouette during offline packing, and reuse the paused visual clock for subtle live light.

- Redraw all six airborne enemy families, the twin-ring pursuer and hostile missiles from original ZX silhouettes using high-resolution colored Exolon-style artwork. Downsample to one shared enemy atlas, retain source palettes, geometry, sphere phases and foreground masks, and add a complete 8-bit/master/game-size comparison catalog.

- Add an Andromeda galaxy background to Remastered screen 4, with a tilted disk, a restrained warm core and dark dust lanes. Pack the eight saved backgrounds into a compact two-column atlas and retain per-screen caching and optional loading.

- Add a Milky Way background to Remastered screen 3, with a diagonal star band and dark dust lanes, and reduce the screen 2 black hole to roughly two thirds of its previous size while retaining its balanced amber lighting.

- Add a painted black hole to Remastered screen 2, with a dark shadow, a restrained amber accretion disk and subtle live glow. Tune brightness between the initial bright and dark studies, and retain the five stage-opening planets.

- Align the right spacecraft flame to the visible nozzle after original scene masking, leaving the left flame unchanged. Verify attachment against actual hull pixels across every ship placement, display scale and animation phase, rather than the unclipped atlas alone.

- Add five distinct Remastered space backgrounds for stage-opening screens 1, 26, 51, 76 and 101: a crater moon, gas giant, ringed world, ocean planet and twin planets. Combine a compact saved painted atlas with deterministic stars and drifting dust light, retain original scenery and other screens, cache static artwork, and preserve the existing background if the optional atlas is unavailable.

- Redraw block 53 as a shared cyan rectangular frame with continuous top/bottom beams and the original central silver plate. Replace its broken ladder-like procedural rendition, preserve original openings and ownership masks, and pack the sprite into unused fixture-atlas space without changing other sprite pixels.

- Restore red generator spheres in Remastered instead of the textured mode's magenta tint. Verify their hue at both display scales and several animation phases while retaining original foreground layering.

- Wait for the selected Remastered atlas set before showing its first frame, preventing procedural artwork from flashing before textures appear. Retain the current presentation during mode and Split changes, and report loading failures instead of substituting procedural sprites. Require all four atlases and keep an uninitialized Remastered renderer from drawing a fallback.

- Anchor Remastered spacecraft flames to the measured nozzle mouths in the saved ship atlas, with the same placement and scale as the hull. Preserve procedural exhaust anchors and verify both nozzles across all ship screens and animation phases.

- Add an offline ZX/Remastered sprite comparison catalog with 172 object, actor, projectile, fixture and effect samples, four overview sheets, original frame-bank coverage and source/asset hashes. Capture the current runtime artwork without changing gameplay resources.

- Match the original small-sphere layering in Remastered: generated 8×8 spheres remain visible over both columns and horizontal panels, while larger flying enemies keep their foreground masks. Verify the distinction against the ZX renderer with procedural and textured artwork at both display scales.

- Reuse one shared Remastered fixture atlas across all 125 screens for launchers, beacons, hoppers, gun housings, suit chambers, yellow columns and cyan/green crystals. Preserve independent barrel recoil and optional-art fallback.
- Align Remastered artwork to original placement order and stable witnessed bounds, preserve inherited floor pixels under action markers, and constrain scenery/foreground drawing to final source ownership. Keep portal openings clear and their scans animated; archive the source map, individual studies and a per-level composition audit.

## 26.11.2026

- Restore the complete Remastered torso and pelvic armor, attach the hip joints inside the suit, and give the recovery leg a visible knee bend with modest boot clearance. Preserve the slower distance-based cadence and collision floor.

- Restore visible textured turret recoil with a separate moving barrel and fixed housing. Give Remastered fuller, longer visible legs and a planted 32-pixel walking cycle with a slower cadence, while preserving movement speed, collision geometry and the shared VR gait.

- Integrate reference-based Remastered scenery and rigged astronaut textures with cratered planets, metal platforms, crystalline ground, machinery, teleport frames and a neon framed HUD. Load the saved versioned PNG atlases in the background, preserve procedural fallback, animation, original maps and 30 Hz simulation, and verify transparent openings, caching and lifecycle behavior across modern and legacy browsers.

- Enable browser PWA installation with a relative web app manifest, versioned 192×192/512×512 icons and standalone launch at the platform picker; retain online-only loading without a Service Worker.
- Replace the `game` and `graphics` URL parameters with a single `platform` parameter that opens the selected game's title directly. Keep the picker for missing or invalid platforms, preserve level links and guard VR launch with capability checks.

## 24.11.2026

- Update all public game URLs to https://hcodes.github.io/exolon/, including canonical, social, structured-data and crawler metadata and test expectations.
