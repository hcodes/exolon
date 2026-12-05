import type { Rectangle, SolarArtwork } from '../types/graphics.ts';

// Solid-disc centers/radii measured in 418px solar cells and the separate 1254px Moon image.
const BODIES = {
    moon: { cell: 0, x: 623.5, y: 630, radius: 523 },
    sun: { cell: 0, x: 210, y: 211, radius: 164 },
    mercury: { cell: 1, x: 208, y: 211, radius: 170 },
    venus: { cell: 2, x: 201, y: 212, radius: 173 },
    mars: { cell: 3, x: 213, y: 212, radius: 178 },
    jupiter: { cell: 4, x: 207, y: 211, radius: 185 },
    saturn: { cell: 5, x: 204, y: 202, radius: 115 },
    uranus: { cell: 6, x: 212, y: 211, radius: 179 },
    neptune: { cell: 7, x: 205, y: 211, radius: 182 },
    earth: { cell: 8, x: 201, y: 208, radius: 191 },
} as const;
export type SolarBody = keyof typeof BODIES;

export function drawSolarSystemBody(
    c: CanvasRenderingContext2D,
    image: SolarArtwork | undefined,
    name: SolarBody,
    area: Rectangle,
    moon?: SolarArtwork,
) {
    const source = name === 'moon' ? moon : image;
    if (!source) return false;
    const body = BODIES[name];
    const size = name === 'moon' ? 1254 : 418;
    const sx = area.w / (body.radius * 2);
    const sy = area.h / (body.radius * 2);
    c.drawImage(
        source,
        (body.cell % 3) * size,
        Math.floor(body.cell / 3) * size,
        size,
        size,
        area.x + area.w / 2 - body.x * sx,
        area.y + area.h / 2 - body.y * sy,
        size * sx,
        size * sy,
    );
    return true;
}
