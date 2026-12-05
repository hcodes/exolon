# Armored hero clarity

Update the existing Exolon Remastered exoskeleton presentation: visibly saturated green/gold armor over the whole astronaut and an over/under weapon with two clearly separated horizontal barrels. Preserve the normal white/red astronaut, native double-shot spacing, source model and animation rig. This directly implements the user's requested distinction between the two existing states.

Keep shared bitmap rendering and the same hero URL. Extend the saved hero atlas to 1536×2048 with dedicated armored limb and hit-pose crops; replace only the existing armored upper-body crop. Preserve the other original pixels and their independent references. Generate five transparent masters with built-in ImageGen, then pack offline. A separate required atlas or a procedural second gun would duplicate loading or artwork and is unnecessary.

- [ ] Generate and inspect the armored upper body, hit upper body, thigh, shin and boot.
- [ ] Add the variant crops to the existing rig, align both muzzle lines and reflect dual firing in saved muzzle effects.
- [ ] Update the hero dimension validation and typed fixtures; retain complete-set startup behavior.
- [ ] Add failing visual regressions for suit contrast, two separate barrels, both firing directions and double muzzle effects.
- [ ] Archive prompts, prior bytes, packing metadata and an actual runtime comparison.
- [ ] Run full tests, production build, relevant Chromium/Firefox/WebKit and legacy checks.

Root owns generation, packing and renderer integration. The test worker owns new visual regressions. The loader worker owns dimension validation and existing loader fixtures. Everyone preserves unrelated concurrent workspace changes. No new dependencies, commits or deployment.
