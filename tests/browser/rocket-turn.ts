import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import type { Browser } from 'playwright';
import type { Graphics } from '../../src/types/graphics.ts';
import type { GameState } from '../../src/types/game.ts';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkRocketTurn(browser: Browser, name: string) {
    const page = await browser.newPage();
    await serveReferenceModules(page);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('https://mc.yandex.ru/**', (route) =>
        route.fulfill({ status: 204, body: '' }),
    );
    try {
        await page.goto('http://127.0.0.1:8091/');
        const frames = await page.evaluate(async () => {
            const [{ createRemasteredSprites }, { createRemasteredArt }, loader, model, graphics] =
                await Promise.all([
                    import(
                        new URL('./view/remastered-sprites.js', document.baseURI).href
                    ) as Promise<typeof import('../../src/view/remastered-sprites.ts')>,
                    import(new URL('./view/remastered-art.js', document.baseURI).href) as Promise<
                        typeof import('../../src/view/remastered-art.ts')
                    >,
                    import(
                        new URL('./services/remastered-artwork.js', document.baseURI).href
                    ) as Promise<typeof import('../../src/services/remastered-artwork.ts')>,
                    import(new URL('./model/state.js', document.baseURI).href) as Promise<
                        typeof import('../../src/model/state.ts')
                    >,
                    fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                        (response) => response.json() as Promise<Graphics>,
                    ),
                ]);
            const artwork = await loader.loadRemasteredArtwork(document);
            if (!artwork) throw Error('Rocket artwork must decode');
            const savedArt = createRemasteredArt(document, artwork);
            const calls = new Map<string, DOMMatrix>();
            const art = {
                ...savedArt,
                drawOperation(...args: Parameters<typeof savedArt.drawOperation>) {
                    calls.set(args[1], args[0].getTransform());
                    return savedArt.drawOperation(...args);
                },
            };
            function require(condition: boolean, message: string) {
                if (!condition) throw Error(message);
            }
            const close = (a: number, b: number) => Math.abs(a - b) < 1e-6;
            const difference = (a: number, b: number) =>
                Math.atan2(Math.sin(a - b), Math.cos(a - b));
            const base = model.createState({
                id: 0,
                tiles: Array(768).fill(null),
                placements: [],
                objects: [],
                actions: [],
            });
            const review = document.createElement('canvas');
            review.id = 'rocket-review';
            review.width = 600;
            review.height = 320;
            const reviewContext = review.getContext('2d')!;
            reviewContext.fillStyle = '#081224';
            reviewContext.fillRect(0, 0, review.width, review.height);
            document.body.appendChild(review);
            let count = 0;
            for (const scale of [2, 4])
                for (const direction of [1, -1]) {
                    const canvas = document.createElement('canvas');
                    canvas.width = 256 * scale;
                    canvas.height = 192 * scale;
                    const context = canvas.getContext('2d')!;
                    context.scale(scale, scale);
                    const sprites = createRemasteredSprites(graphics);
                    function capture(state: GameState, fraction: number, pixels = false) {
                        calls.clear();
                        context.clearRect(0, 0, 256, 192);
                        sprites.draw(
                            context,
                            state,
                            ((state.tick + fraction) * 1000) / 30,
                            fraction,
                            art,
                        );
                        const body = calls.get('playerRocket');
                        const flame = calls.get('exhaust');
                        require(Boolean(body && flame), 'Body and attached flame must render');
                        const angle = Math.atan2(body!.b, body!.a);
                        require(close(
                            difference(Math.atan2(flame!.b, flame!.a), angle),
                            Math.PI / 2,
                        ), 'Flame must rotate with the rocket');
                        const nozzleError = Math.max(
                            Math.abs(flame!.e / scale - (body!.e / scale - Math.cos(angle) * 4.6)),
                            Math.abs(flame!.f / scale - (body!.f / scale - Math.sin(angle) * 4.6)),
                        );
                        // Firefox rounds Canvas translations to float32.
                        require(nozzleError <
                            1e-5, `Flame nozzle error: ${nozzleError} logical pixels`);
                        count++;
                        return {
                            angle,
                            pixels: pixels
                                ? Array.from(
                                      context.getImageData(
                                          75 * scale,
                                          80 * scale,
                                          50 * scale,
                                          40 * scale,
                                      ).data,
                                  )
                                : [],
                        };
                    }
                    for (const [index, y] of [100, 96, 94, 94, 96].entries()) {
                        const state: GameState = {
                            ...base,
                            tick: index + 1,
                            grenade: {
                                x: 50 + direction * index,
                                y,
                                dx: direction,
                                phase: 31 - index,
                                projectileId: 1,
                            },
                        };
                        const before = JSON.stringify(state);
                        sprites.observe(state);
                        if (index < 2) continue;
                        const start = capture(state, 0).angle;
                        const end = capture(state, 1).angle;
                        const turn = difference(end, start);
                        let previous = 0;
                        for (let step = 0; step <= 16; step++) {
                            const turned =
                                difference(capture(state, step / 16).angle, start) / turn;
                            require(turned >= previous - 1e-6 &&
                                turned <=
                                    1 + 1e-6, 'Rocket must turn monotonically without overshoot');
                            previous = turned;
                        }
                        if (index === 3) {
                            const row = (scale === 2 ? 0 : 2) + (direction === 1 ? 0 : 1);
                            for (let column = 0; column <= 4; column++) {
                                capture(state, column / 4);
                                reviewContext.drawImage(
                                    canvas,
                                    80 * scale,
                                    80 * scale,
                                    44 * scale,
                                    32 * scale,
                                    column * 120,
                                    row * 80,
                                    110,
                                    80,
                                );
                            }
                        }
                        const frozen = capture(state, 0.4, true);
                        capture(state, 0.9);
                        require(JSON.stringify(capture(state, 0.4, true)) ===
                            JSON.stringify(
                                frozen,
                            ), 'A retained clock fraction must freeze the complete rocket');
                        require(JSON.stringify(state) ===
                            before, 'Drawing must preserve model state');
                    }
                    sprites.reset();
                    const relaunched = {
                        ...base,
                        tick: 0,
                        grenade: { x: 50, y: 100, dx: -direction, phase: 31, projectileId: 2 },
                    };
                    sprites.observe(relaunched, [
                        { type: 'grenade', x: 92 + direction * 2, y: 104 },
                    ]);
                    require(close(
                        difference(capture(relaunched, 0.5).angle, Math.atan2(-4, -direction * 2)),
                        0,
                    ), 'A new launch must use its own measured heading');
                    sprites.reset();
                }
            savedArt.reset();
            return count;
        });
        assert.ok(frames >= 250);
        assert.deepEqual(errors, []);
        if (name === 'Chromium') {
            await mkdir('.cache', { recursive: true });
            await page.locator('#rocket-review').screenshot({ path: '.cache/rocket-turn.png' });
        }
        console.log(
            `PASS: ${name} ${frames} Remastered rocket frames: smooth turns in both directions at both scales, attached flame, frozen clock and fresh launch.`,
        );
    } finally {
        await page.close();
    }
}
