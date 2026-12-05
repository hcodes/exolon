import test from 'node:test';
import assert from 'node:assert/strict';
import {
    loadRemasteredArtwork,
    loadRemasteredSpaceArtwork,
} from '../../src/services/remastered-artwork.ts';
import { createRemasteredArt } from '../../src/view/remastered-art.ts';
import type { RemasteredArtwork } from '../../src/types/graphics.ts';

function imageDocument(
    outcomes: Record<string, readonly [number, number] | null> = {},
    held: ReadonlySet<string> = new Set(),
) {
    const requests: string[] = [];
    const finish = new Map<string, () => void>();
    const composites: { name: string; operation: string }[] = [];
    const document = {
        createElement(tag: string) {
            if (tag === 'canvas')
                return {
                    width: 0,
                    height: 0,
                    getContext() {
                        return {
                            globalCompositeOperation: 'source-over',
                            drawImage(
                                this: { globalCompositeOperation: string },
                                image: { name: string },
                            ) {
                                composites.push({
                                    name: image.name,
                                    operation: this.globalCompositeOperation,
                                });
                            },
                        };
                    },
                };
            assert.equal(tag, 'img');
            const image = {
                name: '',
                naturalWidth: 0,
                naturalHeight: 0,
                onload: null as (() => void) | null,
                onerror: null as (() => void) | null,
                set src(value: string) {
                    requests.push(value);
                    const name = value.split('/').pop()!.split('?')[0];
                    image.name = name;
                    const dimensions = Object.hasOwn(outcomes, name)
                        ? outcomes[name]
                        : /^(solar-system|moon)(\.jpg|-alpha\.png)$/.test(name)
                          ? null
                          : name === 'objects.png'
                            ? [1536, 1536]
                            : name === 'space.jpg'
                              ? [1536, 3168]
                              : name === 'space-extra.jpg'
                                ? [1536, 2640]
                                : name === 'space-planets.jpg'
                                  ? [1536, 2640]
                                  : name === 'space-phenomena.jpg'
                                    ? [1536, 3168]
                                    : name === 'banner.jpg'
                                      ? [640, 480]
                                      : name === 'enemies.png'
                                        ? [640, 64]
                                        : name === 'operations.png'
                                          ? [768, 512]
                                          : [1536, 2048];
                    function finishImage() {
                        if (dimensions) {
                            [image.naturalWidth, image.naturalHeight] = dimensions;
                            image.onload?.();
                        } else image.onerror?.();
                    }
                    if (held.has(name)) finish.set(name, finishImage);
                    else queueMicrotask(finishImage);
                },
            };
            return image;
        },
    } as unknown as Document;
    return { document, requests, finish, composites };
}

test('Remastered decodes one shared object atlas alongside hero, enemies and operations', async () => {
    const { document, requests } = imageDocument();
    const artwork = await loadRemasteredArtwork(document);
    assert.ok(artwork);
    assert.ok(Reflect.get(artwork, 'objects'));
    assert.equal(requests.length, 5);
    assert.ok(Reflect.get(artwork, 'title'));
    assert.ok(requests.includes('./assets/images/remastered/previews/banner.jpg'));
    assert.ok(requests.includes('./assets/images/remastered/art/objects.png'));
    assert.ok(requests.includes('./assets/images/remastered/art/enemies.png'));
    assert.ok(Reflect.get(artwork, 'enemies'));
    assert.ok(requests.includes('./assets/images/remastered/art/operations.png'));
    assert.ok(Reflect.get(artwork, 'operations'));
});

test('missing or malformed title artwork keeps the complete Remastered sprite set', async () => {
    for (const dimensions of [null, [1, 1], [640, 479]] as const) {
        const { document } = imageDocument({ 'banner.jpg': dimensions });
        const artwork = await loadRemasteredArtwork(document);
        assert.ok(artwork?.objects && artwork.hero && artwork.enemies && artwork.operations);
        assert.equal(Reflect.get(artwork, 'title'), undefined);
    }
});

test('Remastered requires the expanded hero atlas and rejects the previous height', async () => {
    const valid = imageDocument({ 'hero.png': [1536, 2048] });
    const artwork = await loadRemasteredArtwork(valid.document);
    assert.ok(artwork, 'The expanded hero atlas must install with the complete sprite set');
    assert.equal(artwork.hero.naturalHeight, 2048);
    for (const dimensions of [
        [1536, 1024],
        [1536, 2047],
        [1535, 2048],
    ] as const) {
        const invalid = imageDocument({ 'hero.png': dimensions });
        assert.equal(await loadRemasteredArtwork(invalid.document), null);
    }
});

