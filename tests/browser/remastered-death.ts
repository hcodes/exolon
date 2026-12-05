import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { World } from '../../src/types/game.ts';
import type { Graphics } from '../../src/types/graphics.ts';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkRemasteredDeath(browser: Browser, name: string) {
    const page = await browser.newPage();
    await serveReferenceModules(page);
    await page.route('https://mc.yandex.ru/**', (route) =>
        route.fulfill({ status: 204, body: '' }),
    );
    try {
        await page.goto('http://127.0.0.1:8091/');
        const result = await page.evaluate(async () => {
            const [loader, painter, actors, model, world, graphics] = await Promise.all([
                import(
                    new URL('./services/remastered-artwork.js', document.baseURI).href
                ) as Promise<typeof import('../../src/services/remastered-artwork.ts')>,
                import(new URL('./view/remastered-art.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-art.ts')
                >,
                import(new URL('./view/remastered-sprites.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-sprites.ts')
                >,
                import(new URL('./model/state.js', document.baseURI).href) as Promise<
                    typeof import('../../src/model/state.ts')
                >,
                fetch('./data/world.json').then((r) => r.json() as Promise<World>),
                fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                    (r) => r.json() as Promise<Graphics>,
                ),
            ]);
            function require(condition: boolean, message: string) {
                if (!condition) throw Error(message);
            }
            const images = await loader.loadRemasteredArtwork(document);
            if (!images) throw Error('Death artwork must decode');
            const art = painter.createRemasteredArt(document, images);
            const preview = document.createElement('canvas');
            preview.width = 960;
            preview.height = 320;
            const previewContext = preview.getContext('2d')!;
            previewContext.fillStyle = '#07111b';
            previewContext.fillRect(0, 0, preview.width, preview.height);
            let renders = 0;
            for (const scale of [2, 4])
                for (const direction of [1, -1])
                    for (const armored of [false, true]) {
                        const state = model.createState(world);
                        state.status = 'playing';
                        state.objects = [];
                        state.enemies = [];
                        state.spheres = [];
                        state.rockets = [];
                        state.invulnerable = 0;
                        state.exoskeleton = armored;
                        Object.assign(state.player, {
                            x: 58,
                            y: 72,
                            direction,
                            jump: -1,
                            falling: false,
                            duck: false,
                        });
                        const sprites = actors.createRemasteredSprites(graphics);
                        const canvas = document.createElement('canvas');
                        canvas.width = 256 * scale;
                        canvas.height = 176 * scale;
                        const c = canvas.getContext('2d')!;
                        function paint(fraction = 0, wallTime = 0, column = -1) {
                            c.setTransform(scale, 0, 0, scale, 0, 0);
                            c.clearRect(0, 0, 256, 176);
                            sprites.draw(c, state, wallTime, fraction, art);
                            const pixels = c.getImageData(0, 0, canvas.width, canvas.height).data;
                            let mass = 0,
                                left = canvas.width,
                                right = 0,
                                hash = 2166136261;
                            for (let i = 0; i < pixels.length; i += 4) {
                                const alpha = pixels[i + 3];
                                hash = Math.imul(hash ^ alpha, 16777619) >>> 0;
                                if (alpha < 10) continue;
                                mass += alpha;
                                const x = (i / 4) % canvas.width;
                                left = Math.min(left, x);
                                right = Math.max(right, x);
                            }
                            if (column >= 0 && scale === 4 && direction === 1) {
                                const row = armored ? 160 : 0;
                                previewContext.drawImage(
                                    canvas,
                                    80 * scale,
                                    48 * scale,
                                    96 * scale,
                                    72 * scale,
                                    column * 192,
                                    row,
                                    192,
                                    144,
                                );
                                previewContext.fillStyle = '#f0ead6';
                                previewContext.font = '12px sans-serif';
                                previewContext.fillText(
                                    `${column === 4 ? 34 : column * 8} ticks`,
                                    column * 192 + 8,
                                    row + 156,
                                );
                            }
                            renders++;
                            return { mass, width: (right - left) / scale, hash };
                        }
                        function age(ticks: number) {
                            state.tick = 10 + ticks;
                            state.death = 46 - ticks;
                            sprites.observe(state);
                        }
                        sprites.observe(state);
                        require(paint().mass > 0, 'Living astronaut is visible');
                        age(0);
                        const hit = paint(0, 0, 0);
                        require(hit.mass > 0, 'Hit starts with visible suit pieces');
                        age(8);
                        const scattered = paint(0, 0, 1);
                        require(scattered.width > hit.width + 8, 'Suit pieces spread apart');
                        require(paint(0.5).hash !==
                            scattered.hash, 'Fragments move between simulation steps');
                        const before = JSON.stringify(state);
                        require(paint(0.5, 999999).hash ===
                            paint(0.5, 0).hash, 'Paused death ignores wall time and draw count');
                        require(JSON.stringify(state) ===
                            before, 'Death rendering cannot alter gameplay');
                        // The source death arc must not carry already detached pieces with it.
                        state.player.y += 20;
                        require(paint().hash ===
                            scattered.hash, 'Detached suit stays at the impact origin');
                        age(16);
                        paint(0, 0, 2);
                        age(24);
                        const fading = paint(0, 0, 3);
                        require(fading.mass > 0 &&
                            fading.mass <
                                hit.mass * 0.85, 'Suit fragments visibly fade before respawn');
                        age(34);
                        require(paint(0, 0, 4).mass ===
                            0, 'Astronaut fully disappears while the death countdown continues');
                        sprites.reset();
                        sprites.observe(state);
                        require(paint().mass ===
                            0, 'Late graphics selection cannot restart the breakup');
                        state.tick++;
                        state.status = 'over';
                        state.death = 0;
                        sprites.observe(state);
                        require(paint().mass ===
                            0, 'Game over cannot restore the intact astronaut');
                        state.tick++;
                        state.status = 'playing';
                        sprites.observe(state, [{ type: 'respawn', x: 58, y: 72 }]);
                        require(paint().mass > 0, 'Respawn restores the living astronaut');
                        state.tick++;
                        state.death = 46;
                        sprites.observe(state);
                        require(paint().mass > 0, 'The next death starts a fresh breakup');
                        sprites.reset();
                    }
            document.body.replaceChildren(preview);
            return renders;
        });
        assert.equal(result, 112);
        await page.locator('canvas').screenshot({ path: '.cache/remastered-death.png' });
        console.log(
            `PASS: ${name} Remastered death breakup, fade, pause, late selection, game over and respawn, both suits/directions/scales (${result} renders).`,
        );
    } finally {
        await page.close();
    }
}
