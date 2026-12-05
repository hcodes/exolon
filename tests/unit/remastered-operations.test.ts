import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodePng } from '../../tools/graphics/png.mjs';
import { createRemasteredOperations } from '../../src/view/remastered-operations.ts';
import { createRemasteredArt } from '../../src/view/remastered-art.ts';
import type { RemasteredArtwork } from '../../src/types/graphics.ts';

test('saved turret barrel keeps a narrow shaft and compact muzzle inside its 16x8 recoil cell', () => {
    const atlas = decodePng(
        readFileSync(
            new URL('../../src/assets/images/remastered/art/operations.png', import.meta.url),
        ),
    );
    // Original column-major glyphs have a 3px muzzle and a 2px ribbed shaft.
    // Allow half a gameplay pixel for painted edges, never a second bulky sleeve.
    function section(x: number) {
        const rows: number[] = [];
        for (let y = 0; y < 128; y++)
            if (atlas.rgba[(y * atlas.width + 512 + Math.floor(x * 8)) * 4 + 3] > 128) rows.push(y);
        assert.ok(rows.length > 0, `Barrel disappeared at source column ${x}`);
        return { height: (rows.at(-1)! - rows[0] + 1) / 16, center: (rows.at(-1)! + rows[0]) / 32 };
    }
    assert.ok(section(4).height <= 4, 'Muzzle is taller than its original compact head');
    for (const x of [7, 8, 9, 10, 11, 12, 13]) {
        const shaft = section(x);
        assert.ok(
            shaft.height <= 2.5,
            `Shaft is too thick at source column ${x}: ${shaft.height}px`,
        );
        assert.ok(
            shaft.center >= 2.75 && shaft.center <= 4.25,
            'Shaft detached from original firing height',
        );
    }
});

function fixture(pixels = [255, 200, 0, 255, 60, 10, 20, 128]) {
    const image = {} as HTMLImageElement;
    const surfaces: { width: number; height: number }[] = [];
    const paints: { args: unknown[]; color?: string; operation?: string }[] = [];
    const reads: number[][] = [];
    const writes: number[][] = [];
    const document = {
        createElement() {
            const canvas = {
                width: 0,
                height: 0,
                getContext() {
                    return {
                        fillStyle: '',
                        globalCompositeOperation: 'source-over',
                        fillRect(this: { fillStyle: string }, ...args: unknown[]) {
                            paints.push({ args, color: this.fillStyle });
                        },
                        drawImage(this: { globalCompositeOperation: string }, ...args: unknown[]) {
                            paints.push({ args, operation: this.globalCompositeOperation });
                        },
                        getImageData(...args: number[]) {
                            reads.push(args);
                            const data = new Uint8ClampedArray(128 * 128 * 4);
                            data.set(pixels);
                            return { data };
                        },
                        putImageData(pixels: { data: Uint8ClampedArray }) {
                            writes.push([...pixels.data.slice(0, 8)]);
                        },
                    };
                },
            };
            surfaces.push(canvas);
            return canvas;
        },
    } as unknown as Document;
    const draws: unknown[][] = [];
    const clips: number[][] = [];
    const translations: number[][] = [];
    const scales: number[][] = [];
    const context = {
        globalAlpha: 1,
        drawImage(...args: unknown[]) {
            draws.push(args);
        },
        save() {},
        restore() {},
        beginPath() {},
        clip() {},
        rect(...args: number[]) {
            clips.push(args);
        },
        translate(...args: number[]) {
            translations.push(args);
        },
        scale(...args: number[]) {
            scales.push(args);
        },
    } as unknown as CanvasRenderingContext2D;
    const images: RemasteredArtwork = {
        objects: image,
        hero: image,
        enemies: image,
        operations: image,
    };
    return {
        image,
        document,
        context,
        surfaces,
        paints,
        draws,
        clips,
        translations,
        scales,
        images,
        reads,
        writes,
    };
}

test('operation cells preserve colored artwork and their caller-owned destination rectangles', () => {
    const { image, document, context, draws, surfaces } = fixture();
    const operations = createRemasteredOperations(document, image);
    const area = { x: 12, y: 24, w: 30, h: 40 };
    for (const [name, x, y] of [
        ['sphere', 0, 0],
        ['barrel', 512, 0],
        ['exhaust', 640, 0],
        ['beam', 256, 128],
        ['teleport', 256, 256],
        ['impact', 128, 384],
    ] as const) {
        operations.draw(context, name, area);
        assert.deepEqual(draws.at(-1), [image, x, y, 128, 128, 12, 24, 30, 40]);
    }
    assert.equal(
        surfaces.length,
        0,
        'Default colored art, including the red sphere, is never tinted',
    );
});