test('missing or malformed operations reject the incomplete Remastered atlas set', async () => {
    for (const dimensions of [null, [1, 1], [768, 511], [767, 512], [640, 512]] as const) {
        const { document } = imageDocument({ 'operations.png': dimensions });
        assert.equal(await loadRemasteredArtwork(document), null);
    }
});

test('missing or malformed enemies reject the incomplete Remastered atlas set', async () => {
    for (const dimensions of [null, [1, 1], [640, 63], [639, 64]] as const) {
        const { document } = imageDocument({ 'enemies.png': dimensions });
        assert.equal(await loadRemasteredArtwork(document), null);
    }
});

const spacePages = [
    ['space.jpg', 'space'],
    ['space-extra.jpg', 'spaceExtra'],
    ['space-planets.jpg', 'spacePlanets'],
    ['space-phenomena.jpg', 'spacePhenomena'],
] as const;

test('Remastered loads four independently optional space pages', async () => {
    const { document, requests } = imageDocument();
    const sprites = await loadRemasteredArtwork(document);
    assert.ok(sprites);
    const artwork = await loadRemasteredSpaceArtwork(document, sprites);
    assert.ok(artwork);
    for (const [file, key] of spacePages) {
        assert.ok(artwork[key]);
        assert.ok(requests.includes(`./assets/images/remastered/art/${file}`));
    }
});

const orders: number[][] = [];
for (const a of [0, 1, 2, 3])
    for (const b of [0, 1, 2, 3])
        for (const c of [0, 1, 2, 3])
            for (const d of [0, 1, 2, 3])
                if (new Set([a, b, c, d]).size === 4) orders.push([a, b, c, d]);
for (const order of orders) {
    test(`space pages publish independently in order ${order.join(',')}`, async () => {
        const { document, finish } = imageDocument({}, new Set(spacePages.map(([file]) => file)));
        const sprites = await loadRemasteredArtwork(document);
        assert.ok(sprites);
        const updates: RemasteredArtwork[] = [];
        const pending = loadRemasteredSpaceArtwork(document, sprites, (data) => updates.push(data));
        for (const [step, page] of order.entries()) {
            finish.get(spacePages[page][0])!();
            await new Promise<void>(setImmediate);
            assert.equal(updates.length, step + 1);
            for (const [snapshot, update] of updates.entries())
                for (const [index, [, key]] of spacePages.entries())
                    assert.equal(
                        Boolean(update[key]),
                        order.slice(0, snapshot + 1).includes(index),
                        'Published snapshots are not mutated',
                    );
        }
        const complete = await pending;
        assert.ok(
            complete?.space &&
                complete.spaceExtra &&
                complete.spacePlanets &&
                complete.spacePhenomena,
        );
    });
}

for (const [file, key] of spacePages) {
    test(`missing or malformed ${file} preserves the other pages and required sprites`, async () => {
        for (const dimensions of [
            null,
            [1, 1],
            [768, 1584],
            [1536, 1583],
            [1536, 1585],
            [1536, 1584],
            [1536, 1056],
            ...(file === 'space-phenomena.jpg' ? ([[1536, 2112]] as const) : []),
        ] as const) {
            const { document } = imageDocument({ [file]: dimensions });
            const sprites = await loadRemasteredArtwork(document);
            assert.ok(sprites?.objects);
            const artwork = await loadRemasteredSpaceArtwork(document, sprites);
            assert.ok(artwork);
            assert.equal(artwork.objects, sprites.objects);
            for (const [, otherKey] of spacePages)
                assert.equal(Boolean(artwork[otherKey]), key !== otherKey);
        }
    });
}

test('all missing space pages keep the original sky', async () => {
    const { document } = imageDocument(
        Object.fromEntries(spacePages.map(([file]) => [file, null])),
    );
    const sprites = await loadRemasteredArtwork(document);
    assert.ok(sprites);
    assert.equal(await loadRemasteredSpaceArtwork(document, sprites), null);
});

