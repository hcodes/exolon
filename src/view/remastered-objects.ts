import type { Rectangle } from '../types/graphics.ts';
import { spectrumPalette } from './palette.ts';

// Fixed packer order, independent of the archival source-manifest ordering.
export const OBJECT_CELLS = {
    beamFoot: 0,
    beamEmitter: 1,
    ship: 2,
    planet: 3,
    crystalBed: 4,
    gantry: 5,
    yellowRock: 6,
    radar: 7,
    standingRocket: 8,
    portal: 9,
    supply: 10,
    spherePod: 11,
    grillePlatform: 12,
    rockColumn: 13,
    gantryColumn: 14,
    doubleLauncher: 15,
    thrusterPod: 16,
    suitChamber: 17,
    beaconHead: 18,
    beaconBase: 19,
    yellowEdging: 20,
    yellowColumn: 21,
    oreHopper: 22,
    crystalHill: 23,
    stageGate: 24,
    indicatorBracket: 25,
    upperTurret: 26,
    lowerLauncher: 27,
    mushroom: 28,
    barrel: 29,
    diagonalRail: 30,
    voltageTerminals: 31,
    circuitPlatform: 32,
    openColumn: 33,
    turret: 34,
} as const;
export type ObjectSprite = keyof typeof OBJECT_CELLS;
// Original display rectangles, including transparent placement margins.
const OBJECT_SIZES: Readonly<Record<ObjectSprite, readonly [number, number]>> = {
    beamFoot: [24, 16],
    beamEmitter: [40, 24],
    ship: [88, 64],
    planet: [32, 32],
    crystalBed: [32, 24],
    gantry: [88, 80],
    yellowRock: [40, 64],
    radar: [40, 64],
    standingRocket: [32, 48],
    portal: [32, 48],
    supply: [16, 16],
    spherePod: [32, 48],
    grillePlatform: [64, 16],
    rockColumn: [24, 40],
    gantryColumn: [32, 56],
    doubleLauncher: [32, 24],
    thrusterPod: [24, 24],
    suitChamber: [40, 56],
    beaconHead: [32, 32],
    beaconBase: [32, 40],
    yellowEdging: [32, 8],
    yellowColumn: [8, 32],
    oreHopper: [32, 40],
    crystalHill: [48, 24],
    stageGate: [64, 120],
    indicatorBracket: [24, 24],
    upperTurret: [48, 16],
    lowerLauncher: [48, 16],
    mushroom: [24, 32],
    barrel: [24, 32],
    diagonalRail: [24, 24],
    voltageTerminals: [64, 48],
    circuitPlatform: [64, 16],
    openColumn: [24, 40],
    turret: [48, 40],
};

/** Largest integer-pixel frame with the original aspect ratio inside its cell. */
export function getRemasteredObjectFrame(name: ObjectSprite): Rectangle {
    const [width, height] = OBJECT_SIZES[name];
    let a = width,
        b = height;
    while (b) {
        const remainder = a % b;
        a = b;
        b = remainder;
    }
    const unitWidth = width / a,
        unitHeight = height / a;
    const scale = Math.floor(256 / Math.max(unitWidth, unitHeight));
    const w = unitWidth * scale,
        h = unitHeight * scale;
    const index = OBJECT_CELLS[name];
    return {
        x: (index % 6) * 256 + Math.floor((256 - w) / 2),
        y: Math.floor(index / 6) * 256 + Math.floor((256 - h) / 2),
        w,
        h,
    };
}

export function getRemasteredObjectPlacement(name: ObjectSprite, area: Rectangle) {
    const source = getRemasteredObjectFrame(name);
    const scale = Math.min(area.w / source.w, area.h / source.h);
    const w = source.w * scale,
        h = source.h * scale;
    return {
        source,
        scale,
        destination: { x: area.x + (area.w - w) / 2, y: area.y + (area.h - h) / 2, w, h },
    };
}
export const OBJECT_BLOCKS: Readonly<Record<number, ObjectSprite>> = {
    0: 'beamFoot',
    1: 'beamEmitter',
    2: 'ship',
    3: 'planet',
    4: 'planet',
    5: 'turret',
    6: 'crystalBed',
    7: 'crystalBed',
    10: 'crystalBed',
    11: 'gantry',
    13: 'yellowRock',
    14: 'crystalBed',
    15: 'radar',
    16: 'standingRocket',
    17: 'portal',
    19: 'supply',
    20: 'supply',
    21: 'spherePod',
    23: 'grillePlatform',
    24: 'rockColumn',
    25: 'gantryColumn',
    26: 'doubleLauncher',
    27: 'rockColumn',
    28: 'thrusterPod',
    29: 'suitChamber',
    30: 'planet',
    31: 'beaconHead',
    32: 'beaconBase',
    33: 'yellowEdging',
    34: 'yellowColumn',
    35: 'planet',
    36: 'planet',
    37: 'planet',
    38: 'grillePlatform',
    40: 'oreHopper',
    41: 'crystalHill',
    42: 'stageGate',
    43: 'indicatorBracket',
    44: 'upperTurret',
    45: 'lowerLauncher',
    46: 'mushroom',
    47: 'barrel',
    48: 'diagonalRail',
    49: 'diagonalRail',
    50: 'barrel',
    51: 'voltageTerminals',
    52: 'circuitPlatform',
    53: 'openColumn',
    54: 'circuitPlatform',
    55: 'yellowEdging',
    58: 'crystalBed',
    59: 'crystalBed',
    60: 'crystalBed',
    61: 'crystalBed',
};
const PLANET_INKS: Readonly<Record<number, number>> = { 4: 67, 30: 68, 35: 70, 36: 67, 37: 69 };

