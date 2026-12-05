# SCORE Solar Flight Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Replace the Remastered SCORE looping decorative planets with the approved solar flight and stationary Earth finale.
**Architecture:** A focused Canvas module computes deterministic flight poses and paints recognizable solar bodies. The existing renderer owns a score-entry clock and the scene draws the flight behind its score card.
**Tech Stack:** Existing TypeScript and Canvas 2D; no dependencies.
**Spec:** `docs/superpowers/specs/2026-11-29-score-flight-design.md`

## Global Constraints

- Native scene stays 256×192; Earth diameter 248px, final top y=96.
- Earth arrives from 24–30 seconds and holds without looping.
- Preserve Safari 9.3.5, reduced motion, unrelated changes and all other platforms.
- Do not commit, push or deploy.

## Review Focus

- Reentry after a long title must start at the Sun.
- Frozen and invalid clocks must be deterministic.
- Reduced motion must show a stationary final Earth.
- Leaving for gameplay/reset must discard the score clock.
- Score rows must remain above the new background.

### Task 1: Flight rendering and lifecycle

**Files:** Create `src/view/remastered-score-flight.ts` and `tests/unit/remastered-score-flight.test.ts`; modify `src/view/remastered-renderer.ts`, `src/view/remastered-scene.ts`, `tests/browser/remastered-title.ts`, `CHANGELOG.md`.
**Interfaces:** `getScoreFlightBodies(time: number): ScoreFlightBody[]` provides visible body names and circle positions. `drawRemasteredScoreFlight(context: CanvasRenderingContext2D, time: number): void` paints them. Renderer passes elapsed score time using the existing menu scene time parameter.

- [x] Write unit checks for the ordered nine bodies, upward travel, Earth-only finale at 30 seconds and later, frozen/invalid times.
- [x] Run the focused unit test; expect failure because the flight module does not exist.
- [x] Implement deterministic poses, recognizable Canvas surfaces and renderer entry/reset clock; replace old score lane checks with flight and reentry checks while retaining title assertions.
- [x] Run focused unit tests and `--remastered-title-only` in Chromium, Firefox and WebKit. Check both scales, rendered Earth, frozen/reduced motion, backward clocks, entry/reset/gameplay and retained score text.
- [x] Update the changelog; run `npm test` (715/715), `npm run build`, `--scores-only` (blocked by existing test clicking Canvas under an open settings panel), and `--legacy-only` (all three engines). Inspect changes and Git locks.

## Execution notes

Work in the provided checkout: existing uncommitted Remastered work is required by this feature and must remain intact. The user's approval authorizes implementation; no additional workflow approval or commits are needed.

## Artwork refinement requested during implementation

- [x] Generate and inspect a transparent nine-body solar atlas; archive source and exact prompt.
- [x] Load the saved atlas optionally with versioned URLs after required sprites; cover missing/malformed/late solar artwork and correct cell drawing.
- [x] Paint the atlas behind scores, with measured body centers/radii preserving the approved flight geometry.
- [x] Verify the detailed rendered Earth and Sun at both scales and inspect a nine-stage contact sheet.

## Verification and review record

- Flight unit checks first failed on the absent module and then passed. Solar-loader checks first failed on the absent request and then passed.
- Review caught an invalid initial SCORE timestamp poisoning subsequent frames; the new browser regression failed before the finite-timestamp guard and passed afterward in all three engines.
- Independent code review found no further issues in flight or optional solar artwork integration.
- The nine-stage screenshot was inspected: detailed Sun and planet surfaces render behind sharp score text, and Earth fills the lower half.
- `--remastered-title-only` passes in Chromium, Firefox and WebKit at both scales, with repeated entry, reset, backward/invalid timestamps and reduced motion. `--legacy-only` also passes in all three engines.
- No commits, branch changes, pushes or deployment. Existing uncommitted work stays intact.
- `--remastered-space-only` passes in all three engines, including launch with the new solar atlas request held while required sprites are ready.
