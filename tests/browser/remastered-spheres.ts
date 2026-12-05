import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { GameState, World } from '../../src/types/game.ts';
import type { Graphics } from '../../src/types/graphics.ts';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkRemasteredSpheres(browser: Browser, name: string) {
    const page = await browser.newPage();
    await serveReferenceModules(page);
    await page.route('https://mc.yandex.ru/**', (route) =>
        route.fulfill({ status: 204, body: '' }),
    );
    try {
        await page.goto('http://127.0.0.1:8091/');
        const result = await page.evaluate(async () => {
            const [
                { createRenderer },
                { createRemasteredRenderer },
                { createRemasteredSprites },
                { createState },
                { loadRemasteredArtwork },
                { createRemasteredArt },
                scene,
                world,
                graphics,
            ] = await Promise.all([
                import(new URL('./view/renderer.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/renderer.ts')
                >,
                import(new URL('./view/remastered-renderer.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-renderer.ts')
                >,
                import(new URL('./view/remastered-sprites.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-sprites.ts')
                >,
                import(new URL('./model/state.js', document.baseURI).href) as Promise<
                    typeof import('../../src/model/state.ts')
                >,
                import(
                    new URL('./services/remastered-artwork.js', document.baseURI).href
                ) as Promise<typeof import('../../src/services/remastered-artwork.ts')>,
                import(new URL('./view/remastered-art.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-art.ts')
                >,
                import(new URL('./view/remastered-scene.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-scene.ts')
                >,
                fetch('./data/world.json').then((r) => r.json() as Promise<World>),
                fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                    (r) => r.json() as Promise<Graphics>,
                ),
            ]);
            const artwork = await loadRemasteredArtwork(document);
            if (!artwork?.objects) throw Error('All shared artwork must decode');
            const art = createRemasteredArt(document, artwork);
            const originalCanvas = document.createElement('canvas');
            const original = createRenderer(originalCanvas, graphics);
            original.setGraphicsMode('retro');
            const fixtures = [
                { screen: 3, cell: 374, block: 23 }, // Green horizontal platform.
                { screen: 3, cell: 438, block: 24 }, // White vertical support.
                { screen: 11, cell: 353, block: 25 }, // Green vertical column.
                { screen: 1, cell: 576, block: 33 }, // Yellow horizontal edging.
                { screen: 6, cell: 594, block: 34 }, // Yellow vertical column.
                { screen: 66, cell: 657, block: 54 }, // Later green horizontal panel.
            ];
            function sample(canvas: HTMLCanvasElement, cell: number) {
                const scale = canvas.width / 256;
                return canvas
                    .getContext('2d')!
                    .getImageData(
                        ((cell % 32) * 8 + 2) * scale,
                        ((cell >> 5) * 8 + 2) * scale,
                        4 * scale,
                        4 * scale,
                    ).data;
            }
            function stateFor(screen: number): GameState {
                const state = createState(world, { screenIndex: screen - 1 });
                state.player = { ...state.player, x: -128, y: -64 };
                state.objects = [];
                state.enemies = [];
                state.killer = null;
                return state;
            }
            // Generator projectiles use original ink 2 (red), independently of
            // their new shape, animation phase or the surrounding scenery.
            const spheres = createRemasteredSprites(graphics);
            const colorState = stateFor(1);
            colorState.spheres = [{ kind: 'sphere', x: 64, y: 80, dx: 1 }];
            let colorSamples = 0;
            for (const scale of [2, 4]) {
                const canvas = document.createElement('canvas');
                canvas.width = 256 * scale;
                canvas.height = 176 * scale;
                const context = canvas.getContext('2d')!;
                context.scale(scale, scale);
                for (const time of [0, 417, 1900]) {
                    context.clearRect(0, 0, 256, 176);
                    spheres.drawSpheres(context, colorState, time, art);
                    const pixels = context.getImageData(
                        130 * scale,
                        82 * scale,
                        4 * scale,
                        4 * scale,
                    ).data;
                    let red = 0,
                        green = 0,
                        blue = 0;
                    for (let index = 0; index < pixels.length; index += 4) {
                        red += pixels[index];
                        green += pixels[index + 1];
                        blue += pixels[index + 2];
                    }
                    if (red < green * 1.5 || red < blue * 1.35)
                        throw Error(
                            `Generator spheres must be red, not magenta/white: RGB totals ${red},${green},${blue}, scale ${scale}, time ${time}`,
                        );
                    colorSamples++;
                }
            }
            let originalSamples = 0;
            let remasteredSamples = 0;
            for (const fixture of fixtures) {
                const state = stateFor(fixture.screen);
                const tile = state.screen.tiles[fixture.cell];
                if (tile?.block !== fixture.block || tile.overlay !== 0)
                    throw Error('Independent source foreground fixture changed');
                const x = (fixture.cell % 32) * 8;
                const y = (fixture.cell >> 5) * 8;
                const withSphere: GameState = {
                    ...state,
                    spheres: [{ kind: 'sphere', x: x / 2, y, dx: 1 }],
                };
                original.render(state);
                const before = sample(originalCanvas, fixture.cell);
                original.render(withSphere);
                const after = sample(originalCanvas, fixture.cell);
                let toggledInk = 0;
                for (let index = 0; index < before.length; index += 4) {
                    const oldInk = Boolean(before[index] || before[index + 1] || before[index + 2]);
                    const newInk = Boolean(after[index] || after[index + 1] || after[index + 2]);
                    if (oldInk !== newInk) toggledInk++;
                }
                if (!toggledInk) throw Error(`ZX sphere did not XOR over block ${fixture.block}`);
                originalSamples++;
                for (const scale of [2, 4] as const) {
                    const canvas = document.createElement('canvas');
                    const renderer = createRemasteredRenderer(canvas, graphics, scale);
                    renderer.setArtwork(artwork);
                    renderer.render(state);
                    const empty = sample(canvas, fixture.cell);
                    renderer.render(withSphere);
                    const occupied = sample(canvas, fixture.cell);
                    let visible = 0;
                    for (let index = 0; index < empty.length; index += 4)
                        if (
                            [0, 1, 2].some(
                                (channel) =>
                                    Math.abs(empty[index + channel] - occupied[index + channel]) >
                                    20,
                            )
                        )
                            visible++;
                    if (visible < scale * scale * 4)
                        throw Error(
                            `Remastered hides generated sphere at screen ${fixture.screen}, block ${fixture.block}, scale ${scale}: ${visible} pixels`,
                        );
                    const beforeModel = JSON.stringify(withSphere);
                    renderer.render(withSphere);
                    if (JSON.stringify(withSphere) !== beforeModel)
                        throw Error('Sphere presentation mutated the model');
                    renderer.reset();
                    remasteredSamples++;
                }
            }
            // The larger 16x16 flying orb still uses the original foreground mask.
            const control = stateFor(6);
            const withEnemy: GameState = {
                ...control,
                enemies: [
                    {
                        kind: 'flying',
                        x: 70,
                        y: 140,
                        sprite: 16,
                        phase: 1,
                        trajectory: [[0, 0]],
                        trajectoryIndex: 0,
                    },
                ],
            };
            original.render(control);
            const controlBefore = sample(originalCanvas, 594);
            original.render(withEnemy);
            const controlAfter = sample(originalCanvas, 594);
            for (let index = 0; index < controlBefore.length; index += 4)
                if (
                    Boolean(
                        controlBefore[index] ||
                        controlBefore[index + 1] ||
                        controlBefore[index + 2],
                    ) !==
                    Boolean(
                        controlAfter[index] || controlAfter[index + 1] || controlAfter[index + 2],
                    )
                )
                    throw Error('ZX large flying orb escaped the foreground mask');
            let controls = 0;
            for (const scale of [2, 4] as const) {
                const canvas = document.createElement('canvas');
                const renderer = createRemasteredRenderer(canvas, graphics, scale);
                renderer.setArtwork(artwork);
                renderer.render(control);
                const before = sample(canvas, 594);
                renderer.render(withEnemy);
                const after = sample(canvas, 594);
                const foreground = document.createElement('canvas');
                foreground.width = 256 * scale;
                foreground.height = 176 * scale;
                const foregroundPaint = foreground.getContext('2d')!;
                foregroundPaint.scale(scale, scale);
                scene.drawRemasteredForeground(foregroundPaint, control, 0, undefined, art);
                const mask = sample(foreground, 594);
                let opaque = 0;
                for (let index = 0; index < before.length; index += 4) {
                    // The saved atlas material itself has alpha 251–253.
                    // Bound transmitted enemy color by that measured alpha,
                    // allowing only two extra levels for raster rounding.
                    if (mask[index + 3] < 250) continue;
                    opaque++;
                    const transmission = 255 - mask[index + 3] + 2;
                    if (
                        [0, 1, 2].some(
                            (channel) =>
                                Math.abs(before[index + channel] - after[index + channel]) >
                                transmission,
                        )
                    )
                        throw Error('Remastered large flying orb escaped opaque column material');
                }
                if (opaque < scale * scale * 4)
                    throw Error('Large-orb control must cover solid column material');
                renderer.render(control);
                const paint = canvas.getContext('2d')!;
                const hud = paint.getImageData(0, 176 * scale, 256 * scale, 16 * scale).data;
                renderer.render({
                    ...control,
                    spheres: [{ kind: 'sphere', x: 64, y: 174, dx: 1 }],
                });
                const sphereHud = paint.getImageData(0, 176 * scale, 256 * scale, 16 * scale).data;
                if (hud.some((channel, index) => channel !== sphereHud[index]))
                    throw Error('Generated sphere escaped the playfield into the HUD');
                renderer.reset();
                controls++;
            }
            art.reset();
            return { originalSamples, remasteredSamples, controls, colorSamples };
        });
        assert.equal(result.colorSamples, 6);
        assert.equal(result.originalSamples, 6);
        assert.equal(result.remasteredSamples, 12);
        assert.equal(result.controls, 2);
        console.log(
            `PASS: ${name} small sphere source comparison: ${result.originalSamples} ZX and ${result.remasteredSamples} Remastered column/panel samples.`,
        );
    } finally {
        await page.close();
    }
}
