import type { Graphics, SceneRenderer, RemasteredArtwork } from '../types/graphics.ts';
// Independent high-resolution presentation. Simulation and original bitmaps stay untouched.
import { createRemasteredSprites } from './remastered-sprites.ts';
import { createRemasteredLayerCache } from './remastered-cache.ts';
import { createRemasteredArt } from './remastered-art.ts';
import type { RemasteredArt } from './remastered-art.ts';
import { getRemasteredLayout } from './remastered-layout.ts';
import {
    getRemasteredArrival,
    getRemasteredShipHover,
    drawRemasteredArrivalBeam,
} from './remastered-arrival.ts';
import { drawRemasteredHud } from './remastered-hud.ts';
import {
    drawRemasteredScene,
    drawRemasteredForeground,
    drawRemasteredMenu,
} from './remastered-scene.ts';

export function createRemasteredRenderer(
    canvas: HTMLCanvasElement,
    graphics: Graphics,
    scale: 2 | 4 = 4,
): SceneRenderer & { setArtwork(data: RemasteredArtwork): void } {
    const c = canvas.getContext('2d', { alpha: false })!,
        sprites = createRemasteredSprites(graphics),
        scenery = createRemasteredLayerCache(canvas.ownerDocument, scale);
    const view = canvas.ownerDocument.defaultView;
    const motion =
        view && typeof view.matchMedia === 'function'
            ? view.matchMedia('(prefers-reduced-motion: reduce)')
            : null;
    let art: RemasteredArt | undefined;
    let scoresBackdrop: HTMLCanvasElement | undefined;
    let titleStartedAt: number | undefined;
    let scoresStartedAt: number | undefined;
    function frame(draw: () => void) {
        if (canvas.width !== 256 * scale || canvas.height !== 192 * scale) {
            canvas.width = 256 * scale;
            canvas.height = 192 * scale;
        }
        if (!art) return;
        c.setTransform(scale, 0, 0, scale, 0, 0);
        c.clearRect(0, 0, 256, 192);
        c.save();
        try {
            draw();
        } finally {
            c.restore();
            c.setTransform(1, 0, 0, 1, 0, 0);
        }
    }
    return {
        setArtwork(data) {
            art?.reset();
            art = createRemasteredArt(canvas.ownerDocument, data);
            scenery.reset();
        },
        observe(state, events) {
            sprites.observe(state, events);
        },
        render(
            state,
            _time = 0,
            fraction = 0,
            { paused = false, nameEntry = false, playerName = null, arrival = null } = {},
        ) {
            titleStartedAt = undefined;
            scoresStartedAt = undefined;
            const part = Math.max(0, Math.min(1, Number.isFinite(fraction) ? fraction : 0));
            const visualTime = ((state.tick + part) * 1000) / 30;
            frame(() => {
                if (state.status === 'won' || nameEntry) {
                    drawRemasteredMenu(
                        c,
                        graphics,
                        visualTime,
                        {
                            kind: 'hallOfFame',
                            state,
                            playerName: playerName ?? '',
                            bestScore: state.score,
                        },
                        art,
                    );
                    return;
                }
                if (state.status === 'bonus') {
                    drawRemasteredMenu(
                        c,
                        graphics,
                        visualTime,
                        {
                            kind: 'bonus',
                            state,
                            bonus: state.bonus!,
                        },
                        art,
                    );
                    return;
                }
                c.save();
                c.beginPath();
                c.rect(0, 0, 256, 176);
                c.clip();
                const ship =
                    arrival === null
                        ? undefined
                        : getRemasteredLayout(state).find((item) => item.block === 2);
                const entrance = ship ? getRemasteredArrival(state, ship, arrival) : null;
                const shipOffsetY = entrance?.shipOffsetY ?? getRemasteredShipHover(visualTime);
                drawRemasteredScene(c, state, graphics, visualTime, scenery, art, shipOffsetY);
                sprites.draw(c, state, visualTime, part, art, entrance?.revealY);
                drawRemasteredForeground(c, state, visualTime, scenery, art, shipOffsetY);
                if (entrance) drawRemasteredArrivalBeam(c, entrance);
                sprites.drawSpheres(c, state, visualTime, art);
                c.restore();
                drawRemasteredHud(c, state);
                if (state.status === 'over')
                    drawRemasteredMenu(c, graphics, visualTime, { kind: 'gameOver', state }, art);
                else if (paused) {
                    c.fillStyle = '#081224db';
                    c.fillRect(102, 76, 52, 16);
                    c.strokeStyle = '#77d9e6';
                    c.lineWidth = 0.4;
                    c.strokeRect(102, 76, 52, 16);
                    c.font = 'bold 7px ui-monospace,monospace';
                    c.fillStyle = '#e8fbff';
                    c.textAlign = 'center';
                    c.fillText('PAUSED', 128, 86.5);
                }
            });
        },
        renderTitle(time = 0, options) {
            // Startup paints at zero before the first RAF, which may arrive long
            // after navigation or artwork decoding. Start the reveal on that RAF.
            if (options?.scores || time === 0) titleStartedAt = undefined;
            else if (art && (titleStartedAt === undefined || time < titleStartedAt))
                titleStartedAt = time;
            if (!options?.scores) scoresStartedAt = undefined;
            else if (
                art &&
                Number.isFinite(time) &&
                (scoresStartedAt === undefined || time < scoresStartedAt)
            )
                scoresStartedAt = time;
            const menuTime = options?.scores
                ? motion?.matches
                    ? Infinity
                    : time - (scoresStartedAt ?? time)
                : motion?.matches
                  ? 0
                  : time;
            if (options?.scores && !scoresBackdrop) {
                scoresBackdrop = canvas.ownerDocument.createElement('canvas');
                scoresBackdrop.width = 128;
                scoresBackdrop.height = 96;
            }
            frame(() =>
                drawRemasteredMenu(
                    c,
                    graphics,
                    time,
                    {
                        ...options,
                        kind: options?.scores ? 'scores' : 'title',
                    },
                    art,
                    menuTime,
                    scoresBackdrop,
                    motion?.matches ? Infinity : time - (titleStartedAt ?? time),
                ),
            );
        },
        reset() {
            titleStartedAt = undefined;
            scoresStartedAt = undefined;
            if (scoresBackdrop) {
                scoresBackdrop.width = 0;
                scoresBackdrop.height = 0;
                scoresBackdrop = undefined;
            }
            sprites.reset();
            scenery.reset();
            art?.reset();
        },
    };
}
