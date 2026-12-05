import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { Graphics } from '../../src/types/graphics.ts';
import type { GameState, World } from '../../src/types/game.ts';
import { serveReferenceModules } from './reference-mode.ts';
import { openSettings, closeSettings, openHome } from './navigation.ts';
import { checkRemasteredLayout } from './remastered-layout.ts';
import { checkRemasteredSpheres } from './remastered-spheres.ts';
import { checkRemasteredExhaust } from './remastered-exhaust.ts';
import { checkRemasteredStartup } from './remastered-startup.ts';
import { checkRemasteredColumn } from './remastered-column.ts';
import { checkRemasteredEnemies } from './remastered-enemies.ts';
import { checkRemasteredOperationsScene } from './remastered-operations-scene.ts';
import { checkRemasteredOperationsSprites } from './remastered-operations-sprites.ts';
import { checkRemasteredPortal } from './remastered-portal.ts';
import { checkRemasteredObjects } from './remastered-objects.ts';
import { checkRemasteredArmor } from './remastered-armor.ts';
import { checkRemasteredOcclusion } from './remastered-occlusion.ts';
import { checkRemasteredHeroMotion } from './remastered-hero-motion.ts';
import { checkRemasteredMuzzle } from './remastered-muzzle.ts';

export async function checkRemasteredArtwork(browser: Browser, name: string) {
    await checkRemasteredMuzzle(browser, name);
    await checkRemasteredHeroMotion(browser, name);
    await checkRemasteredOcclusion(browser, name);
    await checkRemasteredArmor(browser, name);
    await checkRemasteredPortal(browser, name);
    await checkRemasteredObjects(browser, name);
    await checkRemasteredOperationsScene(browser, name);
    await checkRemasteredOperationsSprites(browser, name);
    await checkRemasteredEnemies(browser, name);
    await checkRemasteredColumn(browser, name);
    await checkRemasteredStartup(browser, name);
    await checkRemasteredExhaust(browser, name);
    await checkRemasteredSpheres(browser, name);
    await checkRemasteredLayout(browser, name);
    const page = await browser.newPage();
    await serveReferenceModules(page);
    const requests: string[] = [];
    const errors: string[] = [];
    page.on('request', (request) => {
        if (request.url().includes('/remastered/art/')) requests.push(request.url());
    });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('https://mc.yandex.ru/**', (route) =>
        route.fulfill({ status: 204, body: '' }),
    );
    try {
        await page.goto('http://127.0.0.1:8091/');
        await page.locator('[data-platform="retro"][aria-disabled="false"]').waitFor();
        assert.equal(requests.length, 0, 'Landing must not request Remastered atlases');
        await page.goto('http://127.0.0.1:8091/?platform=zx-spectrum');
        await page.locator('#new-game:not([disabled])').waitFor({ state: 'attached' });
        assert.equal(requests.length, 0, 'Retro must not request Remastered atlases');
        await openSettings(page);
        await page.locator('#graphics-mode').selectOption('remastered');
        await page.waitForFunction(
            () => document.getElementById('game')?.dataset.graphics === 'remastered',
        );
        assert.equal(
            requests.length,
            12,
            'Selected Remastered loads four PNG sprite atlases, four JPEG space pages, two solar JPEGs and two alpha masks',
        );
        assert.ok(
            requests.every((url) => new URL(url).searchParams.has('v')),
            'Atlas URLs are content-versioned',
        );
        await page.locator('#graphics-mode').selectOption('retro');
        await page.locator('#graphics-mode').selectOption('remastered');
        await closeSettings(page);
        assert.equal(requests.length, 12, 'Repeated selection shares the decoded artwork');
        const result = await page.evaluate(async () => {
            const [
                { createRemasteredRenderer },
                { createState },
                { loadRemasteredArtwork },
                { createRemasteredArt },
                { getHeroPose },
                scene,
                { createRemasteredLayerCache },
                world,
                graphics,
            ] = await Promise.all([
                import(new URL('./view/remastered-renderer.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-renderer.ts')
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
                import(new URL('./view/hero-motion.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/hero-motion.ts')
                >,
                import(new URL('./view/remastered-scene.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-scene.ts')
                >,
                import(new URL('./view/remastered-cache.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-cache.ts')
                >,
                fetch('./data/world.json').then((response) => response.json() as Promise<World>),
                fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                    (response) => response.json() as Promise<Graphics>,
                ),
            ]);
            const artwork = await loadRemasteredArtwork(document);
            if (!artwork) throw Error('Local artwork could not be decoded');
            const art = createRemasteredArt(document, artwork);
            const portrait = document.createElement('canvas');
            const wholeHero = document.createElement('canvas');
            portrait.width = wholeHero.width = 256;
            portrait.height = wholeHero.height = 256;
            const portraitPaint = portrait.getContext('2d')!;
            const wholePaint = wholeHero.getContext('2d')!;
            for (const paint of [portraitPaint, wholePaint]) {
                if (paint === wholePaint) {
                    paint.fillStyle = '#080c13';
                    paint.fillRect(0, 0, 256, 256);
                }
                paint.setTransform(4, 0, 0, 4, 128, 128);
            }
            // Independently sample the complete saved portrait, including its pelvic armor.
            portraitPaint.drawImage(artwork.hero, 34, 28, 457, 454, -7, -15.2, 20.8, 18.2);
            art.drawHero(wholePaint, getHeroPose('idle', 0, 1, 'remastered'), false, false);
            const pelvis = portraitPaint.getImageData(132, 134, 8, 5).data;
            const actualPelvis = wholePaint.getImageData(132, 134, 8, 5).data;
            let opaquePelvisPixels = 0;
            for (let offset = 0; offset < pelvis.length; offset += 4) {
                // Transparent leg openings must reveal legs, not match an empty backdrop.
                if (pelvis[offset + 3] < 250) continue;
                opaquePelvisPixels++;
                if (
                    [0, 1, 2].some(
                        (channel) =>
                            Math.abs(pelvis[offset + channel] - actualPelvis[offset + channel]) > 6,
                    )
                )
                    throw Error(
                        'The complete torso/pelvis is clipped or disconnected from its legs',
                    );
            }
            if (opaquePelvisPixels < 20)
                throw Error('The portrait fixture must cover solid pelvic armor');
            const hitPose = getHeroPose('death', 0, 1, 'remastered');
            const hitCanvas = document.createElement('canvas');
            hitCanvas.width = hitCanvas.height = 256;
            const hitPaint = hitCanvas.getContext('2d')!;
            function hitFrame(scale: number, direction: number, omitted?: boolean) {
                hitPaint.setTransform(1, 0, 0, 1, 0, 0);
                hitPaint.clearRect(0, 0, 256, 256);
                hitPaint.translate(128, 96);
                hitPaint.scale(scale * direction, scale);
                art.drawHero(
                    hitPaint,
                    {
                        ...hitPose,
                        legs: hitPose.legs.filter((leg) => leg.far !== omitted),
                    },
                    false,
                    true,
                );
                return hitPaint.getImageData(0, 0, 256, 256).data;
            }
            for (const scale of [2, 4]) {
                for (const direction of [-1, 1]) {
                    const bothLegs = hitFrame(scale, direction);
                    for (const leg of hitPose.legs) {
                        const withoutLeg = hitFrame(scale, direction, leg.far);
                        let visibleBoot = 0;
                        const x = Math.round(128 + leg.ankle.x * scale * direction);
                        const y = Math.round(96 + leg.ankle.y * scale);
                        for (let yy = y - scale; yy <= y + 2 * scale; yy++) {
                            for (let xx = x - 2 * scale; xx <= x + 3 * scale; xx++) {
                                const offset = (yy * 256 + xx) * 4;
                                if (
                                    [0, 1, 2, 3].some(
                                        (channel) =>
                                            Math.abs(
                                                bothLegs[offset + channel] -
                                                    withoutLeg[offset + channel],
                                            ) > 8,
                                    )
                                )
                                    visibleBoot++;
                            }
                        }
                        if (visibleBoot < scale * scale * 2)
                            throw Error(`Hit pose hides the ${leg.far ? 'far' : 'near'} boot`);
                    }
                }
            }
            const gunCanvas = document.createElement('canvas');
            gunCanvas.width = 1024;
            gunCanvas.height = 704;
            const gunPaint = gunCanvas.getContext('2d', { alpha: false })!;
            gunPaint.scale(4, 4);
            const gunCache = createRemasteredLayerCache(document, 4);
            const gunState = createState(world);
            gunState.objects = gunState.objects.filter((object) => object.type === 3);
            const originalGunState = JSON.stringify(gunState);
            function gunFrame(phase: number) {
                const sample = {
                    ...gunState,
                    objects: gunState.objects.map((object) => ({ ...object, phase })),
                };
                scene.drawRemasteredScene(gunPaint, sample, graphics, 0, gunCache, art);
                scene.drawRemasteredForeground(gunPaint, sample, 0, gunCache, art);
                const data = gunPaint.getImageData(160 * 4, 112 * 4, 20 * 4, 8 * 4).data;
                let left = Infinity;
                for (let offset = 0; offset < data.length; offset += 4)
                    if (data[offset] > 120 && data[offset + 1] > 100 && data[offset + 2] < 180)
                        left = Math.min(left, ((offset / 4) % 80) / 4);
                return { left, body: gunPaint.getImageData(182 * 4, 104 * 4, 26 * 4, 40 * 4).data };
            }
            const extended = gunFrame(1),
                retracted = gunFrame(8),
                restored = gunFrame(1);
            if (
                !Number.isFinite(extended.left) ||
                !Number.isFinite(retracted.left) ||
                Math.abs(retracted.left - extended.left - 7) > 0.5
            )
                throw Error(
                    `Textured turret barrel does not retract: ${extended.left} -> ${retracted.left}`,
                );
            if (
                extended.body.some(
                    (channel, index) => Math.abs(channel - retracted.body[index]) > 1,
                )
            )
                throw Error('Turret recoil moved its fixed housing or pedestal');
            if (restored.left !== extended.left || JSON.stringify(gunState) !== originalGunState)
                throw Error('Turret recoil did not restore or mutated the model');
            gunCache.reset();
            const { createRemasteredSprites } = (await import(
                new URL('./view/remastered-sprites.js', document.baseURI).href
            )) as typeof import('../../src/view/remastered-sprites.ts');
            const sprites = createRemasteredSprites(graphics);
            const actorCanvas = document.createElement('canvas');
            actorCanvas.width = actorCanvas.height = 256;
            const actorPaint = actorCanvas.getContext('2d')!;
            let lastPhase = -1;
            const drawHero = art.drawHero;
            art.drawHero = function (context, pose, armored, death) {
                lastPhase = pose.phase;
                drawHero(context, pose, armored, death);
            };
            for (let tick = 0; tick <= 10; tick++) {
                const sample = { ...gunState, tick, player: { ...gunState.player, x: 16 + tick } };
                sprites.observe(sample, []);
                sprites.draw(actorPaint, sample, (tick * 1000) / 30, 1, art);
            }
            art.drawHero = drawHero;
            if (Math.abs(lastPhase - 0.625) > 1e-7)
                throw Error(`Remastered gait still cycles too fast after 20px: ${lastPhase}`);
            sprites.reset();
            const probe = document.createElement('canvas');
            probe.width = probe.height = 256;
            const paint = probe.getContext('2d')!;
            for (const sprite of ['portal', 'gantry', 'generator'] as const) {
                paint.clearRect(0, 0, 256, 256);
                art.draw(paint, sprite, { x: 0, y: 0, w: 100, h: 150 });
                if (paint.getImageData(50, sprite === 'generator' ? 50 : 80, 1, 1).data[3] !== 0)
                    throw Error(`${sprite} has an opaque opening`);
            }
            for (let phase = 0; phase < 100; phase++) {
                paint.setTransform(1, 0, 0, 1, 0, 0);
                paint.clearRect(0, 0, 256, 256);
                paint.setTransform(4, 0, 0, 4, 128, 128);
                art.drawHero(
                    paint,
                    getHeroPose('walk', phase / 100, 1, 'remastered'),
                    false,
                    false,
                );
                const below = paint.getImageData(0, 193, 256, 63).data;
                if (below.some((value, index) => index % 4 === 3 && value > 8))
                    throw Error(`Textured boot crosses the collision floor at phase ${phase}`);
                const contact = paint.getImageData(0, 188, 256, 4).data;
                if (!contact.some((value, index) => index % 4 === 3 && value > 64))
                    throw Error(`Textured boots float above the floor at phase ${phase}`);
            }
            art.reset();
            const portalState = createState(world, { screenIndex: 2 });
            const portalCanvas = document.createElement('canvas');
            portalCanvas.width = 1024;
            portalCanvas.height = 704;
            const portalContext = portalCanvas.getContext('2d', { alpha: false })!;
            portalContext.scale(4, 4);
            function portalPixels(time: number) {
                scene.drawRemasteredScene(
                    portalContext,
                    portalState,
                    graphics,
                    time,
                    undefined,
                    art,
                );
                scene.drawRemasteredForeground(portalContext, portalState, time, undefined, art);
                return portalContext.getImageData(40 * 4, 112 * 4, 16 * 4, 24 * 4).data;
            }
            const early = portalPixels(0),
                later = portalPixels(1000);
            let scanPixels = 0;
            for (let offset = 0; offset < early.length; offset += 4)
                if (
                    [0, 1, 2].some(
                        (channel) =>
                            Math.abs(early[offset + channel] - later[offset + channel]) > 10,
                    )
                )
                    scanPixels++;
            if (scanPixels < 80)
                throw Error(`Textured portal lost its animated scan: ${scanPixels} changed pixels`);
            const canvas = document.createElement('canvas');
            const renderer = createRemasteredRenderer(canvas, graphics);
            const state = createState(world);
            renderer.render(state);
            const context = canvas.getContext('2d')!;
            const before = context.getImageData(0, 0, canvas.width, canvas.height).data;
            if (before.some((channel, index) => index % 4 !== 3 && channel > 0))
                throw Error('Uninitialized Remastered must not draw a procedural substitute');
            renderer.setArtwork(artwork);
            renderer.render(state);
            const after = context.getImageData(0, 0, canvas.width, canvas.height).data;
            let changed = 0;
            for (let index = 0; index < before.length; index += 4)
                if (
                    [0, 1, 2].some(
                        (channel) =>
                            Math.abs(before[index + channel] - after[index + channel]) > 20,
                    )
                )
                    changed++;
            if (changed < 60000)
                throw Error(`Reference artwork did not replace scenery: ${changed} changed pixels`);
            let screens = 0;
            for (let screenIndex = 0; screenIndex < 125; screenIndex++) {
                const state = createState(world, { screenIndex });
                const model = JSON.stringify(state);
                renderer.render(state);
                renderer.render({ ...state, tick: 12 }, 0, 0.5);
                if (JSON.stringify(state) !== model)
                    throw Error(`Artwork mutated screen ${screenIndex + 1}`);
                screens++;
            }
            renderer.reset();
            renderer.render(state);
            const reset = context.getImageData(0, 0, canvas.width, canvas.height).data;
            if (after.some((channel, index) => Math.abs(channel - reset[index]) > 1))
                throw Error('Reset lost installed artwork or retained a stale scene');
            renderer.reset();
            let cachedFrames = 0;
            for (const scale of [2, 4] as const) {
                const cache = createRemasteredLayerCache(document, scale);
                function target(cached: boolean) {
                    const surface = document.createElement('canvas');
                    surface.width = 256 * scale;
                    surface.height = 176 * scale;
                    const context = surface.getContext('2d', { alpha: false })!;
                    return (state: GameState) => {
                        context.setTransform(scale, 0, 0, scale, 0, 0);
                        scene.drawRemasteredScene(
                            context,
                            state,
                            graphics,
                            0,
                            cached ? cache : undefined,
                            art,
                        );
                        scene.drawRemasteredForeground(
                            context,
                            state,
                            0,
                            cached ? cache : undefined,
                            art,
                        );
                        return context.getImageData(0, 0, surface.width, surface.height).data;
                    };
                }
                const plain = target(false),
                    cached = target(true);
                for (const screenIndex of [0, 1, 2, 5, 26, 52, 100, 124]) {
                    const source = createState(world, { screenIndex });
                    const supply = source.objects.find((object) => [7, 8].includes(object.type));
                    const obstacle = source.screen.tiles.find(
                        (tile) =>
                            tile?.instance !== undefined &&
                            [21, 22, 24, 25, 27, 34].includes(tile.block),
                    );
                    const variants = [source, source];
                    if (supply)
                        variants.push({
                            ...source,
                            objects: source.objects.map((object) =>
                                object === supply ? { ...object, active: false } : object,
                            ),
                        });
                    if (obstacle) variants.push({ ...source, destroyed: [obstacle.instance!] });
                    for (const state of variants) {
                        const expected = plain(state),
                            actual = cached(state);
                        if (
                            expected.some((channel, index) => Math.abs(channel - actual[index]) > 8)
                        )
                            throw Error(
                                `Cached reference art differs on screen ${screenIndex + 1}, scale ${scale}`,
                            );
                        cachedFrames++;
                    }
                }
                cache.reset();
            }
            art.reset();
            return { changed, screens, cachedFrames };
        });
        assert.equal(result.screens, 125);
        assert.deepEqual(errors, []);
        console.log(
            `PASS: ${name} reference artwork: ${result.changed} changed pixels, ${result.screens} screens, ${result.cachedFrames} cached frames, clear openings, grounded rig and lazy versioned loading.`,
        );
    } finally {
        await page.close();
    }
    for (const scenario of ['legacy', 'missing', 'malformed', 'late', 'disposed'] as const) {
        const page = await browser.newPage();
        if (scenario === 'malformed') await serveReferenceModules(page);
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.route('https://mc.yandex.ru/**', (route) =>
            route.fulfill({ status: 204, body: '' }),
        );
        let release = () => {};
        const gate = new Promise<void>((resolve) => {
            release = resolve;
        });
        if (scenario !== 'legacy')
            await page.route('**/remastered/art/objects.png*', async (route) => {
                if (scenario === 'missing') await route.fulfill({ status: 503, body: '' });
                else if (scenario === 'malformed')
                    await route.fulfill({
                        contentType: 'image/png',
                        body: Buffer.from(
                            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4////fwAJ+wP9KobjigAAAABJRU5ErkJggg==',
                            'base64',
                        ),
                    });
                else {
                    await gate;
                    await route.continue();
                }
            });
        try {
            const deferred = scenario === 'late' || scenario === 'disposed';
            await page.goto(
                'http://127.0.0.1:8091/?platform=' +
                    (deferred ? 'zx-spectrum' : 'remastered') +
                    (scenario === 'legacy' ? '&legacy=1' : ''),
            );
            if (scenario === 'missing' || scenario === 'malformed') {
                await page
                    .locator('#overlay-copy')
                    .filter({ hasText: 'Could not load Remastered artwork' })
                    .waitFor({ state: 'attached' });
                assert.equal(await page.locator('#new-game').isDisabled(), true);
                assert.deepEqual(errors, [], scenario);
                continue;
            }
            await page.locator('#new-game:not([disabled])').waitFor({ state: 'attached' });
            if (deferred) {
                await openSettings(page);
                const requested = page.waitForRequest((request) =>
                    request.url().includes('/remastered/art/objects.png'),
                );
                await page.locator('#graphics-mode').selectOption('remastered');
                await requested;
                if (scenario === 'late') {
                    await page.locator('#graphics-mode').selectOption('retro');
                    await page.waitForFunction(
                        () => document.getElementById('game')?.dataset.graphics === 'retro',
                    );
                } else {
                    await openHome(page);
                    await page
                        .locator('#home-panel')
                        .getByRole('button', { name: 'Platforms', exact: true })
                        .click();
                    await page.locator('#platform-picker').waitFor();
                }
                const completed = page.waitForResponse((response) =>
                    response.url().includes('/remastered/art/objects.png'),
                );
                release();
                await (await completed).finished();
                await page.evaluate(
                    () =>
                        new Promise((resolve) =>
                            requestAnimationFrame(() => requestAnimationFrame(resolve)),
                        ),
                );
                if (scenario === 'late')
                    assert.equal(
                        await page.locator('#game').getAttribute('data-graphics'),
                        'retro',
                    );
                else
                    assert.equal(
                        await page.locator('#game').count(),
                        0,
                        'Late image may not recreate a disposed game',
                    );
            } else {
                assert.equal(
                    await page.locator('#game').getAttribute('data-graphics'),
                    'remastered',
                );
                assert.ok(
                    await page.locator('#game').evaluate((canvas: HTMLCanvasElement) => {
                        const data = canvas
                            .getContext('2d')!
                            .getImageData(0, 0, canvas.width, canvas.height).data;
                        return data.some((value, index) => index % 4 !== 3 && value > 64);
                    }),
                    'Loaded artwork must leave a visible game',
                );
            }
            assert.deepEqual(errors, [], scenario);
        } catch (error) {
            const status = await page.locator('body').innerText();
            throw new Error(
                `${name} artwork ${scenario}: ${JSON.stringify({ errors, status: status.slice(0, 1800) })}`,
                { cause: error },
            );
        } finally {
            release();
            await page.close();
        }
    }
    console.log(
        `PASS: ${name} reference artwork legacy, missing/malformed errors, newer selection and disposal.`,
    );
}
