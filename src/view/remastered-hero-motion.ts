import type { GameState } from '../types/game.ts';
import type { HeroPose } from '../types/graphics.ts';
import { getHeroPose, interpolateHeroPose } from './hero-motion.ts';

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => {
    const amount = clamp(value);
    return amount * amount * (3 - 2 * amount);
};

function posture(state: GameState): HeroPose['kind'] {
    if (state.death || state.status === 'over') return 'death';
    if (state.player.duck) return 'crouch';
    if (state.player.falling) return 'fall';
    if (state.player.jump >= 0) return 'jump';
    return 'idle';
}

// Simulation-time pose transitions are independent of wall time and draw count.
// The classic/VR skeleton and the model's collision and jump rules stay intact.
export function createRemasteredHeroMotion() {
    let frame:
        | { tick: number; kind: HeroPose['kind']; jump: number; fromPhase: number; phase: number }
        | undefined;
    let transition: { from: HeroPose; tick: number } | undefined;
    let landedAt: number | undefined;

    function sample(fraction: number): HeroPose {
        if (!frame) return getHeroPose('idle', 0, 1, 'remastered');
        const amount = clamp(fraction);
        const tick = frame.tick - 1 + amount;
        const phase = frame.fromPhase + (frame.phase - frame.fromPhase) * amount;
        let pose = getHeroPose(frame.kind, phase, 1, 'remastered');
        if (frame.kind === 'jump') {
            // Post-step jump phases rise through 9, cross the apex, then extend
            // the boots towards the falling pose before the source jump ends.
            pose = interpolateHeroPose(
                pose,
                getHeroPose('fall', phase, 1, 'remastered'),
                smooth((frame.jump - 1 + amount - 8) / 12),
            );
            pose = { ...pose, kind: 'jump' };
        }
        if (landedAt !== undefined && (frame.kind === 'idle' || frame.kind === 'walk')) {
            const recovery = clamp((tick - landedAt) / 4);
            if (recovery < 1)
                pose = interpolateHeroPose(
                    pose,
                    getHeroPose('crouch', phase, 1, 'remastered'),
                    Math.sin(recovery * Math.PI) * 0.32,
                );
            pose = { ...pose, kind: frame.kind };
        }
        return transition
            ? interpolateHeroPose(transition.from, pose, smooth((tick - transition.tick) / 3))
            : pose;
    }

    return {
        observe(state: GameState, phase: number, walking: boolean, continuous: boolean) {
            const kind = posture(state);
            const previous = frame;
            const from = sample(1);
            const grounded = kind === 'idle';
            const nextKind = grounded && walking ? 'walk' : kind;
            const wasAirborne = previous?.kind === 'jump' || previous?.kind === 'fall';
            if (!continuous || !previous || kind === 'death') {
                transition = undefined;
                landedAt = undefined;
            } else {
                const start = state.tick - 1;
                const recovering =
                    (transition && start < transition.tick + 3) ||
                    (landedAt !== undefined && start < landedAt + 4);
                if (
                    kind !== (previous.kind === 'walk' ? 'idle' : previous.kind) ||
                    (recovering && nextKind !== previous.kind)
                )
                    transition = { from, tick: state.tick - 1 };
                if (grounded && wasAirborne) landedAt = state.tick - 1;
                else if (!grounded) landedAt = undefined;
            }
            frame = {
                tick: state.tick,
                kind: nextKind,
                jump: state.player.jump,
                fromPhase: continuous && previous ? previous.phase : phase,
                phase,
            };
        },
        sample,
        reset() {
            frame = undefined;
            transition = undefined;
            landedAt = undefined;
        },
    };
}
