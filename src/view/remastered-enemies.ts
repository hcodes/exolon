import { spectrumPalette } from './palette.ts';

// Ten 64px cells, downsampled from the saved high-resolution neutral masters.
// Moving bodies keep source orientation; the caller owns positions and angles.
const FLYING_CELLS = new Map([
    [1, 0],
    [16, 1],
    [20, 2],
    [24, 3],
    [37, 4],
    [41, 5],
]);
const RADII = [8, 7, 6, 7];
const clamp = (value: number) => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));

/** A recessed plasma chamber; the saved metal silhouette stays outside the clip. */
function drawPlasma(c: CanvasRenderingContext2D, color: number, diameter: number, time: number) {
    const palette = spectrumPalette(color);
    const phase = (Number.isFinite(time) ? time : 0) * 0.002;
    const radius = diameter * 0.35;
    const x = Math.sin(phase * 1.3) * 0.25;
    const y = Math.cos(phase * 1.7) * 0.2;
    c.save();
    c.scale(radius, radius);
    c.beginPath();
    c.arc(0, 0, 1, 0, Math.PI * 2);
    c.clip();
    const glow = c.createRadialGradient(x, y, 0, 0, 0, 1);
    glow.addColorStop(0, palette.light);
    glow.addColorStop(0.2, palette.base);
    glow.addColorStop(0.55, palette.deep);
    glow.addColorStop(1, palette.shade);
    c.fillStyle = glow;
    c.fillRect(-1, -1, 2, 2);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const opacity = c.globalAlpha;
    for (let strand = 0; strand < 5; strand++) {
        const angle =
            (strand * Math.PI * 2) / 5 + phase * 0.85 + Math.sin(phase * 1.1 + strand) * 0.28;
        function point(progress: number) {
            const bend =
                Math.sin(progress * 8 + phase * 3.1 + strand * 1.9) *
                Math.sin(progress * Math.PI) *
                0.32;
            const reach = progress * 0.96;
            return {
                x: x * (1 - progress) + Math.cos(angle) * reach - Math.sin(angle) * bend,
                y: y * (1 - progress) + Math.sin(angle) * reach + Math.cos(angle) * bend,
            };
        }
        c.beginPath();
        c.moveTo(x, y);
        for (let step = 1; step <= 9; step++) {
            const position = point(step / 9);
            c.lineTo(position.x, position.y);
        }
        c.globalAlpha = opacity * 0.45;
        c.strokeStyle = palette.base;
        c.lineWidth = 0.23;
        c.stroke();
        c.globalAlpha = opacity * (0.7 + Math.sin(phase * 3 + strand) * 0.15);
        c.strokeStyle = palette.light;
        c.lineWidth = 0.075;
        c.stroke();
        // Bright packets travel from the moving core to the chamber wall.
        // Their displacement remains visible when the body shrinks to 12px.
        const progress = (((phase * 0.9 + strand * 0.27) % 1) + 1) % 1;
        const packet = point(progress);
        c.globalAlpha = opacity * Math.sin(progress * Math.PI);
        c.beginPath();
        c.arc(packet.x, packet.y, 0.1, 0, Math.PI * 2);
        c.fillStyle = palette.highlight;
        c.fill();
    }
    c.globalAlpha = opacity;
    c.beginPath();
    c.arc(x, y, 0.11 + Math.sin(phase * 2.7) * 0.025, 0, Math.PI * 2);
    c.fillStyle = palette.highlight;
    c.fill();
    // A narrow shaded rim makes the energy read as contained inside the shell.
    c.beginPath();
    c.arc(0, 0, 0.98, 0, Math.PI * 2);
    c.strokeStyle = palette.deep;
    c.lineWidth = 0.07;
    c.stroke();
    c.restore();
}

/** Reuses source-ink tint surfaces; no per-frame decoding or pixel processing. */
export function createRemasteredEnemies(document: Document, image: HTMLImageElement) {
    const tinted = new Map<number, HTMLCanvasElement>();
    function cell(index: number, color: number) {
        // Paper and FLASH do not alter the visible sprite's ink; BRIGHT does.
        const attribute = (Number.isFinite(color) ? color : 71) & 71;
        const key = index * 128 + attribute;
        let surface = tinted.get(key);
        if (!surface) {
            surface = document.createElement('canvas');
            surface.width = surface.height = 64;
            const paint = surface.getContext('2d')!;
            paint.fillStyle = spectrumPalette(attribute).base;
            paint.fillRect(0, 0, 64, 64);
            paint.globalCompositeOperation = 'multiply';
            paint.drawImage(image, index * 64, 0, 64, 64, 0, 0, 64, 64);
            paint.globalCompositeOperation = 'destination-in';
            paint.drawImage(image, index * 64, 0, 64, 64, 0, 0, 64, 64);
            tinted.set(key, surface);
        }
        return surface;
    }
    function draw(c: CanvasRenderingContext2D, index: number, color: number, diameter: number) {
        c.drawImage(cell(index, color), -diameter / 2, -diameter / 2, diameter, diameter);
    }
    return {
        drawFlying(
            c: CanvasRenderingContext2D,
            sprite: number,
            color: number,
            phase: number,
            fraction: number,
            visualTimeMs = 0,
        ) {
            const index = FLYING_CELLS.get(sprite);
            if (index === undefined) return false;
            let diameter = 16;
            if (sprite === 16) {
                const current = (Math.trunc(Number.isFinite(phase) ? phase : 1) + 3) & 3;
                const previous = RADII[(current + 3) & 3];
                diameter = (previous + (RADII[current] - previous) * clamp(fraction)) * 2;
            }
            draw(c, index, color, diameter);
            if (sprite === 16) drawPlasma(c, color, diameter, visualTimeMs);
            return true;
        },
        drawPursuer(c: CanvasRenderingContext2D) {
            draw(c, 6, 71, 16);
        },
        drawRocket(c: CanvasRenderingContext2D, homing: boolean, opened: number) {
            if (!homing) {
                draw(c, 7, 71, 8);
                return;
            }
            const amount = clamp(opened);
            const opacity = c.globalAlpha;
            try {
                if (amount < 1) {
                    c.globalAlpha = opacity * (1 - amount);
                    draw(c, 8, 71, 16);
                }
                if (amount > 0) {
                    c.globalAlpha = opacity * amount;
                    draw(c, 9, 71, 16);
                }
            } finally {
                c.globalAlpha = opacity;
            }
        },
        reset() {
            for (const surface of tinted.values()) surface.width = surface.height = 0;
            tinted.clear();
        },
    };
}
