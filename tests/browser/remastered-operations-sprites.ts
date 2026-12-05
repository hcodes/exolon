import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { GameEvent, GameState, World } from '../../src/types/game.ts';
import type { Graphics, Rectangle } from '../../src/types/graphics.ts';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkRemasteredOperationsSprites(
    browser: Browser,
    name: string,
): Promise<void> {
    const page = await browser.newPage();
    await serveReferenceModules(page);
    try {
        await page.route('https://mc.yandex.ru/**', (route) =>
            route.fulfill({ status: 204, body: '' }),
        );
        await page.goto('http://127.0.0.1:8091/');
        const result = await page.evaluate(async () => {
            const [
                { createRemasteredSprites },
                { createRemasteredArt },
                { loadRemasteredArtwork },
                { createState },
                { drawAstronaut },
                { getHeroPose },
                world,
                graphics,
            ] = await Promise.all([
                import(new URL('./view/remastered-sprites.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-sprites.ts')
                >,
                import(new URL('./view/remastered-art.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-art.ts')
                >,
                import(
                    new URL('./services/remastered-artwork.js', document.baseURI).href
                ) as Promise<typeof import('../../src/services/remastered-artwork.ts')>,
                import(new URL('./model/state.js', document.baseURI).href) as Promise<
                    typeof import('../../src/model/state.ts')
                >,
                import(new URL('./view/astronaut.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/astronaut.ts')
                >,
                import(new URL('./view/hero-motion.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/hero-motion.ts')
                >,
                fetch('./data/world.json').then((r) => r.json() as Promise<World>),
                fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                    (r) => r.json() as Promise<Graphics>,
                ),
            ]);
            function require(condition: boolean, message: string) {
                if (!condition) throw Error(message);
            }
            function near(a: number, b: number) {
                return Math.abs(a - b) < 0.00001;
            }
            const artwork = await loadRemasteredArtwork(document);
            if (!artwork) throw Error('Operations atlas must decode');
            const art = createRemasteredArt(document, artwork);
            const sprites = createRemasteredSprites(graphics);
            const calls: {
                name: string;
                area: Rectangle;
                root: { x: number; y: number };
                a: number;
                c: number;
                color?: number;
                alpha: number;
            }[] = [];
            const drawOperation = art.drawOperation.bind(art);
            art.drawOperation = (context, sprite, area, color) => {
                const matrix = context.getTransform();
                const x = matrix.a * area.x + matrix.c * area.y + matrix.e;
                const y = matrix.b * area.x + matrix.d * area.y + matrix.f;
                const x2 = matrix.a * (area.x + area.w) + matrix.c * (area.y + area.h) + matrix.e;
                const y2 = matrix.b * (area.x + area.w) + matrix.d * (area.y + area.h) + matrix.f;
                calls.push({
                    name: sprite,
                    area: {
                        x: Math.min(x, x2),
                        y: Math.min(y, y2),
                        w: Math.abs(x2 - x),
                        h: Math.abs(y2 - y),
                    },
                    root: {
                        x: matrix.a * (area.x + area.w / 2) + matrix.c * area.y + matrix.e,
                        y: matrix.b * (area.x + area.w / 2) + matrix.d * area.y + matrix.f,
                    },
                    a: matrix.a,
                    c: matrix.c,
                    color,
                    alpha: context.globalAlpha,
                });
                drawOperation(context, sprite, area, color);
            };
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 192;
            const context = canvas.getContext('2d')!;
            const initial = createState(world, { screenIndex: 7 });
            const mine = initial.objects.find((object) => object.type === 5 && object.id === 618);
            if (!mine) throw Error('Original mine fixture 618 disappeared');
            const base: GameState = {
                ...initial,
                tick: 0,
                player: { ...initial.player, x: -1000 },
                objects: [],
                enemies: [],
                spheres: [],
                killer: null,
                grenade: null,
                rockets: [],
                bullets: [],
                enemyBullets: [],
                destroyed: [],
            };
            let frames = 0;
            function draw(state: GameState, time = 0) {
                const before = JSON.stringify(state);
                calls.length = 0;
                context.fillStyle = '#07111b';
                context.fillRect(0, 0, 256, 192);
                context.fillStyle = '#e35a9c';
                context.fillRect(0, 176, 256, 16);
                sprites.draw(context, state, time, 0.5, art);
                sprites.drawSpheres(context, state, time, art);
                require(JSON.stringify(state) === before, 'Sprite presentation mutated the model');
                const hud = context.getImageData(0, 176, 256, 16).data;
                for (let offset = 0; offset < hud.length; offset += 4)
                    require(hud[offset] === 227 &&
                        hud[offset + 1] === 90 &&
                        hud[offset + 2] === 156, 'Operation sprite or effect leaked into HUD');
                frames++;
                return {
                    calls: JSON.stringify(calls),
                    pixels: context.getImageData(0, 0, 256, 192).data.slice(),
                };
            }
            for (const direction of [1, -1]) {
                sprites.reset();
                const state: GameState = {
                    ...base,
                    grenade: { x: 60, y: 80, dx: direction, phase: 24, projectileId: 1 },
                    bullets: [{ x: 36, y: 60, dx: direction }],
                    enemyBullets: [{ x: 45, y: 50, dx: direction }],
                    spheres: [{ kind: 'sphere', x: 80, y: 40, dx: direction }],
                    objects: [{ ...mine, active: false }],
                };
                sprites.observe(state, []);
                draw(state);
                const bullet = calls.find((call) => call.name === 'blaster');
                require(Boolean(
                    bullet &&
                    near(bullet.area.x, 72) &&
                    near(bullet.area.y, 60) &&
                    near(bullet.area.w, 8) &&
                    near(bullet.area.h, 1) &&
                    bullet.a * direction > 0,
                ), 'Blaster lost source 8x1 position or facing');
                const hostile = calls.find((call) => call.name === 'enemyShot');
                require(Boolean(
                    hostile &&
                    near(hostile.area.x + hostile.area.w / 2, 91) &&
                    near(hostile.area.y + hostile.area.h / 2, 51) &&
                    hostile.area.w <= 6 &&
                    hostile.area.h <= 6,
                ), 'Hostile shot halo detached from its original 2x2 body center');
                for (const scale of [1, 2, 4]) {
                    const shotCanvas = document.createElement('canvas');
                    shotCanvas.width = 256 * scale;
                    shotCanvas.height = 192 * scale;
                    const shotPaint = shotCanvas.getContext('2d')!;
                    shotPaint.scale(scale, scale);
                    sprites.draw(
                        shotPaint,
                        { ...base, enemyBullets: state.enemyBullets },
                        0,
                        0.5,
                        art,
                    );
                    const pixels = shotPaint.getImageData(
                        88 * scale,
                        48 * scale,
                        6 * scale,
                        6 * scale,
                    ).data;
                    let brightCore = 0;
                    for (let i = 0; i < pixels.length; i += 4)
                        if (
                            pixels[i] > 200 &&
                            pixels[i + 1] > 180 &&
                            pixels[i + 2] > 120 &&
                            pixels[i + 3] > 180
                        )
                            brightCore++;
                    require(brightCore >=
                        2 *
                            scale *
                            scale, `Turret bullet core is too small to read at scale ${scale}: ${brightCore} bright pixels`);
                }
                const sphere = calls.find((call) => call.name === 'sphere');
                require(Boolean(
                    sphere &&
                    sphere.color === undefined &&
                    near(sphere.area.x, 160) &&
                    near(sphere.area.y, 40) &&
                    near(sphere.area.w, 8) &&
                    near(sphere.area.h, 8),
                ), 'Generated sphere lost its fixed red master or 8x8 placement');
                const spherePixels = context.getImageData(160, 40, 8, 8).data;
                let redPixels = 0;
                for (let offset = 0; offset < spherePixels.length; offset += 4)
                    if (
                        spherePixels[offset] > 80 &&
                        spherePixels[offset] > spherePixels[offset + 1] * 1.25 &&
                        spherePixels[offset] > spherePixels[offset + 2] * 1.1
                    )
                        redPixels++;
                require(redPixels > 3, 'Actual generated sphere texture lost its red surface');
                const rocket = calls.find((call) => call.name === 'playerRocket');
                require(Boolean(
                    rocket &&
                    near(rocket.area.x, 120) &&
                    near(rocket.area.y, 80) &&
                    near(rocket.area.w, 8) &&
                    near(rocket.area.h, 8),
                ), 'Player rocket lost its source 8x8 body');
                const exhaust = calls.filter((call) => call.name === 'exhaust');
                require(exhaust.length === 1 &&
                    near(exhaust[0].root.x, 124 - direction * 4.6) &&
                    near(exhaust[0].root.y, 84) &&
                    exhaust[0].c * direction < 0, 'Rocket exhaust detached from its rear nozzle');
                const flame = calls.find((call) => call.name === 'mineFire');
                require(Boolean(
                    flame &&
                    near(flame.area.x, 80) &&
                    near(flame.area.y, 152) &&
                    near(flame.area.w, 16) &&
                    near(flame.area.h, 8),
                ), 'Mine fire must occupy the original 16x8 glyph row');
            }
            sprites.reset();
            for (const direction of [-1, 1]) {
                sprites.reset();
                const shotState = {
                    ...base,
                    player: {
                        ...base.player,
                        x: 44,
                        y: 66,
                        direction,
                        duck: false,
                        falling: false,
                        jump: -1,
                    },
                };
                sprites.observe(shotState, [
                    { type: 'shot', x: 100, y: 80 },
                    { type: 'turret', x: 160, y: 80 },
                ]);
                // Turning after emission must not turn the existing flash.
                draw({ ...shotState, player: { ...shotState.player, direction: -direction } });
                const flashes = calls.filter((call) => call.name === 'muzzle');
                require(flashes.length === 2 &&
                    near(flashes[0].a, direction) &&
                    near(
                        flashes[0].area.x,
                        direction < 0 ? 100 - 13.708972 - 12 : 100 + 13.708972,
                    ) &&
                    near(flashes[0].area.y + 4, 77.703965) &&
                    near(flashes[0].area.w, 12) &&
                    near(flashes[0].area.h, 8) &&
                    near(flashes[1].a, -1) &&
                    near(
                        flashes[1].area.x,
                        148,
                    ), 'Muzzle flash must point out of its gun and retain emission direction');
            }
            sprites.reset();
            const fx = { ...base, tick: 5 };
            const events: GameEvent[] = [
                { type: 'explosion', x: 100, y: 80 },
                { type: 'refill', x: 150, y: 90 },
            ];
            const eventsBefore = JSON.stringify(events);
            sprites.observe(fx, events);
            const first = draw(fx);
            require(calls.some((call) => call.name === 'blastIgnite') &&
                calls.some(
                    (call) => call.name === 'pickup',
                ), 'Actual FX failed to use generated shared atlas');
            sprites.observe(fx, events);
            const repeated = draw(fx);
            require(repeated.calls === first.calls &&
                repeated.pixels.every(
                    (channel, index) => channel === first.pixels[index],
                ), 'Reobserving the same events duplicated effects');
            const paused = draw(fx, 9000);
            require(paused.calls === first.calls &&
                paused.pixels.every(
                    (channel, index) => channel === first.pixels[index],
                ), 'Paused FX advanced with wall-clock time');
            const aged = { ...fx, tick: 9 };
            sprites.observe(aged, []);
            draw(aged);
            require(calls.some((call) => call.name === 'blastBloom') &&
                !calls.some(
                    (call) => call.name === 'blastIgnite',
                ), 'FX did not advance on logical ticks');
            sprites.reset();
            sprites.observe(fx, events);
            const reset = draw(fx);
            require(reset.calls === first.calls &&
                reset.pixels.every(
                    (channel, index) => channel === first.pixels[index],
                ), 'Reset did not reproduce deterministic effects');
            const expired = { ...fx, tick: 100 };
            sprites.observe(expired, []);
            draw(expired);
            require(calls.length === 0, 'Expired effects retained atlas draws');
            sprites.reset();
            const boundaryEvents: GameEvent[] = [{ type: 'explosion', x: 100, y: 175 }];
            sprites.observe(fx, boundaryEvents);
            draw(fx);
            require(calls.length > 0, 'Boundary effect fixture did not paint');
            const changed = { ...fx, screenIndex: fx.screenIndex + 1 };
            sprites.observe(changed, []);
            draw(changed);
            require(calls.length === 0, 'Screen transition retained old effects');
            require(JSON.stringify(events) ===
                eventsBefore, 'Event observation mutated caller events');
            for (const direction of [1, -1]) {
                sprites.reset();
                const player = {
                    ...base.player,
                    x: 42,
                    y: 56,
                    direction,
                    duck: false,
                    falling: false,
                    jump: -1,
                };
                const armoredShot = { ...base, player, tick: 120, exoskeleton: true };
                const armoredEvents: GameEvent[] = [
                    { type: 'shot', weapon: 'bullet', x: 96, y: 70 },
                ];
                sprites.observe(armoredShot, armoredEvents);
                // Suit and facing changes cannot alter an already emitted flash.
                draw({
                    ...armoredShot,
                    exoskeleton: false,
                    player: { ...player, direction: -direction },
                });
                const twinFlashes = calls.filter((call) => call.name === 'muzzle');
                // Measured painted upper/lower tips, plus half the 12px flash quad.
                const centerX = 96 + direction * 19.617544;
                require(twinFlashes.length === 2 &&
                    near(twinFlashes[0].area.x + twinFlashes[0].area.w / 2, centerX) &&
                    near(twinFlashes[1].area.x + twinFlashes[1].area.w / 2, centerX) &&
                    near(twinFlashes[0].area.y + twinFlashes[0].area.h / 2, 70.319824) &&
                    near(
                        twinFlashes[1].area.y + twinFlashes[1].area.h / 2,
                        75.698678,
                    ), 'Armored shot must retain flashes on both painted barrel tips');
                sprites.reset();
                const normalShot = { ...base, player, tick: 121, exoskeleton: false };
                const normalEvents: GameEvent[] = [
                    { type: 'shot', weapon: 'bullet', x: 96, y: 70 },
                ];
                sprites.observe(normalShot, normalEvents);
                draw({
                    ...normalShot,
                    exoskeleton: true,
                    player: { ...player, direction: -direction },
                });
                const single = calls.filter((call) => call.name === 'muzzle');
                require(single.length === 1 &&
                    near(single[0].area.x + single[0].area.w / 2, 96 + direction * 19.708972) &&
                    near(
                        single[0].area.y + single[0].area.h / 2,
                        67.703965,
                    ), 'Normal shot acquired a retroactive armored flash or changed facing');
            }
            calls.length = 0;
            const pose = getHeroPose('jump', 0.6, 1, 'remastered');
            pose.body.lean = 0.2;
            const poseBefore = JSON.stringify(pose);
            let proceduralGradients = 0;
            const radialGradient = context.createRadialGradient.bind(context);
            const linearGradient = context.createLinearGradient.bind(context);
            context.createRadialGradient = (...args) => {
                proceduralGradients++;
                return radialGradient(...args);
            };
            context.createLinearGradient = (...args) => {
                proceduralGradients++;
                return linearGradient(...args);
            };
            context.save();
            try {
                context.translate(128, 80);
                drawAstronaut(context, pose, { thrust: 0.5, timeMs: 417, art });
            } finally {
                context.restore();
                context.createRadialGradient = radialGradient;
                context.createLinearGradient = linearGradient;
            }
            const jetpack = calls.filter((call) => call.name === 'exhaust');
            const lean = pose.body.lean;
            const expectedX =
                128 +
                pose.body.x -
                Math.cos(lean) * 5.3 -
                Math.sin(lean) * 1.5 +
                Math.sin(lean + 0.25) * 0.065;
            const expectedY =
                80 +
                pose.body.y -
                Math.sin(lean) * 5.3 +
                Math.cos(lean) * 1.5 -
                Math.cos(lean + 0.25) * 0.065;
            require(jetpack.length === 1 &&
                near(jetpack[0].root.x, expectedX) &&
                near(jetpack[0].root.y, expectedY) &&
                near(jetpack[0].alpha, 0.5) &&
                near(jetpack[0].a, Math.cos(lean + 0.25) * 0.875) &&
                near(
                    jetpack[0].c,
                    -Math.sin(lean + 0.25) * 0.65,
                ), 'Textured jetpack exhaust lost the body lean, nozzle root, thrust scale or opacity');
            require(jetpack.every(
                (call) =>
                    Object.values(call.area).every(Number.isFinite) &&
                    call.area.x >= 0 &&
                    call.area.y >= 0 &&
                    call.area.x + call.area.w <= 256 &&
                    call.area.y + call.area.h < 176,
            ), 'Jetpack exhaust escaped playfield');
            require(proceduralGradients ===
                0, 'Textured jetpack retained a procedural flame gradient');
            require(JSON.stringify(pose) === poseBefore, 'Jetpack drawing mutated hero pose');
            frames++;
            sprites.reset();
            art.reset();
            return { frames };
        });
        assert.equal(result.frames, 17);
        console.log(
            `PASS: ${name} generated operations sprites: ${result.frames} source-bound projectile and deterministic FX frames.`,
        );
    } finally {
        await page.close();
    }
}
