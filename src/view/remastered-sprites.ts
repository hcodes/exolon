import type { MotionSnapshot, HeroFrame } from '../types/graphics.ts';
import type { Bullet, GameState, GameEvent, FlyingEnemy, ScreenObject } from '../types/game.ts';
import type {
    CanvasPaint,
    VectorPath,
    Palette,
    Point,
    Graphics,
    SpriteEffect,
    SpriteDebris,
    Departure,
} from '../types/graphics.ts';
// Presentation only. Source positions, collision boxes, artwork and randomness
// remain owned by the original model and Retro renderer.
import { drawAstronaut } from './astronaut.ts';
import { getHeroPose, getJetpackThrust, REMASTERED_STRIDE } from './hero-motion.ts';
import { createRemasteredHeroMotion } from './remastered-hero-motion.ts';
import { createRemasteredHeroDeath } from './remastered-hero-death.ts';
import { createProjectileMotion } from './projectile-motion.ts';
import { createRocketTrail, rocketGeometry, rocketNozzle } from './rocket-trail.ts';
import { createTeleportMotion } from './teleport-motion.ts';
import { spectrumPalette } from './palette.ts';
import type { RemasteredArt } from './remastered-art.ts';
import { getRemasteredMuzzle } from './remastered-art.ts';

type HeroBarrel = 'normal' | 'upper' | 'lower';
type RemasteredEffect = SpriteEffect & { barrel?: HeroBarrel };
interface BulletFrame {
    source: Bullet;
    from: Point;
    to: Point;
    barrel?: HeroBarrel;
}

const TAU = Math.PI * 2;
const clamp = (value: number) => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
const mix = (a: number, b: number, amount: number) => a + (b - a) * amount;
const noise = (seed: number) => {
    let value = Math.imul(seed ^ (seed >>> 16), 0x21f0aaad);
    value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
    return ((value ^ (value >>> 15)) >>> 0) / 4294967296;
};

function ellipse(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    rx: number,
    ry: number,
    color: CanvasPaint,
    rotation = 0,
) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, rotation, 0, TAU);
    c.fillStyle = color;
    c.fill();
}

