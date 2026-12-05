import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { World } from '../../src/types/game.ts';
import type { Graphics } from '../../src/types/graphics.ts';
import type { RemasteredArt } from '../../src/view/remastered-art.ts';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkRemasteredExhaust(browser: Browser, name: string) {
    const page = await browser.newPage();
    await serveReferenceModules(page);
    await page.route('https://mc.yandex.ru/**', (route) =>
        route.fulfill({ status: 204, body: '' }),
    );
    try {
        await page.goto('http://127.0.0.1:8091/');
        const samples = await page.evaluate(async () => {
            const [
                scene,
                { getRemasteredLayout },
                { createState },
                { createRemasteredArt },
                { loadRemasteredArtwork },
                { createRemasteredLayerCache },
                world,
                graphics,
            ] = await Promise.all([
                import(new URL('./view/remastered-scene.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-scene.ts')
                >,
                import(new URL('./view/remastered-layout.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-layout.ts')
                >,
                import(new URL('./model/state.js', document.baseURI).href) as Promise<
                    typeof import('../../src/model/state.ts')
                >,
                import(new URL('./view/remastered-art.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-art.ts')
                >,
                import(
                    new URL('./services/remastered-artwork.js', document.baseURI).href
                ) as Promise<typeof import('../../src/services/remastered-artwork.ts')>,
                import(new URL('./view/remastered-cache.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-cache.ts')
                >,
                fetch('./data/world.json').then((r) => r.json() as Promise<World>),
                fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                    (r) => r.json() as Promise<Graphics>,
                ),
            ]);
            const artwork = await loadRemasteredArtwork(document);
            if (!artwork) throw Error('Ship atlas must decode');
            const art = createRemasteredArt(document, artwork);
            // Ten saved laser placements; nozzle mouths measured in the packed
            // emitter cell at (30, 235) and (224, 235), independently of map markers.
            const lasers = [
                [35, 144],
                [39, 168],
                [41, 48],
                [50, 216],
                [62, 112],
                [68, 216],
                [92, 200],
                [110, 144],
                [114, 168],
                [116, 48],
            ];
            let laserSamples = 0;
            for (const [screenIndex, left] of lasers) {
                const state = createState(world, { screenIndex });
                state.objects = state.objects.filter((object) => object.block === 1);
                for (const scale of [2, 4] as const) {
                    for (const cached of [false, true]) {
                        const canvas = document.createElement('canvas');
                        canvas.width = 256 * scale;
                        canvas.height = 176 * scale;
                        const context = canvas.getContext('2d')!;
                        context.scale(scale, scale);
                        const cache = cached
                            ? createRemasteredLayerCache(document, scale)
                            : undefined;
                        const roots: { x: number; y: number }[] = [];
                        const drawImage = context.drawImage;
                        Object.defineProperty(context, 'drawImage', {
                            value(...args: Parameters<typeof drawImage>) {
                                if (
                                    args[0] === artwork.operations &&
                                    args[1] === 640 &&
                                    args[2] === 0
                                ) {
                                    const matrix = context.getTransform();
                                    roots.push({
                                        x:
                                            (matrix.a * (args[5] + args[7] / 2) +
                                                matrix.c * args[6] +
                                                matrix.e) /
                                            scale,
                                        y:
                                            (matrix.b * (args[5] + args[7] / 2) +
                                                matrix.d * args[6] +
                                                matrix.f) /
                                            scale,
                                    });
                                }
                                drawImage.apply(context, args);
                            },
                        });
                        for (let frame = 0; frame < 2; frame++) {
                            roots.length = 0;
                            scene.drawRemasteredScene(context, state, graphics, 417, cache, art);
                            scene.drawRemasteredForeground(context, state, 417, cache, art);
                            if (roots.length !== 2)
                                throw Error('Each laser must retain both exhausts');
                            for (const [index, root] of roots.entries()) {
                                const x = left + ((index === 0 ? 30 : 224) * 40) / 256;
                                const y = (235 * 24) / 256;
                                if (Math.abs(root.x - x) > 0.01 || Math.abs(root.y - y) > 0.01)
                                    throw Error(
                                        `Laser flame missed its nozzle on screen ${screenIndex + 1}: ${root.x},${root.y}, expected ${x},${y}`,
                                    );
                                for (let row = 23 * scale; row < 27 * scale; row++) {
                                    const pixels = context.getImageData(
                                        Math.floor((x - 0.6) * scale),
                                        row,
                                        Math.ceil(1.2 * scale),
                                        1,
                                    ).data;
                                    let attached = false;
                                    for (let offset = 0; offset < pixels.length; offset += 4) {
                                        const red = pixels[offset],
                                            green = pixels[offset + 1],
                                            blue = pixels[offset + 2];
                                        if (
                                            (green > 45 && blue > 45 && red < green * 0.85) ||
                                            (red > 120 && green > 60 && blue < green * 0.9)
                                        )
                                            attached = true;
                                    }
                                    if (!attached)
                                        throw Error(
                                            `Black gap below laser nozzle on screen ${screenIndex + 1}, row ${row / scale}`,
                                        );
                                }
                                laserSamples++;
                            }
                        }
                        if (screenIndex === 35) {
                            const native = document.createElement('canvas');
                            native.width = 12;
                            native.height = 24;
                            const paint = native.getContext('2d')!;
                            function flame(time: number, x: number) {
                                scene.drawRemasteredScene(
                                    context,
                                    state,
                                    graphics,
                                    time,
                                    cache,
                                    art,
                                );
                                scene.drawRemasteredForeground(context, state, time, cache, art);
                                paint.drawImage(
                                    canvas,
                                    (x - 6) * scale,
                                    22 * scale,
                                    12 * scale,
                                    24 * scale,
                                    0,
                                    0,
                                    12,
                                    24,
                                );
                                return paint.getImageData(0, 0, 12, 24).data;
                            }
                            for (const x of [148.6875, 179]) {
                                for (const time of [0, 137, 433, 901]) {
                                    const before = flame(time, x);
                                    const after = flame(time + 100, x);
                                    let visible = 0,
                                        changing = 0;
                                    for (let offset = 0; offset < before.length; offset += 4) {
                                        const a = Math.max(
                                            before[offset],
                                            before[offset + 1],
                                            before[offset + 2],
                                        );
                                        const b = Math.max(
                                            after[offset],
                                            after[offset + 1],
                                            after[offset + 2],
                                        );
                                        if (Math.max(a, b) < 40) continue;
                                        visible++;
                                        // Brightness flicker alone must not pass as flowing fire.
                                        if (
                                            Math.min(a, b) < 20 ||
                                            [0, 1, 2].some(
                                                (channel) =>
                                                    Math.abs(
                                                        before[offset + channel] / a -
                                                            after[offset + channel] / b,
                                                    ) > 0.12,
                                            )
                                        )
                                            changing++;
                                    }
                                    if (changing < 8 || changing < visible * 0.2)
                                        throw Error(
                                            `Laser flame stays frozen beneath brightness flicker: ${changing}/${visible}, time ${time}, scale ${scale}`,
                                        );
                                    const frozen = flame(time + 100, x);
                                    if (!after.every((value, index) => value === frozen[index]))
                                        throw Error('Paused laser flame must remain identical');
                                }
                            }
                        }
                        cache?.reset();
                    }
                }
            }
            // Inspect final rendered pixels: a single ink erases the authored
            // white core and warm folds even when the nozzle geometry is right.
            for (const scale of [2, 4]) {
                const probe = document.createElement('canvas');
                probe.width = 88 * scale;
                probe.height = 80 * scale;
                const paint = probe.getContext('2d')!;
                paint.scale(scale, scale);
                art.drawShipEngines(paint, { x: 0, y: 0, w: 88, h: 64 }, 417, 0);
                for (const [x, y] of [
                    [(34.5 * 88) / 256, (217 * 64) / 256],
                    [(221.5 * 88) / 256, (217 * 64) / 256],
                ]) {
                    const pixels = paint.getImageData(
                        Math.floor((x - 3) * scale),
                        Math.floor(y * scale),
                        6 * scale,
                        14 * scale,
                    ).data;
                    let whiteCore = 0,
                        warmFolds = 0;
                    for (let offset = 0; offset < pixels.length; offset += 4) {
                        if (pixels[offset + 3] < 128) continue;
                        const red = pixels[offset],
                            green = pixels[offset + 1],
                            blue = pixels[offset + 2];
                        if (red > 190 && green > 180 && blue > 150) whiteCore++;
                        if (red > 150 && green > 70 && red > green * 1.1 && green > blue * 1.5)
                            warmFolds++;
                    }
                    if (whiteCore < scale || warmFolds < scale)
                        throw Error(
                            `Exhaust lost its white core or yellow/orange folds at ${scale}x: ${whiteCore}/${warmFolds}`,
                        );
                }
            }
            let count = 0;
            for (let screenIndex = 0; screenIndex < 125; screenIndex++) {
                const state = createState(world, { screenIndex });
                const ships = getRemasteredLayout(state).filter((item) => item.block === 2);
                if (!ships.length) continue;
                for (const scale of [2, 4]) {
                    for (const textured of [false, true]) {
                        const canvas = document.createElement('canvas');
                        canvas.width = 256 * scale;
                        canvas.height = 192 * scale;
                        const c = canvas.getContext('2d')!;
                        c.scale(scale, scale);
                        const roots: { x: number; y: number }[] = [];
                        let observingEngines = false;
                        const engineArt: RemasteredArt = {
                            ...art,
                            drawShipEngines(context, area, time, phase) {
                                observingEngines = context === c;
                                try {
                                    art.drawShipEngines(context, area, time, phase);
                                } finally {
                                    observingEngines = false;
                                }
                            },
                        };
                        function recordRoot(x: number, y: number) {
                            const transform = c.getTransform();
                            const root = {
                                x: (transform.a * x + transform.c * y + transform.e) / scale,
                                y: (transform.b * x + transform.d * y + transform.f) / scale,
                            };
                            roots.push(root);
                            if (!textured) return;
                            // Inspect the assembled hull before the flame is drawn.
                            // Atlas-only anchors miss the original right-cell clip.
                            const metal = c.getImageData(
                                Math.floor((root.x - 0.4) * scale),
                                Math.floor((root.y - 2) * scale),
                                scale,
                                scale * 2,
                            ).data;
                            let attached = false;
                            for (let pixel = 0; pixel < metal.length; pixel += 4)
                                if (
                                    metal[pixel + 1] >= 60 &&
                                    metal[pixel + 2] >= 60 &&
                                    metal[pixel] <= metal[pixel + 1] * 0.75
                                )
                                    attached = true;
                            if (!attached)
                                throw Error(
                                    `Flame is detached from the visible cyan nozzle: screen ${screenIndex + 1}, root ${root.x},${root.y}`,
                                );
                        }
                        const gradient = c.createRadialGradient.bind(c);
                        c.createRadialGradient = function (x0, y0, r0, x1, y1, r1) {
                            if (!textured && r0 === 0.5 && r1 === 7) recordRoot(x0, y0 - 4);
                            return gradient(x0, y0, r0, x1, y1, r1);
                        };
                        const drawImage = c.drawImage.bind(c);
                        c.drawImage = function (
                            image,
                            a,
                            b,
                            width?,
                            height?,
                            dx?,
                            dy?,
                            destinationWidth?,
                            destinationHeight?,
                        ) {
                            if (
                                typeof width === 'number' &&
                                typeof height === 'number' &&
                                typeof dx === 'number' &&
                                typeof dy === 'number' &&
                                typeof destinationWidth === 'number' &&
                                typeof destinationHeight === 'number'
                            ) {
                                if (observingEngines) recordRoot(dx + destinationWidth / 2, dy);
                                drawImage(
                                    image,
                                    a,
                                    b,
                                    width,
                                    height,
                                    dx,
                                    dy,
                                    destinationWidth,
                                    destinationHeight,
                                );
                            } else if (typeof width === 'number' && typeof height === 'number') {
                                if (observingEngines) recordRoot(a + width / 2, b);
                                drawImage(image, a, b, width, height);
                            } else {
                                if (observingEngines)
                                    throw Error('Ship exhaust must draw a bounded texture quad');
                                drawImage(image, a, b);
                            }
                        };
                        for (const time of [0, 417, 1900]) {
                            roots.length = 0;
                            scene.drawRemasteredScene(
                                c,
                                state,
                                graphics,
                                time,
                                undefined,
                                textured ? engineArt : undefined,
                            );
                            if (roots.length !== ships.length * 2)
                                throw Error('Each ship must emit exactly two plumes');
                            ships.forEach((ship, index) => {
                                // Mouth centers measured in the current packed
                                // 256px ship cell, independently of the emitter.
                                const expected = textured
                                    ? [
                                          [
                                              ship.x + (ship.w * 34.5) / 256,
                                              ship.y + (ship.h * 217) / 256,
                                          ],
                                          [
                                              ship.x + (ship.w * 221.5) / 256,
                                              ship.y + (ship.h * 217) / 256,
                                          ],
                                      ]
                                    : [
                                          [ship.x + 12.6, ship.y + 55.55],
                                          [ship.x + 75.4, ship.y + 55.55],
                                      ];
                                expected.forEach(([x, y], nozzle) => {
                                    const root = roots[index * 2 + nozzle];
                                    if (Math.hypot(root.x - x, root.y - y) > 0.1)
                                        throw Error(
                                            `Screen ${screenIndex + 1}, textured ${textured}: nozzle ${nozzle + 1} at ${root.x},${root.y}, expected ${x},${y}`,
                                        );
                                    if (textured) {
                                        // A continuous bright core must leave the
                                        // lower rim: coordinate-only checks missed
                                        // the visible black gap after repacking.
                                        for (const offset of [1, 1.5, 2]) {
                                            const core = c.getImageData(
                                                Math.floor((x - 0.5) * scale),
                                                Math.floor((y + offset) * scale),
                                                scale,
                                                1,
                                            ).data;
                                            let burning = false;
                                            for (let pixel = 0; pixel < core.length; pixel += 4)
                                                if (
                                                    core[pixel] > 150 &&
                                                    core[pixel + 1] > 70 &&
                                                    core[pixel] > core[pixel + 2] * 1.2
                                                )
                                                    burning = true;
                                            if (!burning)
                                                throw Error(
                                                    `Black gap below nozzle ${nozzle + 1} on screen ${screenIndex + 1} at ${scale}x`,
                                                );
                                        }
                                    }
                                    count++;
                                });
                            });
                        }
                    }
                }
            }
            return { ships: count, lasers: laserSamples };
        });
        assert.ok(samples.ships >= 24, 'Ship fixtures must be exercised');
        assert.equal(
            samples.lasers,
            160,
            'Both laser nozzles, scales and cold/warm caches must be checked',
        );
        console.log(
            `${name}: ${samples.ships} ship and ${samples.lasers} laser nozzle attachments matched the saved artwork`,
        );
    } finally {
        await page.close();
    }
}
