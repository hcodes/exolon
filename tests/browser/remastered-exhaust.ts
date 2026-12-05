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
                fetch('./data/world.json').then((r) => r.json() as Promise<World>),
                fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                    (r) => r.json() as Promise<Graphics>,
                ),
            ]);
            const artwork = await loadRemasteredArtwork(document);
            if (!artwork) throw Error('Ship atlas must decode');
            const art = createRemasteredArt(document, artwork);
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
            return count;
        });
        assert.ok(samples >= 24, 'Ship fixtures must be exercised');
        console.log(
            `${name}: ${samples} ship nozzle attachments matched the saved artwork and procedural hull`,
        );
    } finally {
        await page.close();
    }
}