/** Shared colored masters, source hue variants and native repeating segments. */
export function createRemasteredObjects(document: Document, image: HTMLImageElement) {
    const variants = new Map<string, HTMLCanvasElement>();
    function draw(
        c: CanvasRenderingContext2D,
        name: ObjectSprite,
        area: Rectangle,
        attribute?: number,
    ) {
        const { source, destination } = getRemasteredObjectPlacement(name, area);
        const { x, y, w, h } = source;
        if (attribute === undefined) {
            c.drawImage(
                image,
                x,
                y,
                w,
                h,
                destination.x,
                destination.y,
                destination.w,
                destination.h,
            );
            return;
        }
        const ink = Number.isFinite(attribute) ? attribute & 7 : 7;
        const key = `${name}:${ink}`;
        let surface = variants.get(key);
        if (!surface) {
            surface = document.createElement('canvas');
            surface.width = w;
            surface.height = h;
            const paint = surface.getContext('2d')!;
            paint.drawImage(image, x, y, w, h, 0, 0, w, h);
            const pixels = paint.getImageData(0, 0, w, h);
            const data = pixels.data;
            const color = ink === 7 ? '#ffffff' : spectrumPalette(ink | 64).base;
            const red = parseInt(color.slice(1, 3), 16) / 255;
            const green = parseInt(color.slice(3, 5), 16) / 255;
            const blue = parseInt(color.slice(5, 7), 16) / 255;
            for (let offset = 0; offset < data.length; offset += 4) {
                if (name === 'crystalBed' && (ink === 4 || ink === 5)) {
                    const redChannel = data[offset];
                    data[offset] = data[offset + 1];
                    data[offset + 1] = redChannel;
                    continue;
                }
                // Keep painted white speculars and dark chassis contrast while
                // moving the colored enamel to another original source ink.
                const white = Math.min(data[offset], data[offset + 1], data[offset + 2]);
                const chroma = Math.max(data[offset], data[offset + 1], data[offset + 2]) - white;
                data[offset] = Math.round(white + chroma * red);
                data[offset + 1] = Math.round(white + chroma * green);
                data[offset + 2] = Math.round(white + chroma * blue);
            }
            paint.putImageData(pixels, 0, 0);
            variants.set(key, surface);
        }
        c.drawImage(surface, destination.x, destination.y, destination.w, destination.h);
    }
    function repeat(
        c: CanvasRenderingContext2D,
        name: ObjectSprite,
        area: Rectangle,
        width: number,
        height: number,
        attribute?: number,
    ) {
        c.save();
        c.beginPath();
        c.rect(area.x, area.y, area.w, area.h);
        c.clip();
        for (let y = area.y; y < area.y + area.h; y += height)
            for (let x = area.x; x < area.x + area.w; x += width)
                draw(c, name, { x, y, w: width, h: height }, attribute);
        c.restore();
    }
    return {
        draw,
        drawBlock(c: CanvasRenderingContext2D, block: number, area: Rectangle, attribute?: number) {
            const name = OBJECT_BLOCKS[block];
            if (!name) return false;
            const ink =
                attribute ??
                (block === 19 || block === 24 || block === 38
                    ? 71
                    : block === 52
                      ? 70
                      : block >= 58
                        ? 68
                        : PLANET_INKS[block]);
            if (name === 'crystalBed') repeat(c, name, area, 32, 24, ink);
            else if (name === 'grillePlatform' || name === 'circuitPlatform')
                repeat(c, name, area, 64, 16, ink);
            else if (name === 'yellowEdging') repeat(c, name, area, 32, 8, ink);
            else if (block === 50) repeat(c, name, area, 24, 32, ink);
            else if (block === 49) {
                c.save();
                c.translate(area.x + area.w, area.y);
                c.scale(-1, 1);
                draw(c, name, { x: 0, y: 0, w: area.w, h: area.h }, ink);
                c.restore();
            } else draw(c, name, area, ink);
            return true;
        },
        reset() {
            for (const surface of variants.values()) surface.width = surface.height = 0;
            variants.clear();
        },
    };
}
