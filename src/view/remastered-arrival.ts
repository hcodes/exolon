import type { GameState } from '../types/game.ts';
import type { Rectangle } from '../types/graphics.ts';
import { ARRIVAL_DURATION } from '../model/arrival.ts';

const DESCENT_DURATION = 1200;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

/** Small, continuous vertical drift, sharing one phase across arrival and gameplay. */
export function getRemasteredShipHover(visualTimeMs: number, arrivalElapsed: number | null = null) {
    const elapsed =
        arrivalElapsed === null
            ? ARRIVAL_DURATION - DESCENT_DURATION + visualTimeMs
            : Math.max(0, arrivalElapsed - DESCENT_DURATION);
    return 1.5 * (Math.cos((elapsed * Math.PI) / 2000) - 1);
}

/** Deterministic poses on the paused presentation clock, in Canvas pixels. */
export function getRemasteredArrival(state: GameState, ship: Rectangle, elapsed: number | null) {
    if (
        elapsed === null ||
        !Number.isFinite(elapsed) ||
        elapsed >= ARRIVAL_DURATION ||
        state.screenIndex !== 0
    )
        return null;
    const time = Math.max(0, elapsed);
    const descent = clamp(time / DESCENT_DURATION);
    const easing = descent * descent * (3 - 2 * descent);
    const hover = getRemasteredShipHover(0, time);
    const sourceY = ship.y + ship.h + hover;
    const targetY = state.player.y;
    const reveal = clamp((time - 1550) / 900);
    return {
        shipOffsetY: -(ship.y + ship.h + 18) * (1 - easing) + hover,
        x: state.player.x * 2 + 12,
        sourceY,
        endY: sourceY + (targetY - sourceY) * clamp((time - DESCENT_DURATION) / 350) + reveal * 32,
        revealY: reveal > 0 ? targetY + reveal * 32 : 0,
        beamOpacity: time < DESCENT_DURATION ? 0 : 1 - clamp((time - 2450) / 350),
        scanning: reveal > 0 && reveal < 1,
    };
}

export function drawRemasteredArrivalBeam(
    c: CanvasRenderingContext2D,
    arrival: NonNullable<ReturnType<typeof getRemasteredArrival>>,
) {
    if (arrival.beamOpacity <= 0) return;
    const { x, sourceY, endY } = arrival;
    c.save();
    c.globalAlpha *= arrival.beamOpacity;
    c.strokeStyle = '#ffffff';
    c.lineCap = 'round';
    for (const [width, alpha] of [
        [5, 0.08],
        [2.5, 0.22],
        [0.8, 1],
    ]) {
        c.lineWidth = width;
        c.globalAlpha = arrival.beamOpacity * alpha;
        c.beginPath();
        c.moveTo(x, sourceY);
        c.lineTo(x, endY);
        c.stroke();
    }
    if (arrival.scanning) {
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x - 13, endY);
        c.lineTo(x + 13, endY);
        c.stroke();
    }
    c.restore();
}
