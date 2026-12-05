import type { HeroPose, Point, Rectangle, RemasteredArtwork } from '../types/graphics.ts';
import { traceAstronautBoot } from './astronaut.ts';
import { createRemasteredEnemies } from './remastered-enemies.ts';
import { createRemasteredOperations } from './remastered-operations.ts';
import {
    createRemasteredObjects,
    getRemasteredObjectFrame,
    getRemasteredObjectPlacement,
} from './remastered-objects.ts';
import type { ObjectSprite } from './remastered-objects.ts';
import { getRemasteredSpaceIndex } from './remastered-space.ts';
import { spectrumPalette } from './palette.ts';
import { drawSolarSystemBody } from './remastered-solar-system.ts';
import type { SolarBody } from './remastered-solar-system.ts';

// Hero rig rectangles stay independent of the shared static-object atlas.
const SPRITES = {
    hero: [34, 28, 457, 454],
    armor: [547, 28, 456, 454],
    death: [1072, 27, 443, 455],
    thigh: [154, 560, 182, 327],
    shin: [679, 563, 164, 416],
    boot: [1133, 722, 299, 205],
    armorThigh: [154, 1072, 182, 327],
    armorShin: [679, 1075, 164, 416],
    armorBoot: [1133, 1234, 299, 205],
    armorDeath: [34, 1563, 443, 455],
} as const;
const HERO_FRAME = { x: -7, y: -15.2, w: 20.8, h: 18.2, armorHeight: 22 };

/** Barrel tips measured in the saved torso atlas, in the animated hero's space. */
export function getRemasteredMuzzle(pose: HeroPose, armored: boolean, lower = false): Point {
    const [sx, sy, sw, sh] = SPRITES[armored ? 'armor' : 'hero'];
    const x = HERO_FRAME.x + (((armored ? 999 : 489) - sx) * HERO_FRAME.w) / sw;
    const y =
        HERO_FRAME.y +
        (((armored ? (lower ? 418 : 307) : 300) - sy) *
            (armored ? HERO_FRAME.armorHeight : HERO_FRAME.h)) /
            sh;
    const { lean } = pose.body;
    return {
        x: pose.body.x + x * Math.cos(lean) - y * Math.sin(lean),
        y: pose.body.y + x * Math.sin(lean) + y * Math.cos(lean),
    };
}
const OBJECT_ALIASES = {
    rock: 'yellowRock',
    rocket: 'standingRocket',
    yellowCrate: 'supply',
    whiteCrate: 'supply',
    crystals: 'crystalBed',
    greenCrystals: 'crystalBed',
    generator: 'spherePod',
    platform: 'grillePlatform',
    column: 'rockColumn',
    edging: 'yellowEdging',
    hopper: 'oreHopper',
    upperGun: 'upperTurret',
    lowerGun: 'lowerLauncher',
    transparentColumn: 'openColumn',
} as const;
type Sprite = keyof typeof SPRITES | ObjectSprite | keyof typeof OBJECT_ALIASES;

// Measured nozzle mouths in the ship's original 88x64 display space.
// Atlas frame padding does not change these placement coordinates.
const SHIP_PROFILE = {
    w: 88,
    h: 64,
    outlets: [
        { x: (34.5 * 88) / 256, y: (217 * 64) / 256 },
        { x: (221.5 * 88) / 256, y: (217 * 64) / 256 },
    ],
};
// Cyan laser nozzle mouths measured in the preceding normalized source cell.
// Keep the same relative placement inside the new rectangular frame.
const BEAM_PROFILE = {
    size: 256,
    outlets: { left: { x: 30, y: 235 }, right: { x: 224, y: 235 } },
};
// Amber glass measured in the preceding normalized cell; sampling converts these
// relative coordinates to the current rectangular frame, without stretching it.
const PORTAL_PROFILE = {
    size: 256,
    lenses: [
        { x: 26.78, y: 106.46, w: 15.61, h: 15.64 },
        { x: 213.37, y: 105.3, w: 15.61, h: 16.8 },
        { x: 26.78, y: 185.81, w: 15.61, h: 15.8 },
        { x: 213.37, y: 186.14, w: 15.61, h: 15.47 },
    ],
};
const TURRET_PROFILE = { w: 48, h: 40, barrel: { x: 0, y: 8, w: 16, h: 8 } };

