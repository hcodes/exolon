import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { World } from '../../src/types/game.ts';
import type { Graphics } from '../../src/types/graphics.ts';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkRemasteredMuzzle(browser: Browser, name: string) {
    const page = await browser.newPage();
    await serveReferenceModules(page);
    await page.route('https://mc.yandex.ru/**', (route) =>
        route.fulfill({ status: 204, body: '' }),
    );
    try {
        await page.goto('http://127.0.0.1:8091/');
        const frames = await page.evaluate(async () => {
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
            const images = await loader.loadRemasteredArtwork(document);
            if (!images) throw Error('Hero and muzzle artwork must decode');
            const art = painter.createRemasteredArt(document, images);
            const canvas = document.createElement('canvas');
            canvas.width = 1024;
            canvas.height = 704;
            const c = canvas.getContext('2d')!;
            let expected: DOMPoint[];
            let flashes: DOMPoint[] = [];
            let bullets: DOMPoint[] = [];
            const preview = document.createElement('canvas');
            preview.width = 1024;
            preview.height = 256;
            const previewPaint = preview.getContext('2d')!;
            previewPaint.fillStyle = '#07111b';
            previewPaint.fillRect(0, 0, preview.width, preview.height);
            let cell = 0;
            const drawImage = c.drawImage.bind(c);
            c.drawImage = function (image, sx, sy, sw?, sh?, dx?, dy?, dw?, dh?) {
                if (
                    image === images.hero &&
                    sy === 28 &&
                    typeof dx === 'number' &&
                    typeof dy === 'number' &&
                    typeof dw === 'number' &&
                    typeof dh === 'number' &&
                    typeof sw === 'number' &&
                    typeof sh === 'number'
                ) {
                    // Hand-measured barrel tips in the saved atlas, projected through
                    // the actual torso quad and transform, independently of FX code.
                    const tips =
                        sx === 34
                            ? [[489, 300]]
                            : [
                                  [999, 307],
                                  [999, 418],
                              ];
                    expected = tips.map(([x, y]) =>
                        c.getTransform().transformPoint({
                            x: dx + ((x - sx) * dw) / sw,
                            y: dy + ((y - sy) * dh) / sh,
                        }),
                    );
                }
                if (
                    typeof sw === 'number' &&
                    typeof sh === 'number' &&
                    typeof dx === 'number' &&
                    typeof dy === 'number' &&
                    typeof dw === 'number' &&
                    typeof dh === 'number'
                )
                    drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
                else if (typeof sw === 'number' && typeof sh === 'number')
                    drawImage(image, sx, sy, sw, sh);
                else drawImage(image, sx, sy);
            };
            const drawOperation = art.drawOperation.bind(art);
            art.drawOperation = (context, sprite, area, color) => {
                if (sprite === 'muzzle')
                    flashes.push(
                        context.getTransform().transformPoint({
                            x: area.x,
                            y: area.y + area.h / 2,
                        }),
                    );
                if (sprite === 'blaster')
                    bullets.push(
                        context.getTransform().transformPoint({
                            x: area.x,
                            y: area.y + area.h / 2,
                        }),
                    );
                drawOperation(context, sprite, area, color);
            };
            let count = 0;
            for (const scale of [2, 4])
                for (const direction of [-1, 1])
                    for (const armored of [false, true])
                        for (const posture of ['idle', 'crouch', 'walk', 'jump']) {
                            const state = model.createState(world);
                            state.status = 'playing';
                            state.invulnerable = 0;
                            state.exoskeleton = armored;
                            state.enemies = [];
                            state.killer = null;
                            Object.assign(state.player, {
                                x: 40,
                                y: 80,
                                direction,
                                duck: false,
                                falling: false,
                                jump: -1,
                            });
                            const sprites = actors.createRemasteredSprites(graphics);
                            sprites.observe(state);
                            for (let tick = 1; tick <= 4; tick++) {
                                state.tick++;
                                state.player.duck = posture === 'crouch';
                                state.player.jump = posture === 'jump' ? tick : -1;
                                if (posture === 'walk') state.player.x += direction * 2;
                                if (tick === 4) {
                                    const x =
                                        state.player.x + (direction > 0 ? 12 : -4) + direction * 5;
                                    const y = state.player.y + (state.player.duck ? 19 : 14);
                                    state.bullets = [{ x, y, dx: direction }];
                                    if (armored) state.bullets.push({ x, y: y + 6, dx: direction });
                                }
                                sprites.observe(
                                    state,
                                    tick === 4
                                        ? [
                                              {
                                                  type: 'shot',
                                                  x: state.player.x * 2 + 12,
                                                  y: state.player.y + (state.player.duck ? 19 : 14),
                                              },
                                          ]
                                        : [],
                                );
                            }
                            for (const fraction of [0, 0.5, 1, 0.5]) {
                                c.setTransform(scale, 0, 0, scale, 0, 0);
                                c.clearRect(0, 0, 256, 176);
                                flashes = [];
                                bullets = [];
                                expected = [];
                                const before = JSON.stringify(state);
                                sprites.draw(c, state, 417, fraction, art);
                                if (flashes.length !== expected.length || !expected.length)
                                    throw Error('Every visible barrel needs one flash');
                                expected.forEach((tip, index) => {
                                    const flash = flashes[index];
                                    const distance =
                                        Math.hypot(tip.x - flash.x, tip.y - flash.y) / scale;
                                    if (distance > 0.15)
                                        throw Error(
                                            `Detached muzzle: ${posture}, armor ${armored}, direction ${direction}, ${scale}x, fraction ${fraction}: ${distance.toFixed(2)}px`,
                                        );
                                    const bullet = bullets[index];
                                    const bulletDistance = bullet
                                        ? Math.hypot(
                                              (bullet.x - tip.x) / scale -
                                                  direction * 10 * fraction,
                                              (bullet.y - tip.y) / scale,
                                          )
                                        : Infinity;
                                    if (bulletDistance > 0.15)
                                        throw Error(
                                            `Bullet missed its barrel: ${posture}, armor ${armored}, direction ${direction}, ${scale}x, fraction ${fraction}: ${bulletDistance.toFixed(2)}px`,
                                        );
                                });
                                if (JSON.stringify(state) !== before)
                                    throw Error('FX mutated gameplay');
                                if (scale === 4 && fraction === 1) {
                                    const x = (cell % 8) * 128;
                                    const y = Math.floor(cell / 8) * 128;
                                    previewPaint.drawImage(
                                        canvas,
                                        (state.player.x * 2 - 20) * scale,
                                        64 * scale,
                                        64 * scale,
                                        64 * scale,
                                        x,
                                        y,
                                        128,
                                        128,
                                    );
                                    previewPaint.fillStyle = '#f0ead6';
                                    previewPaint.font = '12px sans-serif';
                                    previewPaint.fillText(posture, x + 4, y + 122);
                                    cell++;
                                }
                                count++;
                            }
                            // In-flight rounds keep the launch line and source speed
                            // after the astronaut turns, crouches and changes suits.
                            c.setTransform(scale, 0, 0, scale, 0, 0);
                            bullets = [];
                            sprites.draw(c, state, 417, 1, art);
                            const launched = bullets.slice();
                            state.tick++;
                            state.player.direction = -direction;
                            state.player.duck = !state.player.duck;
                            state.player.x += 2;
                            state.player.y -= 4;
                            state.exoskeleton = !armored;
                            state.bullets = state.bullets.map((bullet) => ({
                                ...bullet,
                                x: bullet.x + direction * 5,
                            }));
                            sprites.observe(state);
                            for (const fraction of [0, 0.5, 1]) {
                                bullets = [];
                                sprites.draw(c, state, 417, fraction, art);
                                launched.forEach((start, index) => {
                                    const bullet = bullets[index];
                                    if (
                                        !bullet ||
                                        Math.abs(
                                            (bullet.x - start.x) / scale -
                                                direction * 10 * fraction,
                                        ) > 0.15 ||
                                        Math.abs((bullet.y - start.y) / scale) > 0.15
                                    )
                                        throw Error(
                                            'Flying bullet followed the astronaut or changed source speed',
                                        );
                                });
                            }
                            sprites.reset();
                        }
            for (const direction of [-1, 1])
                for (const armored of [false, true]) {
                    const initial = model.createState(world);
                    initial.status = 'playing';
                    initial.invulnerable = 0;
                    initial.exoskeleton = armored;
                    initial.screen = {
                        ...initial.screen,
                        tiles: initial.screen.tiles.map(() => null),
                    };
                    initial.objects = [];
                    initial.enemies = [];
                    initial.killer = null;
                    Object.assign(initial.player, {
                        x: 40,
                        y: 80,
                        direction,
                        jump: -1,
                        falling: false,
                    });
                    const sprites = actors.createRemasteredSprites(graphics);
                    sprites.observe(initial);
                    const fired = model.step(initial, { fire: true, chargeRocket: false });
                    if (fired.state.bullets.length !== (armored ? 2 : 1))
                        throw Error('Live firing fixture lost its rounds');
                    sprites.observe(fired.state, fired.events);
                    for (const fraction of [0, 0.5, 1]) {
                        bullets = [];
                        expected = [];
                        c.setTransform(2, 0, 0, 2, 0, 0);
                        sprites.draw(c, fired.state, 417, fraction, art);
                        expected.forEach((tip, index) => {
                            if (
                                Math.hypot(
                                    (bullets[index].x - tip.x) / 2 - direction * 10 * fraction,
                                    (bullets[index].y - tip.y) / 2,
                                ) > 0.15
                            )
                                throw Error('Real model shot did not leave its painted barrel');
                        });
                    }
                    sprites.reset();
                    bullets = [];
                    sprites.draw(c, fired.state, 417, 1, art);
                    fired.state.bullets.forEach((source, index) => {
                        if (
                            Math.abs(
                                bullets[index].x / 2 - (source.x * 2 + (direction < 0 ? 8 : 0)),
                            ) > 0.001 ||
                            Math.abs(bullets[index].y / 2 - source.y - 0.5) > 0.001
                        )
                            throw Error('Reset retained an old bullet launch offset');
                    });
                }
            art.reset();
            document.body.replaceChildren(preview);
            return count;
        });
        assert.equal(frames, 128);
        await page.locator('canvas').screenshot({ path: '.cache/remastered-muzzle.png' });
        console.log(
            `PASS: ${name} Remastered flashes and bullets share painted barrel tips in ${frames} renders; flight retains launch lines and source speed.`,
        );
    } finally {
        await page.close();
    }
}
