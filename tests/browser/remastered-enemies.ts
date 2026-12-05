import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { Graphics } from '../../src/types/graphics.ts';
import type { GameState, World } from '../../src/types/game.ts';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkRemasteredEnemies(browser: Browser, name: string) {
    const page = await browser.newPage();
    await serveReferenceModules(page);
    await page.route('https://mc.yandex.ru/**', (route) =>
        route.fulfill({ status: 204, body: '' }),
    );
    try {
        await page.goto('http://127.0.0.1:8091/');
        const result = await page.evaluate(async () => {
            const [
                { loadRemasteredArtwork },
                { createRemasteredArt },
                { createRemasteredRenderer },
                { createRemasteredSprites },
                { drawRemasteredForeground },
                { createState },
                world,
                graphics,
            ] = await Promise.all([
                import(
                    new URL('./services/remastered-artwork.js', document.baseURI).href
                ) as Promise<typeof import('../../src/services/remastered-artwork.ts')>,
                import(new URL('./view/remastered-art.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-art.ts')
                >,
                import(new URL('./view/remastered-renderer.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-renderer.ts')
                >,
                import(new URL('./view/remastered-sprites.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-sprites.ts')
                >,
                import(new URL('./view/remastered-scene.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-scene.ts')
                >,
                import(new URL('./model/state.js', document.baseURI).href) as Promise<
                    typeof import('../../src/model/state.ts')
                >,
                fetch('./data/world.json').then((response) => response.json() as Promise<World>),
                fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                    (response) => response.json() as Promise<Graphics>,
                ),
            ]);
            const artwork = await loadRemasteredArtwork(document);
            if (!artwork?.enemies) throw Error('The saved enemy atlas must decode');
            if (artwork.enemies.naturalWidth !== 640 || artwork.enemies.naturalHeight !== 64)
                throw Error('The enemy atlas must contain ten64px cells');
            const art = createRemasteredArt(document, artwork);
            const types = [1, 16, 20, 24, 37, 41];
            let samples = 0;
            let resets = 0;
            let rendererSamples = 0;
            let occlusionSamples = 0;
            let projectileSamples = 0;
            let plasmaSamples = 0;
            let plasmaMotionSamples = 0;
            let pursuerTrailSamples = 0;
            function equalPixels(a: Uint8ClampedArray, b: Uint8ClampedArray, label: string) {
                if (a.length !== b.length || a.some((value, index) => value !== b[index]))
                    throw Error(`${label}: pixels changed`);
            }
            function differentPixels(a: Uint8ClampedArray, b: Uint8ClampedArray, label: string) {
                if (!a.some((value, index) => Math.abs(value - b[index]) > 4))
                    throw Error(`${label}: distinct source bodies became identical`);
            }
            function meanColor(data: Uint8ClampedArray) {
                let weight = 0;
                const sums = [0, 0, 0];
                for (let index = 0; index < data.length; index += 4) {
                    const alpha = data[index + 3] / 255;
                    weight += alpha;
                    for (let channel = 0; channel < 3; channel++)
                        sums[channel] += data[index + channel] * alpha;
                }
                if (!weight) throw Error('A required enemy sprite is empty');
                return sums.map((value) => value / weight);
            }
            function checkColor(data: Uint8ClampedArray, attribute: number, label: string) {
                const [red, green, blue] = meanColor(data);
                const valid =
                    attribute === 66
                        ? red > Math.max(green, blue) * 1.03
                        : attribute === 67
                          ? Math.min(red, blue) > green * 1.03
                          : attribute === 68
                            ? green > Math.max(red, blue) * 1.03
                            : attribute === 69
                              ? Math.min(green, blue) > red * 1.03
                              : attribute === 70
                                ? Math.min(red, green) > blue * 1.03
                                : true;
                if (!valid)
                    throw Error(
                        `${label}: source ink ${attribute} lost its hue (${red},${green},${blue})`,
                    );
            }
            for (const scale of [2, 4] as const) {
                const canvas = document.createElement('canvas');
                canvas.width = canvas.height = 48 * scale;
                const context = canvas.getContext('2d')!;
                function draw(paint: () => void) {
                    context.setTransform(1, 0, 0, 1, 0, 0);
                    context.clearRect(0, 0, canvas.width, canvas.height);
                    context.setTransform(scale, 0, 0, scale, 24 * scale, 24 * scale);
                    paint();
                    return context.getImageData(0, 0, canvas.width, canvas.height).data;
                }
                function flying(type: number, color: number, phase: number, fraction = 1) {
                    return draw(() => {
                        if (!art.drawFlyingEnemy(context, type, color, phase, fraction))
                            throw Error(`Missing required source family ${type}`);
                    });
                }
                const sprites = createRemasteredSprites(graphics);
                const plasmaState = createState(world);
                plasmaState.player.x = -128;
                plasmaState.objects = [];
                plasmaState.killer = null;
                plasmaState.enemies = [
                    {
                        kind: 'flying',
                        x: 8,
                        y: 16,
                        sprite: 16,
                        color: 67,
                        phase: 1,
                        trajectory: [[0, 0]],
                        trajectoryIndex: 0,
                    },
                ];
                const model = JSON.stringify(plasmaState);
                function plasma(time: number) {
                    context.setTransform(1, 0, 0, 1, 0, 0);
                    context.clearRect(0, 0, canvas.width, canvas.height);
                    context.setTransform(scale, 0, 0, scale, 0, 0);
                    sprites.draw(context, plasmaState, time, 1, art);
                    return context.getImageData(0, 0, canvas.width, canvas.height).data;
                }
                const still = plasma(0);
                const moving = plasma(233);
                let changedInside = 0;
                for (let index = 0; index < moving.length; index += 4) {
                    const x = ((index / 4) % canvas.width) / scale + 0.5 / scale - 24;
                    const y = Math.floor(index / 4 / canvas.width) / scale + 0.5 / scale - 24;
                    const changed = [0, 1, 2, 3].some(
                        (channel) => Math.abs(still[index + channel] - moving[index + channel]) > 4,
                    );
                    if (!changed) continue;
                    if (Math.hypot(x, y) > 6.5)
                        throw Error('Plasma animation changed the outer sphere shell');
                    changedInside++;
                }
                if (changedInside < scale * scale * 4)
                    throw Error('Flying sphere has no animated plasma inside');
                checkColor(moving, 67, 'Animated plasma source ink');
                equalPixels(moving, plasma(233), 'Plasma at a frozen visual clock');
                if (JSON.stringify(plasmaState) !== model)
                    throw Error('Plasma animation mutated the model');
                sprites.reset();
                plasmaSamples++;
                function extent(data: Uint8ClampedArray, diameter: number, label: string) {
                    let left = Infinity;
                    let right = -Infinity;
                    let top = Infinity;
                    let bottom = -Infinity;
                    for (let index = 0; index < data.length; index += 4) {
                        if (data[index + 3] <= 8) continue;
                        const x = ((index / 4) % canvas.width) / scale;
                        const y = Math.floor(index / 4 / canvas.width) / scale;
                        left = Math.min(left, x);
                        right = Math.max(right, x + 1 / scale);
                        top = Math.min(top, y);
                        bottom = Math.max(bottom, y + 1 / scale);
                    }
                    if (!Number.isFinite(left)) throw Error(`${label}: empty alpha mask`);
                    const radius = diameter / 2 + 1;
                    if (
                        left < 24 - radius ||
                        right > 24 + radius ||
                        top < 24 - radius ||
                        bottom > 24 + radius
                    )
                        throw Error(`${label}: artwork escaped its source footprint`);
                    return { width: right - left, height: bottom - top };
                }
                for (const type of types) {
                    for (const color of [66, 67, 68, 69, 70, 71]) {
                        const first = flying(type, color, 1);
                        for (const phase of [0, 1, 2, 3]) {
                            const pixels = flying(type, color, phase);
                            const label = `family ${type}, ink ${color}, phase ${phase}, scale ${scale}`;
                            extent(pixels, 16, label);
                            checkColor(pixels, color, label);
                            if (type === 37 || type === 41)
                                equalPixels(first, pixels, `${label}: fixed source orientation`);
                            samples++;
                        }
                        art.reset();
                        equalPixels(first, flying(type, color, 1), `family ${type}: reset`);
                        resets++;
                    }
                }
                // At fraction1, model phases1/2/3/0 select source diameters16/14/12/14.
                const largest = extent(flying(16, 71, 1), 16, 'largest source orb');
                for (const [phase, diameter] of [
                    [1, 16],
                    [2, 14],
                    [3, 12],
                    [0, 14],
                ]) {
                    const actual = extent(flying(16, 71, phase), diameter, 'source orb phase');
                    for (const dimension of ['width', 'height'] as const)
                        if (Math.abs(actual[dimension] - (largest[dimension] * diameter) / 16) > 1)
                            throw Error(`Orb phase ${phase} lost source diameter ${diameter}`);
                }
                const half = extent(flying(16, 71, 1, 0.5), 15, 'interpolated source orb');
                if (Math.abs(half.width - (largest.width * 15) / 16) > 1)
                    throw Error('Orb diameter no longer interpolates between source phases');
                const pursuer = draw(() => art.drawPursuer(context));
                const bolt = draw(() => art.drawEnemyRocket(context, false, 0));
                const closed = draw(() => art.drawEnemyRocket(context, true, 0));
                const opened = draw(() => art.drawEnemyRocket(context, true, 1));
                extent(pursuer, 16, 'source pursuer36');
                extent(bolt, 8, 'source launcher bolt');
                extent(closed, 16, 'source closed homing missile');
                extent(opened, 16, 'source open homing missile');
                differentPixels(pursuer, closed, 'pursuer and homing missile');
                differentPixels(bolt, closed, 'launcher and homing missile');
                differentPixels(closed, opened, 'source homing frames10/11');
                art.reset();
                equalPixels(
                    pursuer,
                    draw(() => art.drawPursuer(context)),
                    'pursuer reset',
                );
                equalPixels(
                    opened,
                    draw(() => art.drawEnemyRocket(context, true, 1)),
                    'missile reset',
                );
                projectileSamples += 4;

                const output = document.createElement('canvas');
                const renderer = createRemasteredRenderer(output, graphics, scale);
                renderer.setArtwork(artwork);
                const state = createState(world, { screenIndex: 5 });
                state.player = { ...state.player, x: -128, y: -64 };
                state.objects = [];
                state.spheres = [];
                state.rockets = [];
                state.bullets = [];
                state.enemyBullets = [];
                state.killer = null;
                const foreground = document.createElement('canvas');
                foreground.width = 256 * scale;
                foreground.height = 176 * scale;
                const front = foreground.getContext('2d')!;
                front.scale(scale, scale);
                drawRemasteredForeground(front, state, 0, undefined, art);
                const mask = front.getImageData(
                    144 * scale,
                    144 * scale,
                    8 * scale,
                    8 * scale,
                ).data;
                const paint = output.getContext('2d')!;
                // The pursuer travels left by four display pixels per tick;
                // its fire must remain on the travelled path to its right.
                const chase: GameState = { ...state, enemies: [] };
                const emptyOutput = document.createElement('canvas');
                const emptyRenderer = createRemasteredRenderer(emptyOutput, graphics, scale);
                emptyRenderer.setArtwork(artwork);
                function emptyChaseFrame(tick: number) {
                    emptyRenderer.render({ ...chase, killer: null, tick }, 0, 1);
                    return emptyOutput
                        .getContext('2d')!
                        .getImageData(88 * scale, 64 * scale, 40 * scale, 20 * scale).data;
                }
                function chaseFrame(tick: number, wallTime = 0) {
                    renderer.render({ ...chase, tick }, wallTime, 1);
                    return paint.getImageData(88 * scale, 64 * scale, 40 * scale, 20 * scale).data;
                }
                renderer.reset();
                chase.killer = null;
                const clearSky = emptyChaseFrame(713);
                for (let step = 0; step < 14; step++) {
                    chase.killer = { x: 60 - step * 2, y: 64 };
                    chaseFrame(700 + step);
                }
                const trail = chaseFrame(713);
                let firePixels = 0;
                for (let index = 0; index < trail.length; index += 4) {
                    const [red, green, blue] = trail.slice(index, index + 3);
                    if (
                        red > 100 &&
                        red > green * 1.15 &&
                        green > blue * 1.2 &&
                        red - clearSky[index] > 30
                    )
                        firePixels++;
                }
                if (firePixels < 8 * scale * scale)
                    throw Error(`Pursuer has no burning tail behind its body at scale ${scale}`);
                equalPixels(trail, chaseFrame(713, 5000), 'Pursuer tail at a frozen clock');
                const chaseSnapshot = JSON.stringify(chase);
                chaseFrame(713, 10000);
                if (JSON.stringify(chase) !== chaseSnapshot)
                    throw Error('Pursuer tail mutated the model');
                chase.killer = null;
                differentPixels(
                    emptyChaseFrame(714),
                    chaseFrame(714),
                    'Fire remains after pursuer exit',
                );
                for (let tick = 715; tick <= 724; tick++) chaseFrame(tick);
                equalPixels(emptyChaseFrame(724), chaseFrame(724), 'Spent pursuer fire expires');
                chase.killer = { x: 44, y: 64 };
                chaseFrame(725);
                chase.killer = null;
                renderer.reset();
                equalPixels(emptyChaseFrame(726), chaseFrame(726), 'Reset clears pursuer fire');
                emptyRenderer.reset();
                // Hold the body and emission history still to measure flame
                // animation itself, rather than movement or newly born particles.
                const fireCanvas = document.createElement('canvas');
                fireCanvas.width = 256 * scale;
                fireCanvas.height = 176 * scale;
                const firePaint = fireCanvas.getContext('2d')!;
                const fireSprites = createRemasteredSprites(graphics);
                const fireState: GameState = {
                    ...state,
                    tick: 700,
                    enemies: [],
                    killer: { x: 34, y: 64 },
                };
                const nativeFire = document.createElement('canvas');
                nativeFire.width = 40;
                nativeFire.height = 24;
                const nativeFirePaint = nativeFire.getContext('2d')!;
                function burningTail(time: number) {
                    firePaint.setTransform(1, 0, 0, 1, 0, 0);
                    firePaint.clearRect(0, 0, fireCanvas.width, fireCanvas.height);
                    firePaint.scale(scale, scale);
                    fireSprites.draw(firePaint, fireState, time, 1, art);
                    nativeFirePaint.clearRect(0, 0, 40, 24);
                    nativeFirePaint.drawImage(
                        fireCanvas,
                        84 * scale,
                        60 * scale,
                        40 * scale,
                        24 * scale,
                        0,
                        0,
                        40,
                        24,
                    );
                    return nativeFirePaint.getImageData(0, 0, 40, 24).data;
                }
                const fireModel = JSON.stringify(fireState);
                for (const time of [0, 137, 433, 901]) {
                    const before = burningTail(time);
                    const after = burningTail(time + 100);
                    let visible = 0,
                        changing = 0;
                    for (let index = 0; index < before.length; index += 4) {
                        if (Math.max(before[index + 3], after[index + 3]) < 32) continue;
                        visible++;
                        if (
                            [0, 1, 2, 3].some(
                                (channel) =>
                                    Math.abs(before[index + channel] - after[index + channel]) > 30,
                            )
                        )
                            changing++;
                    }
                    if (changing < 12 || changing < visible * 0.2)
                        throw Error(
                            `Pursuer fire does not visibly burn at native size: ${changing}/${visible}, time ${time}, scale ${scale}`,
                        );
                    equalPixels(after, burningTail(time + 100), 'Frozen burning tail');
                }
                if (JSON.stringify(fireState) !== fireModel)
                    throw Error('Burning pursuer fire changed the model');
                fireSprites.reset();
                pursuerTrailSamples++;
                for (const type of types) {
                    const withEnemy: GameState = {
                        ...state,
                        enemies: [
                            {
                                kind: 'flying',
                                x: 70,
                                y: 140,
                                sprite: type,
                                color: 66,
                                phase: 1,
                                trajectory: [[0, 0]],
                                trajectoryIndex: 0,
                            },
                        ],
                    };
                    const snapshot = JSON.stringify(withEnemy);
                    renderer.render(state, 0, 1);
                    const empty = paint.getImageData(
                        144 * scale,
                        144 * scale,
                        8 * scale,
                        8 * scale,
                    ).data;
                    renderer.render(withEnemy, 0, 1);
                    const occupied = paint.getImageData(
                        144 * scale,
                        144 * scale,
                        8 * scale,
                        8 * scale,
                    ).data;
                    if (JSON.stringify(withEnemy) !== snapshot)
                        throw Error('Foreground rendering mutated the model');
                    let opaque = 0;
                    for (let index = 0; index < mask.length; index += 4) {
                        if (mask[index + 3] < 250) continue;
                        opaque++;
                        const transmission = 255 - mask[index + 3] + 2;
                        if (
                            [0, 1, 2].some(
                                (channel) =>
                                    Math.abs(empty[index + channel] - occupied[index + channel]) >
                                    transmission,
                            )
                        )
                            throw Error(`Family ${type} escaped original foreground column`);
                    }
                    if (opaque < scale * scale * 4)
                        throw Error('The source column fixture lost solid coverage');
                    occlusionSamples++;
                    withEnemy.enemies[0].x = 40;
                    withEnemy.enemies[0].y = 64;
                    const visibleSnapshot = JSON.stringify(withEnemy);
                    renderer.render(state, 0, 1);
                    const background = paint.getImageData(
                        80 * scale,
                        64 * scale,
                        16 * scale,
                        16 * scale,
                    ).data;
                    renderer.render(withEnemy, 0, 1);
                    const visible = paint.getImageData(
                        80 * scale,
                        64 * scale,
                        16 * scale,
                        16 * scale,
                    ).data;
                    differentPixels(background, visible, `public renderer family ${type}`);
                    if (JSON.stringify(withEnemy) !== visibleSnapshot)
                        throw Error('Enemy rendering mutated the model');
                    renderer.reset();
                    renderer.render(withEnemy, 0, 1);
                    equalPixels(
                        visible,
                        paint.getImageData(80 * scale, 64 * scale, 16 * scale, 16 * scale).data,
                        `public family ${type} reset`,
                    );
                    rendererSamples++;
                }
                const native = document.createElement('canvas');
                native.width = native.height = 16;
                const nativePaint = native.getContext('2d')!;
                const orb: GameState = {
                    ...state,
                    enemies: [{ ...plasmaState.enemies[0], x: 40, y: 64 }],
                };
                function nativeOrb(tick: number, wallTime = 0) {
                    renderer.render({ ...orb, tick }, wallTime, 1);
                    nativePaint.drawImage(
                        output,
                        80 * scale,
                        64 * scale,
                        16 * scale,
                        16 * scale,
                        0,
                        0,
                        16,
                        16,
                    );
                    return nativePaint.getImageData(0, 0, 16, 16).data;
                }
                // A 100ms change must read at the actual 12–16px body size,
                // rather than only changing a few antialiased pixels when enlarged.
                for (const [phase, radius] of [
                    [1, 5],
                    [3, 3.5],
                ]) {
                    orb.enemies[0].phase = phase;
                    for (const tick of [0, 15, 36, 72]) {
                        const before = nativeOrb(tick);
                        const after = nativeOrb(tick + 3);
                        let total = 0,
                            count = 0,
                            visible = 0;
                        for (let index = 0; index < before.length; index += 4) {
                            const x = ((index / 4) % 16) + 0.5 - 8;
                            const y = Math.floor(index / 4 / 16) + 0.5 - 8;
                            if (Math.hypot(x, y) > radius) continue;
                            const delta =
                                [0, 1, 2].reduce(
                                    (sum, channel) =>
                                        sum +
                                        Math.abs(before[index + channel] - after[index + channel]),
                                    0,
                                ) / 3;
                            total += delta;
                            count++;
                            if (delta >= 20) visible++;
                        }
                        if (total / count < 12 || visible < count * 0.2)
                            throw Error(
                                `Plasma motion is too subtle at native size: phase ${phase}, tick ${tick}, scale ${scale}, mean ${total / count}, visible ${visible}/${count}`,
                            );
                        equalPixels(
                            after,
                            nativeOrb(tick + 3, 5000),
                            'Native plasma with frozen simulation time',
                        );
                        plasmaMotionSamples++;
                    }
                }
                renderer.reset();
            }
            art.reset();
            return {
                samples,
                resets,
                projectileSamples,
                rendererSamples,
                occlusionSamples,
                plasmaSamples,
                plasmaMotionSamples,
                pursuerTrailSamples,
            };
        });
        assert.equal(result.samples, 288);
        assert.equal(result.pursuerTrailSamples, 2);
        assert.equal(result.resets, 72);
        assert.equal(result.projectileSamples, 8);
        assert.equal(result.rendererSamples, 12);
        assert.equal(result.occlusionSamples, 12);
        assert.equal(result.plasmaSamples, 2);
        assert.equal(result.plasmaMotionSamples, 16);
        console.log(
            `PASS: ${name} generated airborne enemies, source phases, palette, reset and foreground: ${JSON.stringify(result)}.`,
        );
    } finally {
        await page.close();
    }
}
