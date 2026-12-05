import assert from 'node:assert/strict';
import test from 'node:test';
import {
    createRemasteredObjects,
    OBJECT_BLOCKS,
    OBJECT_CELLS,
} from '../../src/view/remastered-objects.ts';

// Independent original-source inventory: mine 12 and moving pump 22 use the
// operations atlas; 39 is an invisible map command, never a scenery bitmap.
const STATIC_BLOCKS = [
    0, 1, 2, 3, 4, 5, 6, 7, 10, 11, 13, 14, 15, 16, 17, 19, 20, 21, 23, 24, 25, 26, 27, 28, 29, 30,
    31, 32, 33, 34, 35, 36, 37, 38, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55,
    58, 59, 60, 61,
];

function fixture(pixels = [255, 120, 60, 255, 255, 255, 255, 128]) {
    const image = {} as HTMLImageElement;
    const draws: unknown[][] = [];
    const translations: number[][] = [];
    const scales: number[][] = [];
    const surfaces: { width: number; height: number }[] = [];
    const writes: number[][] = [];
    const document = {
        createElement() {
            const canvas = {
                width: 0,
                height: 0,
                getContext() {
                    return {
                        drawImage() {},
                        fillRect() {},
                        getImageData() {
                            const data = new Uint8ClampedArray(256 * 256 * 4);
                            data.set(pixels);
                            return { data };
                        },
                        putImageData(imageData: { data: Uint8ClampedArray }) {
                            writes.push([...imageData.data.slice(0, pixels.length)]);
                        },
                    };
                },
            };
            surfaces.push(canvas);
            return canvas;
        },
    } as unknown as Document;
    const context = {
        drawImage(...args: unknown[]) {
            draws.push(args);
        },
        save() {},
        restore() {},
        beginPath() {},
        rect() {},
        clip() {},
        translate(...args: number[]) {
            translations.push(args);
        },
        scale(...args: number[]) {
            scales.push(args);
        },
    } as unknown as CanvasRenderingContext2D;
    return { image, document, context, draws, translations, scales, surfaces, writes };
}

test('all original visible static blocks resolve to 35 shared bitmap families', () => {
    assert.deepEqual(
        Object.keys(OBJECT_BLOCKS)
            .map(Number)
            .sort((a, b) => a - b),
        STATIC_BLOCKS,
    );
    assert.equal(Object.keys(OBJECT_CELLS).length, 35);
    assert.deepEqual(
        Object.values(OBJECT_CELLS).sort((a, b) => a - b),
        Array.from({ length: 35 }, (_, index) => index),
    );
    for (const block of STATIC_BLOCKS)
        assert.ok(
            OBJECT_BLOCKS[block] in OBJECT_CELLS,
            `Source block ${block} lacks bitmap family`,
        );
    for (const [left, right, family] of [
        [3, 37, 'planet'],
        [4, 35, 'planet'],
        [30, 36, 'planet'],
        [19, 20, 'supply'],
        [24, 27, 'rockColumn'],
        [23, 38, 'grillePlatform'],
        [52, 54, 'circuitPlatform'],
        [10, 60, 'crystalBed'],
        [14, 61, 'crystalBed'],
        [47, 50, 'barrel'],
        [33, 55, 'yellowEdging'],
        [48, 49, 'diagonalRail'],
    ] as const) {
        assert.equal(OBJECT_BLOCKS[left], family);
        assert.equal(OBJECT_BLOCKS[right], family);
    }
});

test('the complete source dispatcher draws saved images without procedural drawing methods', () => {
    const { image, document, context, draws } = fixture();
    const objects = createRemasteredObjects(document, image);
    for (const block of STATIC_BLOCKS) {
        draws.length = 0;
        assert.equal(
            objects.drawBlock(context, block, { x: 20, y: 30, w: 64, h: 48 }),
            true,
            `Block ${block} fell back to a procedural prop`,
        );
        assert.ok(draws.length > 0, `Block ${block} did not draw an image`);
    }
    for (const block of [12, 22, 39, -1, 999]) {
        draws.length = 0;
        assert.equal(objects.drawBlock(context, block, { x: 0, y: 0, w: 16, h: 8 }), false);
        assert.equal(
            draws.length,
            0,
            'Operational or invisible blocks must not invent a static duplicate',
        );
    }
});

test('a single object sprite preserves its caller-owned rectangle and atlas cell', () => {
    const { image, document, context, draws, surfaces } = fixture();
    const objects = createRemasteredObjects(document, image);
    objects.draw(context, 'ship', { x: 10, y: 20, w: 88, h: 64 });
    assert.deepEqual(draws, [[image, 513, 36, 253, 184, 10, 20, 88, 64]]);
    assert.equal(surfaces.length, 0, 'Untinted masters must retain their painted material colors');
});