test('space artwork chooses the reassigned scenes and correct atlas pages at full size', () => {
    const { context, calls, images } = drawingFixture();
    const base = {} as HTMLImageElement;
    const extra = {} as HTMLImageElement;
    const planets = {} as HTMLImageElement;
    const next = {} as HTMLImageElement;
    const art = createRemasteredArt({} as Document, {
        ...images,
        space: base,
        spaceExtra: extra,
        spacePlanets: planets,
        spacePhenomena: next,
    });
    for (const [screen, image, x, y] of [
        [1, base, 0, 0],
        [10, base, 768, 0],
        [51, base, 0, 528],
        [9, base, 768, 528],
        [101, base, 0, 1056],
        [2, base, 768, 1056],
        [3, base, 0, 1584],
        [4, base, 768, 1584],
        [12, base, 0, 2112],
        [6, base, 768, 2112],
        [7, base, 0, 2640],
        [5, base, 768, 2640],
        [8, extra, 0, 0],
        [11, extra, 768, 0],
        [26, extra, 0, 528],
        [76, extra, 768, 528],
        [13, extra, 0, 1056],
        [14, extra, 768, 1056],
        [15, extra, 0, 1584],
        [16, extra, 768, 1584],
        [17, extra, 0, 2112],
        [18, planets, 0, 0],
        [19, planets, 768, 0],
        [41, planets, 0, 528],
        [46, planets, 768, 528],
        [22, planets, 0, 1056],
        [23, planets, 768, 1056],
        [24, planets, 0, 1584],
        [25, planets, 768, 1584],
        [27, planets, 0, 2112],
        [28, planets, 768, 2112],
        [29, next, 0, 0],
        [30, next, 768, 0],
        [31, next, 0, 528],
        [32, next, 768, 528],
        [33, next, 0, 1056],
        [34, next, 768, 1056],
        [35, next, 0, 1584],
        [36, next, 768, 1584],
        [37, next, 0, 2112],
        [38, next, 768, 2112],
        [39, next, 0, 2640],
    ] as const) {
        assert.equal(art.drawSpace(context, screen - 1), true);
        assert.deepEqual(calls.at(-1), [image, x, y, 768, 528, 0, 0, 256, 176]);
    }
    for (const index of [
        -25,
        -1,
        0.5,
        1.5,
        19,
        20,
        39,
        49,
        51,
        74,
        76,
        99,
        101,
        124,
        125,
        NaN,
        Infinity,
    ])
        assert.equal(art.drawSpace(context, index), false);
    assert.equal(calls.length, 42);
    assert.equal(drawingFixture().art.drawSpace(context, 0), false);
});

test('a missing page only disables its own assigned screens', () => {
    const { context, images } = drawingFixture();
    const image = {} as HTMLImageElement;
    for (const [, missing] of spacePages) {
        const artwork = {
            ...images,
            space: image,
            spaceExtra: image,
            spacePlanets: image,
            spacePhenomena: image,
            [missing]: undefined,
        };
        const art = createRemasteredArt({} as Document, artwork);
        for (const [screen, key] of [
            [1, 'space'],
            [5, 'space'],
            [8, 'spaceExtra'],
            [13, 'spaceExtra'],
            [17, 'spaceExtra'],
            [26, 'spaceExtra'],
            [18, 'spacePlanets'],
            [19, 'spacePlanets'],
            [41, 'spacePlanets'],
            [46, 'spacePlanets'],
            [22, 'spacePlanets'],
            [23, 'spacePlanets'],
            [24, 'spacePlanets'],
            [25, 'spacePlanets'],
            [27, 'spacePlanets'],
            [28, 'spacePlanets'],
            [29, 'spacePhenomena'],
            [30, 'spacePhenomena'],
            [31, 'spacePhenomena'],
            [32, 'spacePhenomena'],
            [33, 'spacePhenomena'],
            [34, 'spacePhenomena'],
            [35, 'spacePhenomena'],
            [36, 'spacePhenomena'],
            [37, 'spacePhenomena'],
            [38, 'spacePhenomena'],
            [39, 'spacePhenomena'],
        ] as const)
            assert.equal(art.drawSpace(context, screen - 1), key !== missing);
    }
});

test('missing or malformed objects reject the incomplete Remastered atlas set', async () => {
    for (const dimensions of [null, [1, 1], [1536, 1535], [1535, 1536]] as const) {
        const { document } = imageDocument({ 'objects.png': dimensions });
        const artwork = await loadRemasteredArtwork(document);
        assert.equal(artwork, null, 'Every atlas is required for one consistent sprite set');
    }
});

test('missing required artwork returns no drawable atlas set', async () => {
    const { document } = imageDocument({ 'hero.png': null });
    assert.equal(await loadRemasteredArtwork(document), null);
});