test('portal glass reuses painted lens crops, preserves white highlights and releases its tint cache', () => {
    const { document, images, context, surfaces, paints, writes, draws } = fixture([
        255, 250, 240, 255, 255, 180, 0, 128,
    ]);
    const art = createRemasteredArt(document, images);
    const area = { x: 176, y: 40, w: 32, h: 48 };
    const marker = { x: 176, y: 56 };
    art.drawPortalLamp(context, area, marker, 0);
    assert.equal(surfaces.length, 1);
    assert.deepEqual(paints[0].args, [images.objects, 828, 362, 12, 16, 0, 0, 12, 16]);
    assert.ok(
        Math.abs((draws[0][3] as number) / 12 - (draws[0][4] as number) / 16) < 1e-10,
        'Painted glass uses the same scale on both axes',
    );
    assert.equal(writes.length, 0, 'Initial amber uses the painted glass without flattening it');
    art.drawPortalLamp(context, area, marker, 800);
    assert.ok(
        writes[0].slice(0, 3).every((channel) => channel >= 240),
        'White core remains bright',
    );
    assert.equal(writes[0][7], 128, 'Lens tint retains source alpha');
    for (const time of [33, 200, 400, 600, 799]) art.drawPortalLamp(context, area, marker, time);
    assert.equal(surfaces.length, 2, 'Smooth fades reuse the two cached ink surfaces');
    art.reset();
    assert.ok(surfaces.every((surface) => surface.width === 0 && surface.height === 0));
});

test('explicit source ink tints are cached, alpha-masked and released on reset', () => {
    const { image, document, context, draws, surfaces, paints, reads, writes } = fixture();
    const operations = createRemasteredOperations(document, image);
    const area = { x: 0, y: 0, w: 6, h: 12 };
    operations.draw(context, 'exhaust', area, 67);
    operations.draw(context, 'exhaust', area, 67 | 128 | 24);
    assert.equal(surfaces.length, 1);
    assert.equal(draws[0][0], draws[1][0]);
    assert.deepEqual(paints, [
        { args: [image, 640, 0, 128, 128, 0, 0, 128, 128], operation: 'source-over' },
    ]);
    assert.deepEqual(reads, [[0, 0, 128, 128]], 'Pixel processing happens once per cached tint');
    assert.deepEqual(writes, [[250, 77, 233, 255, 59, 18, 55, 128]]);
    operations.draw(context, 'exhaust', area, 66);
    operations.draw(context, 'beam', area, 67);
    assert.equal(surfaces.length, 3, 'A different ink or cell needs its own reusable tint');
    operations.reset();
    assert.ok(surfaces.every((surface) => surface.width === 0 && surface.height === 0));
    operations.draw(context, 'exhaust', area, 67);
    assert.equal(surfaces.length, 4);
});

test('colored masters retain brightness and alpha for all eight source inks, including black off', () => {
    const { document, context, writes } = fixture();
    const operations = createRemasteredOperations(document, {} as HTMLImageElement);
    const colors = [
        [0, 0, 0],
        [76, 118, 255],
        [255, 57, 75],
        [250, 77, 233],
        [84, 237, 67],
        [67, 231, 237],
        [245, 235, 72],
        [224, 239, 235],
    ];
    for (let ink = 0; ink < 8; ink++) {
        operations.draw(context, 'lamp', { x: 0, y: 0, w: 8, h: 8 }, 64 | ink);
        assert.deepEqual(writes.at(-1)!.slice(0, 4), [...colors[ink], 255]);
        assert.equal(writes.at(-1)![7], 128, 'Semi-transparent source edges keep their alpha');
    }
});

test('six-column atlas cells retain mine and all four source lamp silhouettes', () => {
    const { image, document, context, draws } = fixture();
    const operations = createRemasteredOperations(document, image);
    for (const [name, x, y] of [
        ['beam', 256, 128],
        ['lamp', 512, 128],
        ['impact', 128, 384],
        ['mine', 256, 384],
        ['lampCeiling', 384, 384],
        ['lampPanel', 512, 384],
        ['lampWide', 640, 384],
    ] as const) {
        operations.draw(context, name, { x: 1, y: 2, w: 8, h: 8 });
        assert.deepEqual(draws.at(-1), [image, x, y, 128, 128, 1, 2, 8, 8]);
    }
});

test('the art factory draws the operation barrel inside the original recoil clip', () => {
    const { document, images, context, draws, clips } = fixture();
    const art = createRemasteredArt(document, images);
    art.drawTurretBarrel(context, { x: 20, y: 30, w: 48, h: 40 }, 7);
    assert.deepEqual(clips, [[20, 38, 16, 8]]);
    assert.deepEqual(draws, [[images.operations, 512, 0, 128, 128, 27, 38, 16, 8]]);
});

test('ship exhaust preserves painted heat colors at both exact outlets and clock phases', () => {
    const { document, images, context, draws, surfaces, writes, translations, scales } = fixture();
    const art = createRemasteredArt(document, images);
    art.drawShipEngines(context, { x: 10, y: 20, w: 88, h: 64 }, 0, 0);
    assert.deepEqual(translations, [[10, 20]]);
    assert.deepEqual(scales, [[1, 1]]);
    assert.equal(surfaces.length, 0, 'Fire keeps its painted white/yellow/orange colors');
    assert.deepEqual(draws[0], [images.operations, 640, 0, 128, 128, 8.859375, 54.25, 6, 11.6]);
    assert.deepEqual(draws[1], [
        images.operations,
        640,
        0,
        128,
        128,
        73.140625,
        54.25,
        6,
        11.779254688005786,
    ]);
    assert.deepEqual(writes, [], 'Thermal detail must not pass through a monochrome tint');
    art.reset();
    assert.ok(surfaces.every((surface) => surface.width === 0 && surface.height === 0));
});
