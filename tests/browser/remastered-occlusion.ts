import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { GameState, World } from '../../src/types/game.ts';
import type { Graphics } from '../../src/types/graphics.ts';
import { serveReferenceModules } from './reference-mode.ts';
import { checkRemasteredJunctions } from './remastered-junctions.ts';

export async function checkRemasteredOcclusion(browser: Browser, name: string) {
    await checkRemasteredJunctions(browser, name);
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
                scene,
                { createState },
                { loadRemasteredArtwork },
                { createRemasteredArt },
                world,
                graphics,
            ] = await Promise.all([
                import(new URL('./view/renderer.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/renderer.ts')
                >,
                import(new URL('./view/remastered-renderer.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-renderer.ts')
                >,
                import(new URL('./view/remastered-scene.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-scene.ts')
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
                fetch('./data/world.json').then((response) => response.json() as Promise<World>),
                fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                    (response) => response.json() as Promise<Graphics>,
                ),
            ]);
            const artwork = await loadRemasteredArtwork(document);
            if (!artwork) throw Error('Remastered artwork must decode');
            const art = createRemasteredArt(document, artwork);
            // Independent saved-map fixtures: ship, horizontal panels, vertical supports.
            const fixtures = [
                { screen: 1, cell: 66, block: 2 },
                { screen: 1, cell: 610, block: 10 },
                { screen: 2, cell: 610, block: 14 },
                { screen: 3, cell: 374, block: 23 },
                { screen: 3, cell: 438, block: 24 },
                { screen: 11, cell: 354, block: 25 },
                { screen: 1, cell: 578, block: 33 },
                { screen: 6, cell: 594, block: 34 },
                { screen: 13, cell: 651, block: 38 },
                { screen: 53, cell: 427, block: 52 },
                { screen: 66, cell: 657, block: 54 },
                { screen: 76, cell: 610, block: 60 },
                { screen: 78, cell: 610, block: 61 },
            ];
            function sample(canvas: HTMLCanvasElement, cell: number) {
                const scale = canvas.width / 256;
                return canvas
                    .getContext('2d')!
                    .getImageData(
                        (cell % 32) * 8 * scale,
                        (cell >> 5) * 8 * scale,
                        8 * scale,
                        8 * scale,
                    ).data;
            }
            let originalSamples = 0,
                remasteredSamples = 0;
            const originalCanvas = document.createElement('canvas');
            const original = createRenderer(originalCanvas, graphics);
            original.setGraphicsMode('retro');
            for (const fixture of fixtures) {
                const state = createState(world, { screenIndex: fixture.screen - 1 });
                const tile = state.screen.tiles[fixture.cell];
                if (tile?.block !== fixture.block || tile.overlay !== 0)
                    throw Error('Independent foreground fixture changed');
                state.player = { ...state.player, x: -128, y: -64 };
                state.objects = [];
                const x = (fixture.cell % 32) * 8,
                    y = (fixture.cell >> 5) * 8;
                const actors: [string, GameState][] = [
                    [
                        'astronaut',
                        {
                            ...state,
                            player: {
                                ...state.player,
                                x: (x - 8) / 2,
                                y: y - 12,
                                sprite: 5,
                            },
                        },
                    ],
                    [
                        'armored astronaut',
                        {
                            ...state,
                            exoskeleton: true,
                            player: {
                                ...state.player,
                                x: (x - 8) / 2,
                                y: y - 12,
                                sprite: 5,
                            },
                        },
                    ],
                    [
                        'flying enemy',
                        {
                            ...state,
                            enemies: [
                                {
                                    kind: 'flying',
                                    x: (x - 4) / 2,
                                    y: y - 4,
                                    sprite: 16,
                                    phase: 1,
                                    trajectory: [[0, 0]],
                                    trajectoryIndex: 0,
                                },
                            ],
                        },
                    ],
                    ['pursuer', { ...state, killer: { x: (x - 4) / 2, y: y - 4 } }],
                ];
                for (const [actor, withActor] of actors) {
                    original.render(state);
                    const before = sample(originalCanvas, fixture.cell);
                    original.render(withActor);
                    const after = sample(originalCanvas, fixture.cell);
                    for (let index = 0; index < before.length; index += 4)
                        if (
                            Boolean(before[index] || before[index + 1] || before[index + 2]) !==
                            Boolean(after[index] || after[index + 1] || after[index + 2])
                        )
                            throw Error(`ZX ${actor} escaped block ${fixture.block}`);
                    originalSamples++;
                }
                for (const scale of [2, 4] as const) {
                    const canvas = document.createElement('canvas');
                    const renderer = createRemasteredRenderer(canvas, graphics, scale);
                    renderer.setArtwork(artwork);
                    const foreground = document.createElement('canvas');
                    foreground.width = 256 * scale;
                    foreground.height = 176 * scale;
                    const paint = foreground.getContext('2d')!;
                    paint.scale(scale, scale);
                    scene.drawRemasteredForeground(paint, state, 0, undefined, art);
                    const mask = sample(foreground, fixture.cell);
                    const opaque = Array.from(mask).filter(
                        (alpha, index) => index % 4 === 3 && alpha >= 250,
                    ).length;
                    if (opaque < scale * scale * 4)
                        throw Error(
                            `Missing foreground material: block ${fixture.block}, screen ${fixture.screen}`,
                        );
                    // A source mask switched off must expose real actor pixels.
                    // This also proves the test does not merely sample outside the sprite.
                    const exposedScreen = {
                        ...state.screen,
                        tiles: state.screen.tiles.map((source) =>
                            source && source.instance === tile.instance
                                ? { ...source, overlay: 255 }
                                : source,
                        ),
                    };
                    for (const [actor, withActor] of actors) {
                        renderer.reset();
                        renderer.render(state);
                        const before = sample(canvas, fixture.cell);
                        renderer.reset();
                        renderer.render(withActor);
                        const after = sample(canvas, fixture.cell);
                        for (let index = 0; index < before.length; index += 4) {
                            if (mask[index + 3] < 250) continue;
                            const transmission = 255 - mask[index + 3] + 2;
                            if (
                                [0, 1, 2].some(
                                    (channel) =>
                                        Math.abs(before[index + channel] - after[index + channel]) >
                                        transmission,
                                )
                            )
                                throw Error(
                                    `Remastered ${actor} covers block ${fixture.block}, screen ${fixture.screen}, scale ${scale}`,
                                );
                        }
                        renderer.reset();
                        renderer.render({ ...state, screen: exposedScreen });
                        const exposedBefore = sample(canvas, fixture.cell);
                        renderer.reset();
                        renderer.render({ ...withActor, screen: exposedScreen });
                        const exposedAfter = sample(canvas, fixture.cell);
                        if (
                            !exposedBefore.some(
                                (channel, index) =>
                                    index % 4 !== 3 &&
                                    mask[index - (index % 4) + 3] >= 250 &&
                                    Math.abs(channel - exposedAfter[index]) > 12,
                            )
                        )
                            throw Error(`No exposed ${actor} pixels at block ${fixture.block}`);
                        remasteredSamples++;
                    }
                    renderer.reset();
                }
            }
            art.reset();
            return { originalSamples, remasteredSamples };
        });
        assert.deepEqual(result, { originalSamples: 52, remasteredSamples: 104 });
        console.log(
            `PASS: ${name} actor occlusion: 52 ZX and 104 Remastered ship/panel/support samples, both suits, enemies and pursuer at 2×/4×.`,
        );
    } finally {
        await page.close();
    }
}
