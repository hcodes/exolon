import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { GameState, World } from '../../src/types/game.ts';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkRemasteredColumn(browser: Browser, name: string) {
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
                { getRemasteredLayout },
                { createState },
                { createRemasteredArt },
                { loadRemasteredArtwork },
                { createRemasteredLayerCache },
                world,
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
            ]);
            const artwork = await loadRemasteredArtwork(document);
            if (!artwork?.objects) throw Error('The complete fixture atlas must decode');
            const art = createRemasteredArt(document, artwork);
            const sourceBefore = JSON.stringify(world);
            let placements = 0,
                samples = 0;
            for (let screenIndex = 0; screenIndex < 125; screenIndex++) {
                const original = createState(world, { screenIndex });
                const frames = getRemasteredLayout(original).filter((item) => item.block === 53);
                if (!frames.length) continue;
                // Remove unrelated objects while retaining each frame's real
                // source cells, placement order and original foreground masks.
                const state: GameState = {
                    ...original,
                    screen: {
                        ...original.screen,
                        tiles: original.screen.tiles.map((tile) =>
                            tile?.block === 53 ? tile : null,
                        ),
                    },
                };
                placements += frames.length;
                for (const scale of [2, 4] as const) {
                    const canvas = document.createElement('canvas');
                    canvas.width = 256 * scale;
                    canvas.height = 176 * scale;
                    const context = canvas.getContext('2d')!;
                    context.scale(scale, scale);
                    const cache = createRemasteredLayerCache(document, scale);
                    for (const cached of [false, true]) {
                        context.clearRect(0, 0, 256, 176);
                        scene.drawRemasteredForeground(
                            context,
                            state,
                            0,
                            cached ? cache : undefined,
                            art,
                        );
                        for (const frame of frames) {
                            if (frame.w !== 24 || frame.h !== 40)
                                throw Error('Original frame bounds changed');
                            function pixel(x: number, y: number) {
                                return context.getImageData(
                                    Math.floor((frame.x + x) * scale),
                                    Math.floor((frame.y + y) * scale),
                                    1,
                                    1,
                                ).data;
                            }
                            for (const [x, y] of [
                                [12, 2],
                                [12, 37],
                                [2, 12],
                                [22, 28],
                                [12, 20],
                            ])
                                if (pixel(x, y)[3] < 200)
                                    throw Error(
                                        `Frame metal is disconnected at ${x},${y}; screen ${screenIndex + 1}, scale ${scale}, cached ${cached}`,
                                    );
                            // The latter two points exposed the old broken-rung stubs.
                            for (const [x, y] of [
                                [12, 10],
                                [12, 30],
                                [7, 15.5],
                                [17, 29.5],
                            ])
                                if (pixel(x, y)[3] > 8)
                                    throw Error(
                                        `Frame opening contains a ladder rung at ${x},${y}; screen ${screenIndex + 1}, scale ${scale}, cached ${cached}`,
                                    );
                            const plate = pixel(12, 20);
                            if (
                                Math.max(plate[0], plate[1], plate[2]) -
                                    Math.min(plate[0], plate[1], plate[2]) >
                                45
                            )
                                throw Error('The original central plate must remain silver');
                            samples++;
                        }
                    }
                    cache.reset();
                }
            }
            if (JSON.stringify(world) !== sourceBefore)
                throw Error('Frame rendering mutated original maps');
            return { placements, samples };
        });
        assert.deepEqual(result, { placements: 23, samples: 92 });
        console.log(
            `PASS: ${name} block 53: 23 shared-frame placements, 92 scale/cache samples, clear openings, continuous beams and silver plates.`,
        );
    } finally {
        await page.close();
    }
}
