import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { GameState, World } from '../../src/types/game.ts';
import type { Graphics } from '../../src/types/graphics.ts';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkRemasteredJunctions(browser: Browser, name: string) {
    const page = await browser.newPage();
    await serveReferenceModules(page);
    await page.route('https://mc.yandex.ru/**', (route) =>
        route.fulfill({ status: 204, body: '' }),
    );
    try {
        await page.goto('http://127.0.0.1:8091/');
        const result = await page.evaluate(async () => {
            const [
                scene,
                { createState },
                { createRemasteredRenderer },
                { createRemasteredArt },
                { loadRemasteredArtwork },
                { createRemasteredLayerCache },
                world,
                graphics,
            ] = await Promise.all([
                import(new URL('./view/remastered-scene.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-scene.ts')
                >,
                import(new URL('./model/state.js', document.baseURI).href) as Promise<
                    typeof import('../../src/model/state.ts')
                >,
                import(new URL('./view/remastered-renderer.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-renderer.ts')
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
            if (!artwork) throw Error('Junction artwork must decode');
            const art = createRemasteredArt(document, artwork);
            // Hand-checked source-map contacts, including both ends and side abutments.
            const fixtures = [
                { screen: 3, x: 184, y: 103, w: 8, h: 2 },
                { screen: 3, x: 184, y: 143, w: 8, h: 2 },
                { screen: 6, x: 143, y: 146, w: 2, h: 4 },
                { screen: 6, x: 151, y: 164, w: 2, h: 8 },
                { screen: 11, x: 10, y: 87, w: 12, h: 2 },
                { screen: 11, x: 10, y: 143, w: 12, h: 2 },
                { screen: 53, x: 96, y: 119, w: 8, h: 2 },
                { screen: 53, x: 96, y: 159, w: 8, h: 2 },
            ];
            let contacts = 0,
                actors = 0;
            for (const scale of [2, 4] as const) {
                const foreground = document.createElement('canvas');
                foreground.width = 256 * scale;
                foreground.height = 192 * scale;
                const paint = foreground.getContext('2d')!;
                paint.scale(scale, scale);
                const canvas = document.createElement('canvas');
                const renderer = createRemasteredRenderer(canvas, graphics, scale);
                renderer.setArtwork(artwork);
                function sample(
                    target: HTMLCanvasElement,
                    area: { x: number; y: number; w: number; h: number },
                ) {
                    return target
                        .getContext('2d')!
                        .getImageData(
                            area.x * scale,
                            area.y * scale,
                            area.w * scale,
                            area.h * scale,
                        ).data;
                }
                for (const fixture of fixtures) {
                    const state = createState(world, { screenIndex: fixture.screen - 1 });
                    state.player = { ...state.player, x: -128, y: -64 };
                    state.objects = [];
                    const snapshot = JSON.stringify(state);
                    const cache = createRemasteredLayerCache(document, scale);
                    for (const cached of [false, true]) {
                        paint.clearRect(0, 0, 256, 192);
                        scene.drawRemasteredForeground(
                            paint,
                            state,
                            0,
                            cached ? cache : undefined,
                            art,
                        );
                        const pixels = sample(foreground, fixture);
                        if (pixels.some((value, index) => index % 4 === 3 && value < 250))
                            throw Error(
                                `Transparent support/panel junction: screen ${fixture.screen}, ${fixture.x},${fixture.y}, scale ${scale}, cached ${cached}`,
                            );
                        contacts++;
                    }
                    renderer.reset();
                    renderer.render(state);
                    const before = sample(canvas, fixture);
                    const variants: GameState[] = [
                        {
                            ...state,
                            player: {
                                ...state.player,
                                x: (fixture.x - 8) / 2,
                                y: fixture.y - 12,
                                sprite: 5,
                            },
                        },
                        {
                            ...state,
                            exoskeleton: true,
                            player: {
                                ...state.player,
                                x: (fixture.x - 8) / 2,
                                y: fixture.y - 12,
                                sprite: 5,
                            },
                        },
                        {
                            ...state,
                            enemies: [
                                {
                                    kind: 'flying',
                                    x: (fixture.x - 4) / 2,
                                    y: fixture.y - 4,
                                    sprite: 16,
                                    phase: 1,
                                    trajectory: [[0, 0]],
                                    trajectoryIndex: 0,
                                },
                            ],
                        },
                        { ...state, killer: { x: (fixture.x - 4) / 2, y: fixture.y - 4 } },
                    ];
                    const exposedScreen = {
                        ...state.screen,
                        tiles: state.screen.tiles.map((tile) =>
                            tile ? { ...tile, overlay: 255 } : null,
                        ),
                    };
                    renderer.reset();
                    renderer.render({ ...state, screen: exposedScreen });
                    const exposedBefore = sample(canvas, fixture);
                    for (const variant of variants) {
                        renderer.reset();
                        renderer.render(variant);
                        const after = sample(canvas, fixture);
                        if (before.some((value, index) => Math.abs(value - after[index]) > 2))
                            throw Error(
                                `Actor leaked through junction on screen ${fixture.screen}`,
                            );
                        renderer.reset();
                        renderer.render({ ...variant, screen: exposedScreen });
                        const exposedAfter = sample(canvas, fixture);
                        if (
                            !exposedBefore.some(
                                (value, index) =>
                                    index % 4 !== 3 && Math.abs(value - exposedAfter[index]) > 12,
                            )
                        )
                            throw Error(
                                `Junction control missed actor on screen ${fixture.screen}`,
                            );
                        actors++;
                    }
                    if (JSON.stringify(state) !== snapshot)
                        throw Error('Junction rendering mutated the model');
                    cache.reset();
                }
                // The same open frame must retain both intentional holes.
                const state = createState(world, { screenIndex: 52 });
                paint.clearRect(0, 0, 256, 192);
                scene.drawRemasteredForeground(paint, state, 0, undefined, art);
                for (const y of [129, 149])
                    if (
                        sample(foreground, { x: 98, y, w: 4, h: 2 }).some(
                            (value, index) => index % 4 === 3 && value > 8,
                        )
                    )
                        throw Error('Junction sealed an intentional frame opening');
                // Removing the support must also remove its connection.
                state.destroyed = [5];
                paint.clearRect(0, 0, 256, 192);
                scene.drawRemasteredForeground(paint, state, 0, undefined, art);
                if (
                    sample(foreground, { x: 96, y: 120, w: 8, h: 1 }).some(
                        (value, index) => index % 4 === 3 && value > 8,
                    )
                )
                    throw Error('Destroyed support left a floating connection');
                renderer.reset();
            }
            art.reset();
            return { contacts, actors };
        });
        assert.deepEqual(result, { contacts: 32, actors: 64 });
        console.log(
            `PASS: ${name} support/panel junctions: 32 opaque cached/direct contacts, 64 actor controls, open frames and removed supports at 2×/4×.`,
        );
    } finally {
        await page.close();
    }
}
