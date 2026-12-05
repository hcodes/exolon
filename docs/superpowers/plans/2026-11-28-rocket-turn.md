# Smooth Rocket Turn Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline.

**Goal:** Smooth the player's Remastered rocket rotation without changing its motion or gameplay.

**Architecture:** Add an opt-in player angle interpolation to the existing logical-tick projectile sampler. Enable it in Remastered sprites, whose sampled pose already drives body, flame and nozzle; keep all other callers unchanged.

**Tech Stack:** TypeScript, Canvas 2D, Node test runner, Playwright. No new dependencies.

**Spec:** ../specs/2026-11-28-rocket-turn-design.md

## Global Constraints

Remastered player rocket only. Preserve source positions, velocities, simulation, collisions, hostile rockets, VR and lifecycle resets. Preserve unrelated working-tree changes. No commit, push or deployment.

## Review Focus

- Left-facing arcs cross ±π through the shortest turn.
- Constant headings and first launches retain their measured direction.
- Paused/death frames do not advance rotation.
- Replacement launches and screen resets cannot inherit old headings.
- Body, flame and nozzle use the same pose at both internal scales.

### Task 1: Smooth and verify player rotation

**Files:** src/view/projectile-motion.ts; src/view/remastered-sprites.ts; tests/unit/projectile.test.ts; tests/browser/rocket-turn.ts; tests/browser/run.ts; CHANGELOG.md.

**Interfaces:** `createProjectileMotion(smoothPlayerRotation = false)` preserves existing defaults and returns the same observe/sample/reset interface. Only `sample(...).grenade.angle` changes when enabled.

- [x] Add monotonic-turn, unchanged-motion and lifecycle unit fixtures for both directions; run the focused tests and confirm the new turn check fails.
- [x] Interpolate the shortest measured angle with smoothstep; opt Remastered sprites in and confirm all projectile tests pass.
- [x] Add a real Canvas/artwork scenario for body/flame attachment, smooth turns, frozen frames and relaunches at scales 2 and 4; wire `--rocket-turn-only` in the existing runner.
- [x] Run npm test, npm run build, three-browser rocket-turn and legacy scenarios sequentially. Inspect a rendered comparison, diff and Git locks; record the completed change in CHANGELOG.

Verification: the new monotonic-turn regression failed before implementation, then all 20 focused projectile/trail tests passed. The Canvas scenario passed 288 frames each in Chromium, Firefox and WebKit, checking both directions/scales, real artwork, attached flame, frozen rendering and fresh launches; its captured comparison was inspected. Read-only review found no runtime defects; a Firefox float32 coordinate tolerance was corrected after measuring a 0.00000198 px deviation. Production builds passed. A full npm test passed formatting, types, ESLint, Stylelint, Knip and 706 of 707 tests; its sole failure was the static-dist build test reading already-prerendered HTML while a separate npm run build was active (confirmed by the process list). Legacy verification subsequently passed in Chromium, Firefox and WebKit. The final npm test attempt passed formatting and types, then stopped on an unrelated no-useless-assignment ESLint error in tests/browser/remastered-muzzle.ts:41, which was added concurrently. No unrelated source changes were altered. No Git locks or diff whitespace errors were found. Physical legacy devices were not tested.