function drawingFixture() {
    const images: RemasteredArtwork = {
        objects: {} as HTMLImageElement,
        hero: {} as HTMLImageElement,
        enemies: {} as HTMLImageElement,
        operations: {} as HTMLImageElement,
    };
    const calls: unknown[][] = [];
    const context = {
        fillRect() {},
        save() {},
        restore() {},
        beginPath() {},
        rect() {},
        clip() {},
        drawImage(...args: unknown[]) {
            calls.push(args);
        },
    } as unknown as CanvasRenderingContext2D;
    return { art: createRemasteredArt({} as Document, images), context, calls, images };
}

test('Remastered title starts at the soldier face and later reaches the green weapon', () => {
    const { context, calls, images } = drawingFixture();
    images.title = { naturalWidth: 640, naturalHeight: 480 } as HTMLImageElement;
    const art = createRemasteredArt({} as Document, images);
    function imageY(sourceY: number, time: number) {
        assert.equal(art.drawTitle(context, time, 0), true);
        const [, , y, , height] = calls.at(-1)! as [
            HTMLImageElement,
            number,
            number,
            number,
            number,
        ];
        return y + (sourceY * height) / 480;
    }
    // Hand-measured portrait and rifle centers in the saved 640×480 preview.
    const face = imageY(112, 0);
    const weaponAtStart = imageY(395, 0);
    const weaponLater = imageY(395, 24000);
    assert.ok(face > 3 && face < 29, 'The face starts inside the 32px letter height');
    assert.ok(weaponAtStart > 32, 'The rifle begins below the visible crop');
    assert.ok(weaponLater > 3 && weaponLater < 29, 'The slow pan later reveals the rifle');
});

test('required object artwork retains named drawing compatibility', () => {
    const { art, context, calls, images } = drawingFixture();
    const area = { x: 1, y: 2, w: 32, h: 24 };
    assert.equal(art.has('doubleLauncher'), true);
    assert.equal(art.drawFixture(context, 26, area), true);
    assert.equal(art.draw(context, 'suitChamber', area), true);
    assert.equal(art.draw(context, 'rocket', area), true);
    assert.equal(calls.length, 3);
    assert.ok(calls.every((call) => call[0] === images.objects));
});

test('all shared fixture families draw from one atlas and unknown blocks fall back', () => {
    const { art, context, calls, images } = drawingFixture();
    const area = { x: 8, y: 16, w: 48, h: 40 };
    for (const [block, w, h] of [
        [26, 32, 24],
        [31, 32, 32],
        [32, 32, 40],
        [40, 32, 40],
    ]) {
        assert.equal(art.drawFixture(context, block, { ...area, w, h }), true);
        assert.equal(calls.at(-1)![0], images.objects);
        assert.deepEqual(calls.at(-1)!.slice(-4), [8, 16, w, h]);
    }
    assert.equal(art.drawFixture(context, 999, area), false);
    assert.equal(calls.length, 4);
    for (const name of ['suitChamber', 'yellowColumn', 'crystals'] as const) {
        assert.equal(art.has(name), true);
        assert.equal(art.draw(context, name, area), true);
    }
});

test('turret and launcher masters retain their full original body placement', () => {
    const { art, context, calls } = drawingFixture();
    for (const block of [44, 45]) {
        assert.equal(art.drawFixture(context, block, { x: 20, y: 30, w: 48, h: 16 }), true);
        assert.deepEqual(calls.at(-1)!.slice(-4), [20, 30, 48, 16]);
    }
});

test('block 53 uses one shared frame sprite at the original placement bounds', () => {
    const { art, context, calls, images } = drawingFixture();
    assert.equal(art.drawFixture(context, 53, { x: 88, y: 120, w: 24, h: 40 }), true);
    assert.deepEqual(calls, [[images.objects, 819, 1280, 153, 255, 88, 120, 24, 40]]);
});

test('solar SCORE artwork is optional and publishes independently of space pages', async () => {
    const { document, finish } = imageDocument(
        { 'solar-system.jpg': [1254, 1254], 'solar-system-alpha.png': [1254, 1254] },
        new Set(['solar-system.jpg']),
    );
    const sprites = await loadRemasteredArtwork(document);
    assert.ok(sprites);
    const updates: RemasteredArtwork[] = [];
    const pending = loadRemasteredSpaceArtwork(document, sprites, (data) => updates.push(data));
    await new Promise<void>(setImmediate);
    assert.equal(updates.length, 4);
    finish.get('solar-system.jpg')!();
    const result = await pending;
    assert.ok(result?.solarSystem);
    assert.ok(updates.at(-1)?.solarSystem);
    assert.ok(result.space && result.spaceExtra && result.spacePlanets && result.spacePhenomena);
});