test('every object family scales uniformly even inside a differently shaped destination', () => {
    const { image, document, context, draws } = fixture();
    const objects = createRemasteredObjects(document, image);
    for (const name of Object.keys(OBJECT_CELLS) as (keyof typeof OBJECT_CELLS)[]) {
        for (const [w, h] of [
            [96, 96],
            [80, 48],
            [24, 72],
        ]) {
            draws.length = 0;
            objects.draw(context, name, { x: 10, y: 20, w, h });
            const [, , , sw, sh, dx, dy, dw, dh] = draws[0] as [
                HTMLImageElement,
                number,
                number,
                number,
                number,
                number,
                number,
                number,
                number,
            ];
            assert.ok(Math.abs(dw / sw - dh / sh) < 1e-10, `${name} changes proportions`);
            assert.ok(
                dx >= 10 && dy >= 20 && dx + dw <= 10 + w + 1e-10 && dy + dh <= 20 + h + 1e-10,
            );
        }
    }
});

test('barrel stacks and short edging reuse native segments without stretching them', () => {
    const { image, document, context, draws } = fixture();
    const objects = createRemasteredObjects(document, image);
    objects.drawBlock(context, 50, { x: 10, y: 20, w: 24, h: 128 });
    assert.deepEqual(
        draws.map((args) => args.slice(-4)),
        [
            [10, 20, 24, 32],
            [10, 52, 24, 32],
            [10, 84, 24, 32],
            [10, 116, 24, 32],
        ],
    );
    draws.length = 0;
    objects.drawBlock(context, 33, { x: 0, y: 144, w: 256, h: 8 });
    assert.deepEqual(
        draws.map((args) => args.slice(-4)),
        Array.from({ length: 8 }, (_, index) => [index * 32, 144, 32, 8]),
    );
    draws.length = 0;
    objects.drawBlock(context, 55, { x: 16, y: 24, w: 32, h: 8 });
    assert.deepEqual(
        draws.map((args) => args.slice(-4)),
        [[16, 24, 32, 8]],
    );
});

test('opposite diagonal rails share a source cell and mirror only display geometry', () => {
    const { image, document, context, draws, translations, scales } = fixture();
    const objects = createRemasteredObjects(document, image);
    objects.drawBlock(context, 48, { x: 10, y: 20, w: 24, h: 24 });
    const source = draws[0].slice(0, 5);
    assert.equal(
        scales.some(([x]) => x < 0),
        false,
    );
    draws.length = translations.length = scales.length = 0;
    objects.drawBlock(context, 49, { x: 10, y: 20, w: 24, h: 24 });
    assert.deepEqual(draws[0].slice(0, 5), source);
    assert.ok(scales.some(([x, y]) => x === -1 && y === 1));
    assert.ok(translations.some(([x, y]) => x === 34 && y === 20));
});

test('source hue variants share bounded cached surfaces and release them on reset', () => {
    const { image, document, context, draws, surfaces } = fixture();
    const objects = createRemasteredObjects(document, image);
    const area = { x: 0, y: 0, w: 32, h: 32 };
    objects.draw(context, 'planet', area, 66);
    objects.draw(context, 'planet', area, 66);
    assert.equal(draws[0][0], draws[1][0]);
    assert.equal(surfaces.length, 1, 'Repeated source inks reuse their decoded tint');
    objects.draw(context, 'planet', area, 68);
    assert.equal(surfaces.length, 2);
    objects.reset();
    assert.ok(surfaces.every((surface) => surface.width === 0 && surface.height === 0));
});

test('green crystal beds swap the source red and green channels without flattening white highlights', () => {
    const { image, document, context, writes } = fixture();
    const objects = createRemasteredObjects(document, image);
    objects.drawBlock(context, 60, { x: 0, y: 0, w: 256, h: 24 });
    assert.equal(writes.length, 1);
    assert.deepEqual(writes[0], [120, 255, 60, 255, 255, 255, 255, 128]);
    objects.drawBlock(context, 61, { x: 0, y: 0, w: 256, h: 24 });
    assert.equal(
        writes.length,
        1,
        'Shared green crystal variants reuse the same transformed master',
    );
});

test('white supply, rock and grille variants preserve painted shadows, highlights and alpha', () => {
    for (const block of [19, 24, 38]) {
        const { image, document, context, writes } = fixture([
            255, 120, 60, 255, 255, 255, 255, 128, 80, 25, 10, 200,
        ]);
        const objects = createRemasteredObjects(document, image);
        objects.drawBlock(context, block, { x: 0, y: 0, w: 32, h: 32 });
        assert.deepEqual(
            writes,
            [[255, 255, 255, 255, 255, 255, 255, 128, 80, 80, 80, 200]],
            `Source white variant ${block} flattened painted shading or changed alpha`,
        );
    }
});