/** Saved artwork and bounded tint caches; no network or timers. */
export function createRemasteredArt(document: Document, images: RemasteredArtwork) {
    const enemies = createRemasteredEnemies(document, images.enemies);
    const operations = createRemasteredOperations(document, images.operations);
    const objects = createRemasteredObjects(document, images.objects);
    const portalLamps = new Map<number, { surface: HTMLCanvasElement; crop: Rectangle }>();
    function portalLamp(index: number, ink: number) {
        const key = index * 8 + ink;
        const cached = portalLamps.get(key);
        if (cached) return cached;
        const lens = PORTAL_PROFILE.lenses[index];
        const frame = getRemasteredObjectFrame('portal');
        const x = Math.floor((lens.x * frame.w) / PORTAL_PROFILE.size);
        const y = Math.floor((lens.y * frame.h) / PORTAL_PROFILE.size);
        const crop = {
            x,
            y,
            w: Math.ceil(((lens.x + lens.w) * frame.w) / PORTAL_PROFILE.size) - x,
            h: Math.ceil(((lens.y + lens.h) * frame.h) / PORTAL_PROFILE.size) - y,
        };
        const surface = document.createElement('canvas');
        surface.width = crop.w;
        surface.height = crop.h;
        const paint = surface.getContext('2d')!;
        paint.drawImage(
            images.objects,
            frame.x + x,
            frame.y + y,
            crop.w,
            crop.h,
            0,
            0,
            surface.width,
            surface.height,
        );
        if (ink !== 6) {
            const pixels = paint.getImageData(0, 0, surface.width, surface.height);
            const data = pixels.data;
            const color = spectrumPalette(ink | 64).base;
            const channels = [1, 3, 5].map(
                (start) => parseInt(color.slice(start, start + 2), 16) / 255,
            );
            for (let offset = 0; offset < data.length; offset += 4) {
                const white = Math.min(data[offset], data[offset + 1], data[offset + 2]);
                const chroma = Math.max(data[offset], data[offset + 1], data[offset + 2]) - white;
                for (let channel = 0; channel < 3; channel++)
                    data[offset + channel] =
                        ink === 0
                            ? Math.round(white * 0.15)
                            : Math.round(white + chroma * channels[channel]);
            }
            paint.putImageData(pixels, 0, 0);
        }
        const result = { surface, crop };
        portalLamps.set(key, result);
        return result;
    }
    function spaceImage(panel: number) {
        return panel < 12
            ? images.space
            : panel < 21
              ? images.spaceExtra
              : panel < 31
                ? images.spacePlanets
                : images.spacePhenomena;
    }
    function hasSpace(screenIndex: number) {
        const panel = getRemasteredSpaceIndex(screenIndex);
        return panel >= 0 && Boolean(spaceImage(panel));
    }
    function draw(c: CanvasRenderingContext2D, name: Sprite, area: Rectangle, ink?: number) {
        if (name in SPRITES) {
            const [x, y, w, h] = SPRITES[name as keyof typeof SPRITES];
            c.drawImage(images.hero, x, y, w, h, area.x, area.y, area.w, area.h);
        } else {
            const object =
                OBJECT_ALIASES[name as keyof typeof OBJECT_ALIASES] ?? (name as ObjectSprite);
            const attribute =
                ink ??
                (name === 'whiteCrate' || name === 'column'
                    ? 71
                    : name === 'greenCrystals'
                      ? 68
                      : undefined);
            objects.draw(c, object, area, attribute);
        }
        return true;
    }
    return {
        draw,
        drawSolarBody(c: CanvasRenderingContext2D, name: SolarBody, area: Rectangle) {
            return drawSolarSystemBody(c, images.solarSystem, name, area, images.moon);
        },
        drawObject: objects.drawBlock,
        drawFlyingEnemy: enemies.drawFlying,
        drawPursuer: enemies.drawPursuer,
        drawEnemyRocket: enemies.drawRocket,
        drawOperation: operations.draw,
        drawPortalLamp(c: CanvasRenderingContext2D, area: Rectangle, marker: Point, time: number) {
            const index =
                (marker.y >= area.y + area.h / 2 ? 2 : 0) +
                (marker.x >= area.x + area.w / 2 ? 1 : 0);
            const lens = PORTAL_PROFILE.lenses[index];
            const { destination, scale } = getRemasteredObjectPlacement('portal', area);
            function drawLamp(ink: number) {
                const { surface, crop } = portalLamp(index, ink);
                c.drawImage(
                    surface,
                    destination.x + crop.x * scale,
                    destination.y + crop.y * scale,
                    crop.w * scale,
                    crop.h * scale,
                );
            }
            const phase = Math.max(0, Number.isFinite(time) ? time : 0) / 800;
            const ink = (6 + Math.floor(phase)) & 7;
            const progress = phase - Math.floor(phase);
            const blend = progress * progress * (3 - 2 * progress);
            c.save();
            c.beginPath();
            c.rect(
                destination.x + (lens.x * destination.w) / PORTAL_PROFILE.size,
                destination.y + (lens.y * destination.h) / PORTAL_PROFILE.size,
                (lens.w * destination.w) / PORTAL_PROFILE.size,
                (lens.h * destination.h) / PORTAL_PROFILE.size,
            );
            c.clip();
            drawLamp(ink);
            if (blend > 0) {
                c.globalAlpha *= blend;
                drawLamp((ink + 1) & 7);
            }
            c.restore();
        },
        hasSpace,
        drawSpace(c: CanvasRenderingContext2D, screenIndex: number) {
            if (!hasSpace(screenIndex)) return false;
            const panel = getRemasteredSpaceIndex(screenIndex);
            const image = spaceImage(panel)!;
            const slot =
                panel < 12 ? panel : panel < 21 ? panel - 12 : panel < 31 ? panel - 21 : panel - 31;
            c.save();
            c.beginPath();
            c.rect(0, 0, 256, 176);
            c.clip();
            c.fillStyle = '#000104';
            c.fillRect(0, 0, 256, 176);
            c.drawImage(
                image,
                (slot % 2) * 768,
                Math.floor(slot / 2) * 528,
                768,
                528,
                0,
                0,
                256,
                176,
            );
            c.restore();
            return true;
        },
        drawBeamExhaust(
            c: CanvasRenderingContext2D,
            area: Rectangle,
            side: 'left' | 'right',
            time: number,
            phase: number,
        ) {
            const outlet = BEAM_PROFILE.outlets[side];
            operations.drawExhaust(
                c,
                {
                    x: area.x + (outlet.x * area.w) / BEAM_PROFILE.size - (4 * area.w) / 40,
                    y: area.y + (outlet.y * area.h) / BEAM_PROFILE.size,
                    w: (8 * area.w) / 40,
                    h: (16 * area.h) / 24,
                },
                time,
                phase,
            );
        },
        drawShipEngines(c: CanvasRenderingContext2D, area: Rectangle, time: number, phase: number) {
            const { destination } = getRemasteredObjectPlacement('ship', area);
            c.save();
            c.translate(destination.x, destination.y);
            const scale = destination.w / SHIP_PROFILE.w;
            c.scale(scale, scale);
            const seconds = time * 0.001;
            for (const [index, outlet] of SHIP_PROFILE.outlets.entries()) {
                const offset = phase + index * 2.17;
                const pulse =
                    0.5 +
                    Math.sin(seconds * 9.7 + offset) * 0.3 +
                    Math.sin(seconds * 23.3 + offset * 1.9) * 0.2;
                operations.draw(c, 'exhaust', {
                    x: outlet.x - 3,
                    y: outlet.y,
                    w: 6,
                    h: 10.5 + pulse * 2.2,
                });
            }
            c.restore();
        },
        has(_name: Sprite) {
            return Boolean(images.objects);
        },
        drawFixture: objects.drawBlock,
        drawTurretBody(c: CanvasRenderingContext2D, area: Rectangle) {
            objects.draw(c, 'turret', area);
        },
        drawTurretBarrel(c: CanvasRenderingContext2D, area: Rectangle, recoil: number) {
            const barrel = TURRET_PROFILE.barrel;
            const width = (area.w * barrel.w) / TURRET_PROFILE.w;
            const x = area.x + (area.w * barrel.x) / TURRET_PROFILE.w;
            const y = area.y + (area.h * barrel.y) / TURRET_PROFILE.h;
            const height = (area.h * barrel.h) / TURRET_PROFILE.h;
            c.save();
            c.beginPath();
            c.rect(x, y, width, height);
            c.clip();
            operations.draw(c, 'barrel', { x: x + recoil, y, w: width, h: height });
            c.restore();
        },
        drawHero(c: CanvasRenderingContext2D, pose: HeroPose, armored: boolean, death: boolean) {
            function limb(
                name: 'thigh' | 'shin' | 'armorThigh' | 'armorShin',
                from: Point,
                to: Point,
                width: number,
            ) {
                const length = Math.hypot(to.x - from.x, to.y - from.y);
                c.save();
                c.translate(from.x, from.y);
                c.rotate(Math.atan2(to.y - from.y, to.x - from.x) - Math.PI / 2);
                draw(c, name, { x: -width / 2, y: -0.6, w: width, h: length + 1.2 });
                c.restore();
            }
            for (const leg of [...pose.legs].sort((a, b) => Number(b.far) - Number(a.far))) {
                c.save();
                c.globalAlpha *= leg.far ? 0.9 : 1;
                limb(armored ? 'armorThigh' : 'thigh', leg.hip, leg.knee, 4.9);
                limb(armored ? 'armorShin' : 'shin', leg.knee, leg.ankle, 4.25);
                c.translate(leg.ankle.x, leg.ankle.y);
                c.rotate(leg.footAngle);
                // The gait solver uses this exact curved sole for floor contact.
                c.beginPath();
                traceAstronautBoot(c);
                c.clip();
                draw(c, armored ? 'armorBoot' : 'boot', { x: -2.2, y: -1.3, w: 5.4, h: 3.1 });
                c.restore();
            }
            c.save();
            c.translate(pose.body.x, pose.body.y);
            c.rotate(pose.body.lean);
            // Keep the complete torso and pelvic armor. The hip pivots sit inside
            // this portrait, so both thighs emerge from the suit's leg openings.
            draw(c, death ? (armored ? 'armorDeath' : 'death') : armored ? 'armor' : 'hero', {
                x: HERO_FRAME.x,
                y: HERO_FRAME.y,
                w: HERO_FRAME.w,
                h: armored && !death ? HERO_FRAME.armorHeight : HERO_FRAME.h,
            });
            c.restore();
        },
        repeat(c: CanvasRenderingContext2D, name: Sprite, area: Rectangle, width: number) {
            c.save();
            c.beginPath();
            c.rect(area.x, area.y, area.w, area.h);
            c.clip();
            for (let x = area.x; x < area.x + area.w; x += width)
                draw(c, name, { x, y: area.y, w: width, h: area.h });
            c.restore();
        },
        drawTitle(c: CanvasRenderingContext2D, time: number, letterOffset: number) {
            if (!images.title) return false;
            // One continuous picture behind all six glyphs. Start at the soldier's
            // face, then slowly scan vertically with a gentle sideways wave.
            const width = 216;
            const height = (width * images.title.naturalHeight) / images.title.naturalWidth;
            const x = (188 - width) * (0.5 + 0.45 * Math.sin((time * Math.PI * 2) / 32000));
            const y = (32 - height) * (0.5 - 0.32 * Math.cos((time * Math.PI * 2) / 48000));
            c.drawImage(images.title, x - letterOffset, y, width, height);
            return true;
        },
        reset() {
            for (const { surface } of portalLamps.values()) surface.width = surface.height = 0;
            portalLamps.clear();
            objects.reset();
            enemies.reset();
            operations.reset();
        },
    };
}

export type RemasteredArt = ReturnType<typeof createRemasteredArt>;
