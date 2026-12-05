import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { World } from '../../src/types/game.ts';
import type { Graphics } from '../../src/types/graphics.ts';
import { openHome } from './navigation.ts';
import { serveReferenceModules } from './reference-mode.ts';

declare global {
    interface Window {
        __arrivalFrame(now: number): void;
    }
}

export async function checkRemasteredArrival(browser: Browser, name: string) {
    const page = await browser.newPage();
    await serveReferenceModules(page);
    await page.route('https://mc.yandex.ru/**', (route) =>
        route.fulfill({ status: 204, body: '' }),
    );
    try {
        await page.goto('http://127.0.0.1:8091/');
        const renders = await page.evaluate(async () => {
            const [loader, painter, model, world, graphics] = await Promise.all([
                import(
                    new URL('./services/remastered-artwork.js', document.baseURI).href
                ) as Promise<typeof import('../../src/services/remastered-artwork.ts')>,
                import(new URL('./view/remastered-renderer.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-renderer.ts')
                >,
                import(new URL('./model/state.js', document.baseURI).href) as Promise<
                    typeof import('../../src/model/state.ts')
                >,
                fetch('./data/world.json').then((r) => r.json() as Promise<World>),
                fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                    (r) => r.json() as Promise<Graphics>,
                ),
            ]);
            const art = await loader.loadRemasteredArtwork(document);
            if (!art) throw Error('Arrival artwork must decode');
            const preview = document.createElement('canvas');
            preview.width = 1280;
            preview.height = 384;
            const pc = preview.getContext('2d')!;
            let count = 0;
            for (const scale of [2, 4] as const) {
                const canvas = document.createElement('canvas');
                const renderer = painter.createRemasteredRenderer(canvas, graphics, scale);
                renderer.setArtwork(art);
                const state = model.createState(world);
                const before = JSON.stringify(state);
                const c = canvas.getContext('2d')!;
                function paint(arrival: number | null, wall = 0, column = -1) {
                    renderer.render(state, wall, 0, { arrival });
                    count++;
                    if (scale === 4 && column >= 0) pc.drawImage(canvas, column * 256, 0, 256, 192);
                    return c.getImageData(0, 0, canvas.width, canvas.height).data;
                }
                function difference(
                    a: Uint8ClampedArray,
                    b: Uint8ClampedArray,
                    x: number,
                    y: number,
                    w: number,
                    h: number,
                ) {
                    let changed = 0;
                    for (let py = y * scale; py < (y + h) * scale; py++)
                        for (let px = x * scale; px < (x + w) * scale; px++) {
                            const i = (py * canvas.width + px) * 4;
                            if (
                                Math.abs(a[i] - b[i]) +
                                    Math.abs(a[i + 1] - b[i + 1]) +
                                    Math.abs(a[i + 2] - b[i + 2]) >
                                30
                            )
                                changed++;
                        }
                    return changed;
                }
                const settled = paint(null);
                const first = paint(0, 0, 0);
                if (difference(first, settled, 8, 36, 72, 44) < 300 * scale * scale)
                    throw Error('The ship must begin above the screen, not at its parked position');
                if (difference(first, settled, 32, 112, 24, 32) < 30 * scale * scale)
                    throw Error('The astronaut must stay hidden before teleportation');
                const descending = paint(600, 0, 1);
                if (difference(first, descending, 0, 0, 88, 80) < 100 * scale * scale)
                    throw Error('The ship must visibly descend from above');
                const beam = paint(1700, 0, 2);
                let white = 0;
                for (let y = 84 * scale; y < 110 * scale; y++) {
                    const i = (y * canvas.width + 44 * scale) * 4;
                    if (beam[i] > 200 && beam[i + 1] > 200 && beam[i + 2] > 200) white++;
                }
                if (white < 20 * scale)
                    throw Error(
                        `A continuous white beam must connect the ship to the astronaut: ${white} at scale ${scale}`,
                    );
                const appearing = paint(2050, 0, 3);
                if (difference(first, appearing, 32, 112, 24, 32) < 20 * scale * scale)
                    throw Error('The beam must reveal the astronaut at the spawn position');
                const complete = paint(3000, 0, 4);
                if (difference(settled, complete, 0, 0, 256, 176) !== 0)
                    throw Error('Arrival must finish with the normal scene and no residual beam');
                const frozen = paint(1700, 999999);
                if (difference(beam, frozen, 0, 0, 256, 176) !== 0)
                    throw Error('Paused arrival must ignore wall time and repeated drawing');
                if (JSON.stringify(state) !== before)
                    throw Error('Arrival rendering cannot change gameplay');
                state.tick = 30;
                const hovering = paint(null);
                if (difference(settled, hovering, 28, 24, 32, 24) < 10 * scale * scale)
                    throw Error('The arrived hull must visibly hover during gameplay');
                state.tick = 60;
                const hoveringLater = paint(null);
                if (difference(hovering, hoveringLater, 28, 24, 32, 24) < 10 * scale * scale)
                    throw Error('The hull must keep moving smoothly after arrival');
                if (difference(hoveringLater, paint(null, 999999), 0, 0, 256, 176) !== 0)
                    throw Error('Paused hovering must ignore wall time and draw count');
                state.tick = 0;
                renderer.reset();
                if (difference(first, paint(0), 0, 0, 256, 176) !== 0)
                    throw Error('Restart must replay the arrival without stale cached hulls');
                renderer.reset();
            }
            document.body.replaceChildren(preview);
            return count;
        });
        assert.equal(renders, 22);
        await page.locator('canvas').screenshot({ path: '.cache/remastered-arrival.png' });
        console.log(
            `PASS: ${name} first-screen ship descent, gentle hover, white teleport beam, astronaut reveal, completion and frozen clock at both scales.`,
        );
    } finally {
        await page.close();
    }

    for (const scenario of ['direct', 'legacy', 'split', 'later-screen'] as const) {
        const live = await browser.newPage();
        const errors: string[] = [];
        live.on('pageerror', (error) => errors.push(error.message));
        await live.route('https://mc.yandex.ru/**', (route) =>
            route.fulfill({ status: 204, body: '' }),
        );
        await live.addInitScript(() => {
            let id = 0;
            const pending = new Map<number, FrameRequestCallback>();
            window.requestAnimationFrame = (callback) => {
                pending.set(++id, callback);
                return id;
            };
            window.cancelAnimationFrame = (handle) => pending.delete(handle);
            window.__arrivalFrame = (now) => {
                const callbacks = [...pending.values()];
                pending.clear();
                for (const callback of callbacks) callback(now);
            };
        });
        let now = 0;
        async function advance(milliseconds = 0) {
            const end = now + milliseconds;
            do {
                now = Math.min(end, now + 100);
                await live.evaluate((time) => window.__arrivalFrame(time), now);
            } while (now < end);
        }
        async function ammo() {
            return (await live.locator('#ammo').textContent())?.trim();
        }
        async function start() {
            await live.locator('#game').focus();
            await live.keyboard.press('Enter');
            await advance();
        }
        try {
            await live.goto(
                `http://127.0.0.1:8091/?platform=${scenario === 'split' ? 'split' : 'remastered'}${scenario === 'legacy' ? '&legacy=1' : ''}${scenario === 'later-screen' ? '&level=2' : ''}`,
            );
            await live.locator('#new-game:not([disabled])').waitFor({ state: 'attached' });
            await start();
            if (scenario !== 'later-screen') {
                await live.keyboard.down('Space');
                await advance(1000);
                assert.equal(await ammo(), '99', `${name} ${scenario}: introduction blocks firing`);
                await live.keyboard.up('Space');
                await live.keyboard.press('Pause');
                await advance(4000);
                assert.equal(await ammo(), '99');
                await live.keyboard.press('Pause');
                await advance();
                await advance(1000);
                await live.keyboard.down('Space');
                await advance(300);
                assert.equal(await ammo(), '99', 'Pause must retain unfinished arrival time');
                await advance(600);
                assert.ok(
                    Number(await ammo()) < 99,
                    'Fire held through arrival must work as soon as gameplay begins',
                );
                await live.keyboard.up('Space');
            }
            await live.keyboard.down('Space');
            await advance(100);
            await live.keyboard.up('Space');
            assert.ok(
                Number(await ammo()) < 99,
                `${name} ${scenario}: gameplay accepts fire after arrival, or immediately on later screens`,
            );
            if (scenario === 'direct') {
                await openHome(live);
                await live.locator('#restart').focus();
                await live.keyboard.press('Enter');
                await advance();
                await live.locator('#game').focus();
                await live.keyboard.down('Space');
                await advance(500);
                assert.equal(await ammo(), '99', 'Restart must replay arrival');
                await live.keyboard.up('Space');
                await live.keyboard.press('Escape');
                await start();
                await live.keyboard.down('Space');
                await advance(500);
                assert.equal(await ammo(), '99', 'A new game from the title must replay arrival');
                await live.keyboard.up('Space');
                await live.locator('#graphics-mode').evaluate((element) => {
                    (element as HTMLSelectElement).value = 'retro';
                    element.dispatchEvent(new Event('change', { bubbles: true }));
                });
                await advance();
                await live.locator('#game').focus();
                await live.keyboard.down('Space');
                await advance(100);
                await live.keyboard.up('Space');
                assert.ok(
                    Number(await ammo()) < 99,
                    'Switching out of Remastered must cancel arrival',
                );
            }
            assert.deepEqual(errors, [], `${name} ${scenario}: no runtime errors`);
        } finally {
            await live.close();
        }
    }
    console.log(
        `PASS: ${name} live arrival input gate, pause/resume, restart, title return, mode cancellation, Split and legacy; later screens start immediately.`,
    );
}