function line(c: CanvasRenderingContext2D, points: VectorPath, color: CanvasPaint, width = 0.45) {
    c.beginPath();
    points.forEach(([x, y], index) => (index ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
}

function polygon(
    c: CanvasRenderingContext2D,
    points: VectorPath,
    color: CanvasPaint,
    stroke: string | null = '#172b3a',
) {
    c.beginPath();
    points.forEach(([x, y], index) => (index ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fillStyle = color;
    c.fill();
    if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = 0.45;
        c.stroke();
    }
}

function metal(c: CanvasRenderingContext2D, palette: Palette, top = -7, bottom = 7) {
    const fill = c.createLinearGradient(-4, top, 4, bottom);
    fill.addColorStop(0, palette.highlight);
    fill.addColorStop(0.3, palette.light);
    fill.addColorStop(0.6, palette.base);
    fill.addColorStop(1, palette.shade);
    return fill;
}

function glow(c: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
    const fill = c.createRadialGradient(x, y, 0, x, y, radius);
    fill.addColorStop(0, color);
    fill.addColorStop(1, '#00000000');
    ellipse(c, x, y, radius, radius, fill);
}

function flyingEnemy(
    c: CanvasRenderingContext2D,
    enemy: FlyingEnemy,
    fraction: number,
    time: number,
    art?: RemasteredArt,
) {
    art?.drawFlyingEnemy(c, enemy.sprite, enemy.color ?? 69, enemy.phase ?? 0, fraction, time);
}

function pursuerFlame(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    time: number,
    art: RemasteredArt,
) {
    // The pursuer moves left; hot gas and embers stream out to the right.
    // Separate frequencies make the painted folds stretch, bend and flare
    // independently instead of moving one frozen explosion along the path.
    for (let tongue = 0; tongue < 3; tongue++) {
        const phase = time * 0.032 + tongue * 2.3;
        const pulse = Math.sin(phase) * 0.6 + Math.sin(phase * 1.73) * 0.4;
        const width = 5 + pulse * 1.3;
        c.save();
        c.translate(x + 5, y + (tongue - 1) * 1.8);
        c.rotate(-Math.PI / 2 + Math.sin(phase * 0.83) * 0.16);
        c.transform(1, 0, Math.sin(phase * 1.37) * 0.14, 1, 0, 0);
        c.globalAlpha *= tongue === 1 ? 0.95 : 0.65;
        art.drawOperation(c, 'exhaust', {
            x: -width / 2,
            y: -1,
            w: width,
            h: 21 + pulse * 5 + (tongue === 1 ? 4 : 0),
        });
        c.restore();
    }
    for (let spark = 0; spark < 5; spark++) {
        const progress = (((time * 0.0027 + spark * 0.217) % 1) + 1) % 1;
        const bend = Math.sin(time * 0.019 + spark * 2.1);
        c.save();
        c.globalAlpha *= Math.sin(progress * Math.PI);
        art.drawOperation(c, 'impact', {
            x: x + 9 + progress * 28,
            y: y + (spark - 2) * progress * 1.7 + bend * progress * 2,
            w: 2.5 - progress,
            h: 1.8 - progress,
        });
        c.restore();
    }
}

function rocket(
    c: CanvasRenderingContext2D,
    pose: Point & { angle: number },
    time: number,
    homing = false,
    player = false,
    art?: RemasteredArt,
) {
    c.save();
    const { offset, length } = rocketGeometry(homing);
    c.translate(pose.x + offset, pose.y + offset);
    c.rotate(pose.angle || 0);
    if (art) {
        const flame = 3.3 + Math.sin(time * 0.045) * 0.6;
        c.save();
        c.translate(-length, 0);
        // The shared exhaust points down; the rocket nozzle points backwards.
        c.rotate(Math.PI / 2);
        art.drawOperation(c, 'exhaust', { x: -1.5, y: 0, w: 3, h: flame });
        c.restore();
        if (player) art.drawOperation(c, 'playerRocket', { x: -4, y: -4, w: 8, h: 8 });
        else {
            const opened = homing ? clamp((140 - pose.x) / 8) : 0;
            art.drawEnemyRocket(c, homing, opened);
        }
        c.restore();
        return;
    }
    glow(c, -length, 0, 4, '#ff93365c');
    const flame = 3.3 + Math.sin(time * 0.045) * 0.6;
    polygon(
        c,
        [
            [-length + 1, -1],
            [-length - flame, 0],
            [-length + 1, 1],
        ],
        '#ffb84f',
        null,
    );
    polygon(
        c,
        [
            [-length + 0.5, -0.5],
            [-length - flame * 0.7, 0],
            [-length + 0.5, 0.5],
        ],
        '#fff3b5',
        null,
    );
    const palette = spectrumPalette(player || homing ? 71 : 70);
    if (homing) {
        // Original frames10/11 switch at model x<70. Open over the next
        // eight display pixels, using the interpolated position for continuity.
        const opened = clamp((140 - pose.x) / 8),
            span = 3 + 4.2 * opened;
        for (const side of [-1, 1]) {
            polygon(
                c,
                [
                    [-6.8, side * 1.4],
                    [-6.8, side * span],
                    [-5.1, side * span],
                    [-2.9, side * 3],
                    [-3.3, side * 1.4],
                ],
                metal(c, palette, -span, span),
            );
            line(
                c,
                [
                    [-6.2, side * (span - 0.4)],
                    [-5.4, side * (span - 0.4)],
                    [-3.6, side * 2.6],
                ],
                palette.highlight,
                0.35,
            );
            ellipse(c, -5.8, side * 1.65, 0.45, 0.45, palette.deep);
        }
    }
    polygon(
        c,
        [
            [length, 0],
            [length - 2.3, -1.6],
            [-length + 1, -1.5],
            [-length, -3],
            [-length + 2, 0],
            [-length, 3],
            [-length + 1, 1.5],
            [length - 2.3, 1.6],
        ],
        metal(c, palette, -2, 2),
    );
    line(
        c,
        [
            [-length + 2, -0.8],
            [length - 2.8, -0.8],
        ],
        palette.highlight,
        0.4,
    );
    if (homing) {
        ellipse(c, 2, -0.3, 1.1, 1.1, '#f9567c');
        line(
            c,
            [
                [-3, -1.6],
                [-3, 1.6],
            ],
            palette.deep,
        );
    }
    c.restore();
}

function sphere(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    time: number,
    killer = false,
    reference = false,
    art?: RemasteredArt,
) {
    if (art && !killer) {
        art.drawOperation(c, 'sphere', { x: x - 4, y: y - 4, w: 8, h: 8 });
        return;
    }
    c.save();
    c.translate(x, y);
    const radius = killer ? 7 : 3.7;
    // The original generator's 8x8 projectiles always use bright red (0x42).
    const palette = spectrumPalette(killer ? (reference ? 71 : 67) : 66);
    glow(c, 0, 0, radius * 1.7, killer ? '#fa5ce53a' : '#ff67773d');
    const fill = c.createRadialGradient(-radius * 0.35, -radius * 0.4, 0.2, 0, 0, radius);
    fill.addColorStop(0, palette.highlight);
    fill.addColorStop(0.4, palette.base);
    fill.addColorStop(1, palette.deep);
    ellipse(c, 0, 0, radius, radius, fill);
    c.save();
    c.rotate(time * 0.003);
    c.beginPath();
    c.ellipse(0, 0, radius * 0.5, radius, -0.45, 0, TAU);
    c.strokeStyle = palette.light;
    c.lineWidth = 0.5;
    c.stroke();
    if (killer) {
        for (let index = 0; index < 6; index++) {
            c.rotate(TAU / 6);
            polygon(
                c,
                [
                    [radius - 1, -1],
                    [radius + 1, 0],
                    [radius - 1, 1],
                ],
                palette.light,
            );
        }
    }
    c.restore();
    ellipse(c, -radius * 0.3, -radius * 0.4, radius * 0.2, radius * 0.13, '#fff9ed');
    c.restore();
}

function mineFire(
    c: CanvasRenderingContext2D,
    mine: ScreenObject,
    time: number,
    art?: RemasteredArt,
) {
    if (art) {
        c.save();
        c.globalAlpha *= 0.88 + Math.sin(time * 0.018 + mine.id * 1.7) * 0.12;
        art.drawOperation(c, 'mineFire', { x: mine.x * 8, y: mine.y * 8, w: 16, h: 8 });
        c.restore();
        return;
    }
    const phase = time * 0.018 + mine.id * 1.7;
    const height = 6.5 + Math.sin(phase) * 0.6 + Math.sin(phase * 1.83) * 0.3,
        sway = Math.sin(phase * 0.9) * 0.5;
    c.save();
    c.translate(mine.x * 8 + 8, mine.y * 8 - 4.6);
    glow(c, 0, -height * 0.4, 3.6, '#ffbc493d');
    const fire = c.createLinearGradient(0, 0, 0, -height);
    fire.addColorStop(0, '#fffbe5');
    fire.addColorStop(0.18, '#fff18e');
    fire.addColorStop(0.48, '#ffc64c');
    fire.addColorStop(0.75, '#ff7a27');
    fire.addColorStop(1, '#ef382600');
    c.beginPath();
    c.moveTo(-1.7, 0);
    c.bezierCurveTo(-2.6, -height * 0.3, sway - 1, -height * 0.62, sway, -height);
    c.bezierCurveTo(sway + 0.4, -height * 0.65, 2.5, -height * 0.28, 1.7, 0);
    c.closePath();
    c.fillStyle = fire;
    c.fill();
    const core = c.createLinearGradient(0, 0, 0, -height * 0.7);
    core.addColorStop(0, '#fffef2');
    core.addColorStop(0.4, '#fffbd0');
    core.addColorStop(1, '#ffe38100');
    c.beginPath();
    c.moveTo(-0.7, 0);
    c.quadraticCurveTo(-0.9, -height * 0.3, sway * 0.4, -height * 0.7);
    c.quadraticCurveTo(1, -height * 0.25, 0.7, 0);
    c.closePath();
    c.fillStyle = core;
    c.fill();
    c.restore();
}

export function createRemasteredSprites(graphics: Graphics) {
    const heroMotion = createRemasteredHeroMotion();
    const heroDeath = createRemasteredHeroDeath();
    const projectiles = createProjectileMotion(true);
    const trails = createRocketTrail();
    const teleport = createTeleportMotion();
    let snapshot: MotionSnapshot | undefined, hero: HeroFrame | undefined;
    let phase = 0;
    let effects: RemasteredEffect[] = [],
        debris: SpriteDebris[] = [];
    let pursuerFire: (Point & { tick: number })[] = [];
    let bulletFrames: BulletFrame[] = [];
    let consumed = new WeakSet();

    function reset() {
        snapshot = hero = undefined;
        phase = 0;
        effects = [];
        debris = [];
        pursuerFire = [];
        bulletFrames = [];
        consumed = new WeakSet();
        projectiles.reset();
        trails.reset();
        teleport.reset();
        heroMotion.reset();
        heroDeath.reset();
    }

    function muzzlePosition(
        frame: HeroFrame,
        barrel: HeroBarrel,
        amount: number,
        direction: number,
    ): Point {
        const tip = getRemasteredMuzzle(
            heroMotion.sample(amount),
            barrel !== 'normal',
            barrel === 'lower',
        );
        return {
            x: mix(frame.fromX, frame.x, amount) + 12 + direction * tip.x,
            y: mix(frame.fromY, frame.y, amount) + 16 + tip.y,
        };
    }

    function observeBullets(state: GameState, events: GameEvent[], changed: boolean) {
        if (!hero) return;
        const frame = hero;
        const shot = consumed.has(events)
            ? undefined
            : events.find((event) => event.type === 'shot');
        if (!changed && !shot) return;
        const previous = bulletFrames.slice();
        bulletFrames = state.bullets.map((source) => {
            const index = previous.findIndex(
                (item) =>
                    item.source.dx === source.dx &&
                    item.source.y === source.y &&
                    item.source.x + (changed ? source.dx * 5 : 0) === source.x,
            );
            const old = index < 0 ? undefined : previous.splice(index, 1)[0];
            if (old)
                return changed
                    ? {
                          source: { ...source },
                          from: old.to,
                          to: { x: old.to.x + source.dx * 10, y: old.to.y },
                      }
                    : old;
            const root = { x: source.x * 2 + (source.dx < 0 ? 8 : 0), y: source.y + 0.5 };
            // The model executes five 2px bullet substeps in the firing tick.
            // Only identified fresh rounds get a painted-barrel launch segment.
            if (
                shot &&
                root.x === shot.x + source.dx * 22 &&
                (source.y === shot.y || (state.exoskeleton && source.y === shot.y + 6))
            ) {
                const barrel = state.exoskeleton
                    ? source.y === shot.y
                        ? 'upper'
                        : 'lower'
                    : 'normal';
                const tip = muzzlePosition(frame, barrel, 1, source.dx);
                return {
                    source: { ...source },
                    barrel,
                    from: muzzlePosition(frame, barrel, 0, source.dx),
                    to: { x: tip.x + source.dx * 10, y: tip.y },
                };
            }
            return { source: { ...source }, from: root, to: root };
        });
    }

    function observe(state: GameState, events: GameEvent[] = []) {
        if (!state?.player) return;
        if (
            snapshot &&
            snapshot.tick === state.tick &&
            snapshot.screen === state.screenIndex &&
            consumed.has(events)
        )
            return;
        const changed =
            !snapshot || state.tick !== snapshot.tick || state.screenIndex !== snapshot.screen;
        if (snapshot && state.tick !== snapshot.tick && state.tick !== snapshot.tick + 1)
            bulletFrames = [];
        const discontinuity =
            !snapshot ||
            state.tick < snapshot.tick ||
            state.screenIndex !== snapshot.screen ||
            events.some((event) => ['respawn', 'screen', 'stage'].includes(event.type));
        if (discontinuity) {
            effects = [];
            debris = [];
            pursuerFire = [];
            bulletFrames = [];
            phase = 0;
            hero = undefined;
            consumed = new WeakSet();
            projectiles.reset();
            trails.reset();
            teleport.reset();
            heroMotion.reset();
            heroDeath.reset();
        }
        if (changed) {
            const p = state.player;
            const continuous =
                snapshot &&
                !discontinuity &&
                state.tick === snapshot.tick + 1 &&
                Math.abs(p.x * 2 - snapshot.x) <= 8 &&
                Math.abs(p.y - snapshot.y) <= 12;
            const distance = continuous ? Math.abs(p.x * 2 - snapshot!.x) : 0;
            const walking = !state.death && !p.duck && !p.falling && p.jump < 0 && distance > 0;
            const previousPhase = phase;
            if (walking) phase += distance / REMASTERED_STRIDE;
            heroMotion.observe(state, phase, walking, Boolean(continuous));
            hero = {
                x: p.x * 2,
                y: p.y,
                fromX: continuous ? snapshot!.x : p.x * 2,
                fromY: continuous ? snapshot!.y : p.y,
                fromPhase: previousPhase,
                phase,
                walking,
            };
            snapshot = { tick: state.tick, screen: state.screenIndex, x: p.x * 2, y: p.y };
            effects = effects.filter((effect) => state.tick - effect.tick < effect.life);
            debris = debris.filter((piece) => state.tick - piece.tick < 34);
            // Keep the original emitter's positions and ten-tick lifetime.
            pursuerFire = pursuerFire.filter((fire) => state.tick - fire.tick < 10);
            if (state.killer)
                pursuerFire.push({
                    x: state.killer.x * 2 + 8,
                    y: state.killer.y + 8,
                    tick: state.tick,
                });
        }
        observeBullets(state, events, changed);
        heroDeath.observe(state);
        projectiles.observe(state, events);
        const poses = projectiles.sample(state, 1);
        // The original boost particles are emitted only while phase >= 19.
        const exhaust =
            state.grenade && state.grenade.phase >= 19 && poses.grenade
                ? [
                      {
                          id: `player:${state.grenade.projectileId ?? 0}`,
                          ...rocketNozzle(poses.grenade),
                      },
                  ]
                : [];
        trails.observe(state.tick, state.screenIndex, exhaust);
        teleport.observe(state, events);
        if (consumed.has(events)) return;
        consumed.add(events);
        for (const event of events) {
            if (!Number.isFinite(event.x) || !Number.isFinite(event.y)) continue;
            const seed = (state.tick * 127 + event.x * 31 + event.y) | 0;
            if (
                [
                    'explosion',
                    'enemy-destroyed',
                    'death',
                    'hit',
                    'shot',
                    'turret',
                    'teleport',
                    'teleport-arrive',
                    'suit',
                    'refill',
                    'bonus',
                ].includes(event.type)
            ) {
                const effect: RemasteredEffect = {
                    type: event.type,
                    barrel:
                        event.type === 'shot'
                            ? state.exoskeleton
                                ? 'upper'
                                : 'normal'
                            : undefined,
                    direction: event.type === 'turret' ? -1 : state.player.direction,
                    x: event.x,
                    y: event.y,
                    tick: state.tick,
                    seed,
                    life: event.type.startsWith('teleport')
                        ? 20
                        : ['shot', 'turret'].includes(event.type)
                          ? 3
                          : 14,
                };
                effects.push(effect);
                // Capture both barrels at emission, independent of later suit changes.
                if (event.type === 'shot' && state.exoskeleton)
                    effects.push({ ...effect, barrel: 'lower', y: effect.y + 6, seed: seed + 1 });
            }
            if (event.type !== 'object-destroyed') continue;
            effects.push({
                type: 'explosion',
                x: event.x,
                y: event.y,
                tick: state.tick,
                seed,
                life: 17,
            });
            for (const [index, tile] of (state.screen?.tiles || []).entries()) {
                if (!tile || tile.instance !== event.instance || index >= 704 || tile.ink === false)
                    continue;
                const bitmap = graphics?.shapes?.[tile.shape!];
                for (let half = 0; half < 2; half++) {
                    const salt = seed + index * 7 + half;
                    const x = (index % 32) * 8 + half * 4,
                        y = (index >> 5) * 8;
                    debris.push({
                        x,
                        y,
                        color: tile.color ?? 71,
                        bitmap,
                        half,
                        tick: state.tick,
                        vx: (x - event.x) * 1.2 + (noise(salt) - 0.5) * 45,
                        vy: -23 - noise(salt + 1) * 40,
                        spin: (noise(salt + 2) - 0.5) * 9,
                    });
                }
            }
        }
        effects = effects.slice(-90);
        debris = debris.slice(-100);
    }

    function drawHero(
        c: CanvasRenderingContext2D,
        state: GameState,
        time: number,
        amount: number,
        opacity = 1,
        departure: Departure | null = null,
        art?: RemasteredArt,
    ) {
        if (!state.player || !hero || opacity <= 0) return;
        if (!departure && (state.death || state.status === 'over')) {
            heroDeath.draw(c, state, amount, art);
            return;
        }
        const p = state.player;
        if (!departure && state.invulnerable && state.tick & 2) return;
        const pose = departure
            ? getHeroPose('idle', 0, 1, 'remastered')
            : heroMotion.sample(amount);
        c.save();
        c.globalAlpha *= opacity;
        const x = departure ? departure.x : mix(hero.fromX, hero.x, amount);
        const y = departure ? departure.y : mix(hero.fromY, hero.y, amount);
        c.translate(x + 12, y + 16);
        c.scale((departure?.direction ?? p.direction ?? 1) < 0 ? -1 : 1, 1);
        drawAstronaut(c, pose, {
            armored: departure?.armored ?? Boolean(state.exoskeleton),
            death: !departure && Boolean(state.death),
            thrust: departure ? 0 : getJetpackThrust(state, amount),
            timeMs: time,
            art,
        });
        c.restore();
    }

    function drawEffects(
        c: CanvasRenderingContext2D,
        state: GameState,
        amount: number,
        art?: RemasteredArt,
    ) {
        const tick = state.tick + amount;
        for (const stored of effects) {
            let effect = stored;
            let lean = 0;
            if (art && stored.barrel && hero) {
                const pose = heroMotion.sample(amount);
                // Follow the same interpolated position and torso pose as the gun.
                // Suit and facing belong to the emission, even after a turn.
                effect = {
                    ...stored,
                    ...muzzlePosition(hero, stored.barrel, amount, stored.direction ?? 1),
                };
                lean = pose.body.lean;
            }
            const age = tick - effect.tick;
            if (age < 0 || age >= effect.life) continue;
            const fade = 1 - age / effect.life;
            c.save();
            c.globalAlpha *= fade;
            const teleporting = effect.type.startsWith('teleport');
            const muzzle = effect.type === 'shot' || effect.type === 'turret';
            const supply = ['suit', 'refill', 'bonus'].includes(effect.type);
            const small = effect.type === 'hit' || muzzle;
            const color = teleporting || supply ? '#8affed' : '#ffd386';
            if (art) {
                if (teleporting || supply) {
                    art.drawOperation(c, teleporting ? 'teleport' : 'pickup', {
                        x: effect.x - 10,
                        y: effect.y - 12 - age * 0.5,
                        w: 20,
                        h: 32,
                    });
                    for (let index = 0; index < 13; index++) {
                        const x = effect.x + (noise(effect.seed + index) - 0.5) * 16;
                        const y = effect.y - 12 + noise(effect.seed + index + 31) * 32 - age * 0.5;
                        art.drawOperation(c, 'impact', {
                            x: x - 1,
                            y,
                            w: 2,
                            h: 2 + fade * 3,
                        });
                    }
                } else {
                    const radius = (small ? 4 : 9) + age * 0.4;
                    const sprite = muzzle
                        ? 'muzzle'
                        : effect.type === 'hit'
                          ? 'impact'
                          : age < 3
                            ? 'blastIgnite'
                            : age < 7
                              ? 'blastBloom'
                              : 'blastRing';
                    if (muzzle) {
                        const direction = (effect.direction ?? 1) < 0 ? -1 : 1;
                        c.save();
                        c.translate(effect.x, effect.y);
                        c.scale(direction, 1);
                        c.rotate(lean);
                        art.drawOperation(c, 'muzzle', { x: 0, y: -4, w: 12, h: 8 });
                        c.restore();
                    } else
                        art.drawOperation(c, sprite, {
                            x: effect.x - radius,
                            y: effect.y - radius,
                            w: radius * 2,
                            h: radius * 2,
                        });
                    for (let index = 0; index < (small ? 5 : 11); index++) {
                        const angle = noise(effect.seed + index * 3) * TAU;
                        const distance = age * (0.65 + noise(effect.seed + index * 3 + 1) * 0.8);
                        const x = effect.x + Math.cos(angle) * distance;
                        const y = effect.y + Math.sin(angle) * distance + age * age * 0.025;
                        c.save();
                        c.translate(x, y);
                        c.rotate(angle);
                        art.drawOperation(c, 'impact', {
                            x: 0,
                            y: -(0.5 + fade * 0.5) / 2,
                            w: 1 + fade * 2,
                            h: 0.5 + fade * 0.5,
                        });
                        c.restore();
                    }
                }
                c.restore();
                continue;
            }
            glow(c, effect.x, effect.y, (small ? 4 : 9) + age * 0.4, `${color}70`);
            if (teleporting || supply) {
                for (let index = 0; index < 13; index++) {
                    const x = effect.x + (noise(effect.seed + index) - 0.5) * 16;
                    const y = effect.y - 12 + noise(effect.seed + index + 31) * 32 - age * 0.5;
                    line(
                        c,
                        [
                            [x, y],
                            [x, y + 2 + fade * 3],
                        ],
                        color,
                        0.5,
                    );
                }
            } else {
                for (let index = 0; index < (small ? 5 : 11); index++) {
                    const angle = noise(effect.seed + index * 3) * TAU;
                    const radius = age * (0.65 + noise(effect.seed + index * 3 + 1) * 0.8);
                    const x = effect.x + Math.cos(angle) * radius;
                    const y = effect.y + Math.sin(angle) * radius + age * age * 0.025;
                    line(
                        c,
                        [
                            [x, y],
                            [
                                x + Math.cos(angle) * (1 + fade * 2),
                                y + Math.sin(angle) * (1 + fade * 2),
                            ],
                        ],
                        index & 1 ? color : '#ff8759',
                        0.5 + fade * 0.5,
                    );
                }
                if (age < 4)
                    ellipse(
                        c,
                        effect.x,
                        effect.y,
                        (small ? 1.5 : 4) * (1 - age / 4),
                        (small ? 1 : 3) * (1 - age / 4),
                        '#fff5d3',
                    );
            }
            c.restore();
        }
        for (const piece of debris) {
            const age = tick - piece.tick;
            if (age < 0 || age >= 34) continue;
            const seconds = age / 30;
            c.save();
            c.globalAlpha *= clamp((34 - age) / 10);
            c.translate(
                piece.x + 2 + piece.vx * seconds,
                piece.y + 4 + piece.vy * seconds + 90 * seconds * seconds,
            );
            c.rotate(piece.spin * seconds);
            if (art) {
                if (piece.bitmap) {
                    c.beginPath();
                    for (let row = 0; row < 8; row++)
                        for (let col = 0; col < 4; col++)
                            if (piece.bitmap[row] & (128 >> (col + piece.half * 4)))
                                c.rect(col - 2, row - 4, 1, 1);
                    c.clip();
                }
                art.drawOperation(c, 'shard', { x: -2, y: -4, w: 4, h: 8 }, piece.color);
                c.restore();
                continue;
            }
            const palette = spectrumPalette(piece.color);
            // Keep each recovered half-cell silhouette as shaded falling metal.
            c.fillStyle = metal(c, palette, -4, 4);
            if (piece.bitmap) {
                for (let row = 0; row < 8; row++)
                    for (let col = 0; col < 4; col++) {
                        if (piece.bitmap[row] & (128 >> (col + piece.half * 4)))
                            c.fillRect(col - 2, row - 4, 1, 1);
                    }
            } else c.fillRect(-2, -3, 4, 6);
            c.restore();
        }
    }

    return {
        observe,
        draw(
            c: CanvasRenderingContext2D,
            state: GameState,
            visualTimeMs = 0,
            fraction = 0,
            art?: RemasteredArt,
            heroRevealY?: number,
        ) {
            if (!state?.player) return;
            if (!snapshot || snapshot.tick !== state.tick || snapshot.screen !== state.screenIndex)
                observe(state);
            const amount = clamp(fraction);
            const time = Number.isFinite(visualTimeMs) ? visualTimeMs : 0;
            c.save();
            c.beginPath();
            c.rect(0, 0, 256, 176);
            c.clip();
            c.lineCap = 'round';
            c.lineJoin = 'round';
            if (art)
                for (const fire of pursuerFire) {
                    const age = state.tick - fire.tick + amount;
                    if (age < 0 || age >= 10) continue;
                    const phase = time * 0.037 + fire.tick * 1.9;
                    const width = (5 + Math.sin(phase) * 1.2) * (1 - age / 12);
                    c.save();
                    c.translate(fire.x + age * 0.3, fire.y + Math.sin(phase * 0.7) * age * 0.18);
                    c.rotate(-Math.PI / 2 + Math.sin(phase) * 0.3);
                    c.globalAlpha *= (1 - age / 10) * 0.8;
                    art.drawOperation(c, 'exhaust', {
                        x: -width / 2,
                        y: 0,
                        w: width,
                        h: 7 + Math.sin(phase * 1.3) * 2,
                    });
                    c.restore();
                }
            if (art && state.killer)
                pursuerFlame(c, state.killer.x * 2 + 8, state.killer.y + 8, time, art);
            for (const puff of trails.sample(state.tick, amount)) {
                c.save();
                c.globalAlpha *= puff.opacity;
                if (art) {
                    art.drawOperation(c, 'smoke', {
                        x: puff.x - puff.radius * 1.35,
                        y: puff.y - puff.radius,
                        w: puff.radius * 2.7,
                        h: puff.radius * 2,
                    });
                    c.restore();
                    continue;
                }
                ellipse(
                    c,
                    puff.x,
                    puff.y,
                    puff.radius * 1.35,
                    puff.radius,
                    puff.hot ? '#ffe1a0' : '#b6b6c4',
                );
                c.restore();
            }
            c.save();
            if (heroRevealY !== undefined) {
                c.beginPath();
                c.rect(0, 0, 256, heroRevealY);
                c.clip();
            }
            const teleportPose = teleport.sample(state, amount);
            if (teleportPose)
                drawHero(
                    c,
                    state,
                    time,
                    amount,
                    teleportPose.departure.opacity,
                    teleportPose.departure,
                    art,
                );
            drawHero(c, state, time, amount, teleportPose?.arrivalOpacity ?? 1, null, art);
            c.restore();
            for (const enemy of state.enemies || []) {
                const trajectory = enemy.trajectory || [];
                const delta = trajectory[
                    (enemy.trajectoryIndex + trajectory.length - 1) % trajectory.length
                ] || [0, 0];
                c.save();
                c.translate(
                    enemy.x * 2 + 8 - delta[0] * 2 * (1 - amount),
                    enemy.y + 8 - delta[1] * (1 - amount),
                );
                flyingEnemy(c, enemy, amount, time, art);
                c.restore();
            }
            if (state.killer && art) {
                c.save();
                c.translate(state.killer.x * 2 + 8, state.killer.y + 8);
                art.drawPursuer(c);
                c.restore();
            }
            const poses = projectiles.sample(state, amount);
            if (poses.grenade) rocket(c, poses.grenade, time, false, true, art);
            (state.rockets || []).forEach((item, index) =>
                rocket(c, poses.rockets[index], time, item.kind === 'homing', false, art),
            );
            for (const [index, item] of (state.bullets || []).entries()) {
                const x = item.x * 2,
                    dx = item.dx || 1;
                if (art) {
                    const frame = bulletFrames[index];
                    const launch =
                        frame?.barrel && hero
                            ? muzzlePosition(hero, frame.barrel, amount, dx)
                            : undefined;
                    const position = launch
                        ? { x: launch.x + dx * 10 * amount, y: launch.y }
                        : frame
                          ? {
                                x: mix(frame.from.x, frame.to.x, amount),
                                y: mix(frame.from.y, frame.to.y, amount),
                            }
                          : { x: x + (dx < 0 ? 8 : 0), y: item.y + 0.5 };
                    c.save();
                    c.translate(position.x, position.y);
                    c.scale(dx < 0 ? -1 : 1, 1);
                    art.drawOperation(c, 'blaster', { x: 0, y: -0.5, w: 8, h: 1 });
                    c.restore();
                    continue;
                }
                glow(c, x + 3, item.y, 3.5, '#fff2b22d');
                line(
                    c,
                    [
                        [x - dx * 3, item.y],
                        [x + dx * 5, item.y],
                    ],
                    '#ffb84b',
                    1.25,
                );
                line(
                    c,
                    [
                        [x, item.y],
                        [x + dx * 5, item.y],
                    ],
                    '#fff8d1',
                    0.55,
                );
            }
            for (const item of state.enemyBullets || []) {
                if (art) {
                    // Enlarge the painted halo around the unchanged 2x2 body center.
                    art.drawOperation(c, 'enemyShot', {
                        x: item.x * 2 - 2,
                        y: item.y - 2,
                        w: 6,
                        h: 6,
                    });
                    continue;
                }
                glow(c, item.x * 2 + 1, item.y + 1, 3.5, '#ff735858');
                ellipse(c, item.x * 2 + 1, item.y + 1, 1.15, 0.9, '#ffdcc1');
            }
            // A spent mine keeps its small flame until the model resets it.
            // It comes from object state, so graphics switches cannot erase it.
            for (const mine of state.objects || [])
                if (
                    mine.type === 5 &&
                    !mine.active &&
                    !(state.destroyed || []).includes(mine.instance!)
                )
                    mineFire(c, mine, time, art);
            drawEffects(c, state, amount, art);
            c.restore();
        },
        drawSpheres(
            c: CanvasRenderingContext2D,
            state: GameState,
            visualTimeMs = 0,
            art?: RemasteredArt,
        ) {
            if (!state.spheres.length) return;
            const time = Number.isFinite(visualTimeMs) ? visualTimeMs : 0;
            c.save();
            c.beginPath();
            c.rect(0, 0, 256, 176);
            c.clip();
            // Original Sprite8x8_XOR_Preshifted ignores over_player_tab.
            // Only these generated spheres belong above the scenery foreground.
            for (const item of state.spheres)
                sphere(c, item.x * 2 + 4, item.y + 4, time, false, Boolean(art), art);
            c.restore();
        },
        reset,
    };
}
