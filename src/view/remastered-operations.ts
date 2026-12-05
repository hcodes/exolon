import type { Rectangle } from '../types/graphics.ts';
import { spectrumPalette } from './palette.ts';

// Six columns of nominal 128px cells; alpha padding belongs to each master.
const CELLS = {
    sphere: 0,
    playerRocket: 1,
    blaster: 2,
    enemyShot: 3,
    barrel: 4,
    exhaust: 5,
    mineFire: 6,
    arc: 7,
    beam: 8,
    pump: 9,
    lamp: 10,
    blastIgnite: 11,
    blastBloom: 12,
    blastRing: 13,
    teleport: 14,
    pickup: 15,
    smoke: 16,
    shard: 17,
    muzzle: 18,
    impact: 19,
    mine: 20,
    lampCeiling: 21,
    lampPanel: 22,
    lampWide: 23,
} as const;
export type OperationsSprite = keyof typeof CELLS;

/** Draws saved operation textures; only an explicit source ink requests tinting. */
export function createRemasteredOperations(document: Document, image: HTMLImageElement) {
    const tinted = new Map<number, HTMLCanvasElement>();
    return {
        drawExhaust(c: CanvasRenderingContext2D, area: Rectangle, time: number, phase: number) {
            const seconds = Number.isFinite(time) ? time * 0.001 : 0;
            const length =
                area.h *
                (1 +
                    Math.sin(seconds * 19 + phase) * 0.11 +
                    Math.sin(seconds * 37 + phase * 1.7) * 0.06);
            // Travelling deformation carries hot folds away from a fixed mouth.
            // Slightly overlapping source strips keep filtered edges continuous.
            for (let strip = 0; strip < 16; strip++) {
                const progress = strip / 16;
                const bend = progress * progress * (3 - 2 * progress);
                const wave =
                    Math.sin(progress * 10 - seconds * 31 + phase) * 0.65 +
                    Math.sin(progress * 23 - seconds * 57 + phase * 1.7) * 0.35;
                const width = area.w * (1 + wave * bend * 0.2);
                const height = Math.min(8.5, 128 - strip * 8);
                c.drawImage(
                    image,
                    (CELLS.exhaust % 6) * 128,
                    Math.floor(CELLS.exhaust / 6) * 128 + strip * 8,
                    128,
                    height,
                    area.x + (area.w - width) / 2 + wave * bend * area.w * 0.18,
                    area.y + progress * length,
                    width,
                    (height * length) / 128,
                );
            }
        },
        draw(c: CanvasRenderingContext2D, name: OperationsSprite, area: Rectangle, color?: number) {
            const index = CELLS[name];
            const x = (index % 6) * 128;
            const y = Math.floor(index / 6) * 128;
            if (color === undefined) {
                c.drawImage(image, x, y, 128, 128, area.x, area.y, area.w, area.h);
                return;
            }
            const attribute = (Number.isFinite(color) ? color : 71) & 71;
            const key = index * 128 + attribute;
            let surface = tinted.get(key);
            if (!surface) {
                surface = document.createElement('canvas');
                surface.width = surface.height = 128;
                const paint = surface.getContext('2d')!;
                paint.drawImage(image, x, y, 128, 128, 0, 0, 128, 128);
                const pixels = paint.getImageData(0, 0, 128, 128);
                const data = pixels.data;
                const ink = attribute & 7 ? spectrumPalette(attribute).base : '#000000';
                const red = parseInt(ink.slice(1, 3), 16);
                const green = parseInt(ink.slice(3, 5), 16);
                const blue = parseInt(ink.slice(5, 7), 16);
                // Colored masters must contribute brightness, not their hue:
                // a yellow lamp still needs its full blue channel when tinted.
                // Keep alpha untouched, including soft plume and lens edges.
                for (let offset = 0; offset < data.length; offset += 4) {
                    const value = Math.max(data[offset], data[offset + 1], data[offset + 2]) / 255;
                    data[offset] = Math.round(value * red);
                    data[offset + 1] = Math.round(value * green);
                    data[offset + 2] = Math.round(value * blue);
                }
                paint.putImageData(pixels, 0, 0);
                tinted.set(key, surface);
            }
            c.drawImage(surface, area.x, area.y, area.w, area.h);
        },
        reset() {
            for (const surface of tinted.values()) surface.width = surface.height = 0;
            tinted.clear();
        },
    };
}
