import type { GameState } from '../types/game.ts';
import type { Departure } from '../types/graphics.ts';
import type { RemasteredArt } from './remastered-art.ts';
import { drawAstronaut } from './astronaut.ts';
import { getHeroPose } from './hero-motion.ts';

// Shared edges partition the complete hit pose into irregular suit fragments.
// Clip the existing artwork so both suits retain their own painted details.
const ROWS = [
    { y: -19, edges: [-10, -2, 5, 16] },
    { y: -7, edges: [-10, -1, 4, 16] },
    { y: 1, edges: [-10, -3, 3, 16] },
    { y: 8, edges: [-10, -1, 4, 16] },
    { y: 18, edges: [-10, -2, 2, 16] },
];
const POSE = getHeroPose('death', 0, 1, 'remastered');

/** Presentation only; the original death countdown still owns life loss/respawn. */
export function createRemasteredHeroDeath() {
    let origin: Departure | undefined;
    return {
        observe(state: GameState) {
            if (!state.death) origin = undefined;
            else if (!origin)
                origin = {
                    x: state.player.x * 2 + 12,
                    y: state.player.y + 16,
                    direction: state.player.direction,
                    armored: Boolean(state.exoskeleton),
                };
        },
        draw(c: CanvasRenderingContext2D, state: GameState, fraction: number, art?: RemasteredArt) {
            // Countdown age also handles selecting Remastered halfway through death.
            const age = 46 - state.death + fraction;
            if (!origin || !state.death || age < 0 || age >= 32) return;
            const seconds = age / 30;
            c.save();
            c.translate(origin.x, origin.y);
            c.scale(origin.direction < 0 ? -1 : 1, 1);
            c.globalAlpha *= Math.min(1, (32 - age) / 16);
            for (let row = 0; row < ROWS.length - 1; row++) {
                const top = ROWS[row],
                    bottom = ROWS[row + 1];
                for (let col = 0; col < 3; col++) {
                    const x =
                        (top.edges[col] +
                            top.edges[col + 1] +
                            bottom.edges[col] +
                            bottom.edges[col + 1]) /
                        4;
                    const y = (top.y + bottom.y) / 2;
                    const index = row * 3 + col;
                    const vx = x * 2.7 + (col - 1) * 7;
                    const vy = -48 + row * 7 - (index % 3) * 4;
                    const spin = (index % 2 ? 1 : -1) * (2.2 + (index % 3) * 0.8);
                    c.save();
                    c.translate(x + vx * seconds, y + vy * seconds + 95 * seconds * seconds);
                    c.rotate(spin * seconds);
                    c.translate(-x, -y);
                    c.beginPath();
                    c.moveTo(top.edges[col], top.y);
                    c.lineTo(top.edges[col + 1], top.y);
                    c.lineTo(bottom.edges[col + 1], bottom.y);
                    c.lineTo(bottom.edges[col], bottom.y);
                    c.closePath();
                    c.clip();
                    drawAstronaut(c, POSE, { armored: origin.armored, death: true, art });
                    c.restore();
                }
            }
            c.restore();
        },
        reset() {
            origin = undefined;
        },
    };
}