test('invalid solar artwork preserves the independently loaded scenery', async () => {
    for (const dimensions of [null, [1, 1], [1254, 1253], [1253, 1254]] as const) {
        const { document } = imageDocument({
            'solar-system.jpg': dimensions,
            'solar-system-alpha.png': [1254, 1254],
        });
        const sprites = await loadRemasteredArtwork(document);
        assert.ok(sprites);
        const result = await loadRemasteredSpaceArtwork(document, sprites);
        assert.ok(
            result?.space && result.spaceExtra && result.spacePlanets && result.spacePhenomena,
        );
        assert.equal(result.solarSystem, undefined);
    }
});

test('Moon artwork publishes independently after required sprites without delaying launch', async () => {
    const { document, finish } = imageDocument(
        { 'moon.jpg': [1254, 1254], 'moon-alpha.png': [1254, 1254] },
        new Set(['moon.jpg']),
    );
    const sprites = await loadRemasteredArtwork(document);
    assert.ok(sprites);
    const updates: RemasteredArtwork[] = [];
    const pending = loadRemasteredSpaceArtwork(document, sprites, (data) => updates.push(data));
    await new Promise<void>(setImmediate);
    assert.equal(updates.length, 4);
    finish.get('moon.jpg')!();
    const complete = await pending;
    assert.ok(complete?.moon);
    assert.ok(updates.at(-1)?.moon);
    assert.ok(
        complete.space && complete.spaceExtra && complete.spacePlanets && complete.spacePhenomena,
    );
});

test('missing or malformed Moon artwork keeps the other optional scenery', async () => {
    for (const dimensions of [null, [1, 1], [1254, 1253], [1253, 1254]] as const) {
        const { document } = imageDocument({
            'moon.jpg': dimensions,
            'moon-alpha.png': [1254, 1254],
        });
        const sprites = await loadRemasteredArtwork(document);
        assert.ok(sprites);
        const complete = await loadRemasteredSpaceArtwork(document, sprites);
        assert.equal(complete?.moon, undefined);
        assert.ok(
            complete?.space &&
                complete.spaceExtra &&
                complete.spacePlanets &&
                complete.spacePhenomena,
        );
    }
});

test('JPEG solar artwork waits for its valid alpha mask before publishing transparent canvases', async () => {
    for (const [name, key] of [
        ['moon', 'moon'],
        ['solar-system', 'solarSystem'],
    ] as const) {
        const { document, finish, composites } = imageDocument(
            {
                [`${name}.jpg`]: [1254, 1254],
                [`${name}-alpha.png`]: [1254, 1254],
            },
            new Set([`${name}-alpha.png`]),
        );
        const sprites = await loadRemasteredArtwork(document);
        assert.ok(sprites);
        const updates: RemasteredArtwork[] = [];
        const pending = loadRemasteredSpaceArtwork(document, sprites, (data) => updates.push(data));
        await new Promise<void>(setImmediate);
        assert.ok(updates.every((data) => !data[key]));
        finish.get(`${name}-alpha.png`)?.();
        const result = await pending;
        assert.ok(result?.[key]);
        assert.deepEqual(composites, [
            { name: `${name}.jpg`, operation: 'source-over' },
            { name: `${name}-alpha.png`, operation: 'destination-in' },
        ]);
    }
});

test('missing or malformed solar alpha masks retain procedural bodies and other scenery', async () => {
    for (const name of ['moon', 'solar-system'])
        for (const dimensions of [null, [1, 1], [1254, 1253], [1253, 1254]] as const) {
            const { document } = imageDocument({
                [`${name}.jpg`]: [1254, 1254],
                [`${name}-alpha.png`]: dimensions,
            });
            const sprites = await loadRemasteredArtwork(document);
            assert.ok(sprites);
            const result = await loadRemasteredSpaceArtwork(document, sprites);
            assert.equal(result?.[name === 'moon' ? 'moon' : 'solarSystem'], undefined);
            assert.ok(
                result?.space && result.spaceExtra && result.spacePlanets && result.spacePhenomena,
            );
        }
});
