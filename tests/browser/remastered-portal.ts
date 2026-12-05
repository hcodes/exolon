import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { World, GameState } from '../../src/types/game.ts';
import type { Graphics } from '../../src/types/graphics.ts';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkRemasteredPortal(browser: Browser, name: string) {
    const page = await browser.newPage();
    await serveReferenceModules(page);
    try {
        await page.route('https://mc.yandex.ru/**', (route) =>
            route.fulfill({ status: 204, body: '' }),
        );
        await page.goto('http://127.0.0.1:8091/');
        const result = await page.evaluate(async () => {
            const [
                { createState },
                { createRemasteredArt },
                { loadRemasteredArtwork },
                scene,
                { getRemasteredLayout },
                world,
                graphics,
            ] = await Promise.all([
                import(new URL('./model/state.js', document.baseURI).href) as Promise<
                    typeof import('../../src/model/state.ts')
                >,
                import(new URL('./view/remastered-art.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-art.ts')
                >,
                import(
                    new URL('./services/remastered-artwork.js', document.baseURI).href
                ) as Promise<typeof import('../../src/services/remastered-artwork.ts')>,
                import(new URL('./view/remastered-scene.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-scene.ts')
                >,
                import(new URL('./view/remastered-layout.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-layout.ts')
                >,
                fetch('/data/world.json').then((r) => r.json() as Promise<World>),
                fetch('/assets/graphics/zx-spectrum/graphics.json').then(
                    (r) => r.json() as Promise<Graphics>,
                ),
            ]);
            const artwork = await loadRemasteredArtwork(document);
            if (!artwork) throw Error('Portal artwork must decode');
            const art = createRemasteredArt(document, artwork);
            const operation = art.drawOperation;
            art.drawOperation = (context, sprite, area, color) => {
                if (sprite === 'lampPanel')
                    throw Error('Portal draws a separate misplaced lamp fixture');
                operation(context, sprite, area, color);
            };
            const canvas = document.createElement('canvas');
            canvas.width = 1024;
            canvas.height = 704;
            const c = canvas.getContext('2d')!;
            c.scale(4, 4);
            function render(state: GameState, time: number) {
                const before = JSON.stringify(state);
                scene.drawRemasteredScene(c, state, graphics, time, undefined, art);
                scene.drawRemasteredForeground(c, state, time, undefined, art);
                if (before !== JSON.stringify(state)) throw Error('Portal lights mutated model');
                return c.getImageData(0, 0, 1024, 704).data.slice();
            }
            let portals = 0;
            for (let index = 0; index < 125; index++) {
                const state = createState(world, { screenIndex: index });
                const items = getRemasteredLayout(state).filter((item) => item.block === 17);
                if (!items.length) continue;
                const baseline = render(
                    {
                        ...state,
                        objects: state.objects.filter((o) => !(o.type === 4 && o.block === 17)),
                    },
                    3200,
                );
                const actual = render(state, 3200);
                let changed = 0;
                for (let pixel = 0; pixel < 1024 * 704; pixel++) {
                    const offset = pixel * 4;
                    if (
                        ![0, 1, 2].some(
                            (channel) =>
                                Math.abs(actual[offset + channel] - baseline[offset + channel]) >
                                12,
                        )
                    )
                        continue;
                    const x = (pixel % 1024) / 4,
                        y = Math.floor(pixel / 1024) / 4;
                    const inside = items.some((item) =>
                        [
                            // Independent measurements from the saved portal master.
                            [26.78, 106.46, 15.61, 15.64],
                            [213.37, 105.3, 15.61, 16.8],
                            [26.78, 185.81, 15.61, 15.8],
                            [213.37, 186.14, 15.61, 15.47],
                        ].some(
                            ([sx, sy, w, h]) =>
                                x >= item.x + (sx * item.w) / 256 - 0.5 &&
                                x <= item.x + ((sx + w) * item.w) / 256 + 0.5 &&
                                y >= item.y + (sy * item.h) / 256 - 0.5 &&
                                y <= item.y + ((sy + h) * item.h) / 256 + 0.5,
                        ),
                    );
                    if (!inside)
                        throw Error(
                            `Portal light escaped its painted glass: screen ${index + 1}, ${x},${y}`,
                        );
                    changed++;
                }
                if (changed < items.length * 8) throw Error('Portal glass failed to light');
                portals += items.length;
            }
            const state = createState(world, { screenIndex: 2 });
            function glass(time: number, tick: number) {
                render({ ...state, tick }, time);
                return c.getImageData(179.5 * 4, 60 * 4, 2 * 4, 3 * 4).data.slice();
            }
            function difference(a: Uint8ClampedArray, b: Uint8ClampedArray) {
                let sum = 0;
                for (let i = 0; i < a.length; i++) if (i % 4 !== 3) sum += Math.abs(a[i] - b[i]);
                return sum / (a.length * 0.75);
            }
            const first = glass(0, 0),
                next = glass(1000 / 30, 1),
                middle = glass(400, 12);
            if (difference(first, next) > 8)
                throw Error('Portal light still changes color every game tick');
            if (difference(first, middle) < 5)
                throw Error('Portal color cycle stopped instead of slowing');
            const paused = glass(400, 12);
            if (difference(middle, paused) !== 0) throw Error('Paused portal lights advanced');
            art.reset();
            if (difference(middle, glass(400, 12)) > 1)
                throw Error('Portal light cache reset changed colors');
            art.reset();
            return { portals };
        });
        assert.ok(result.portals > 2);
        console.log(
            `PASS: ${name} portal lights: ${result.portals} painted-frame placements, slow fades, pause and reset.`,
        );
    } finally {
        await page.close();
    }
}
