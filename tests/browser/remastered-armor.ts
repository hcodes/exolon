import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { World } from '../../src/types/game.ts';
import type { Graphics } from '../../src/types/graphics.ts';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkRemasteredArmor(browser: Browser, name: string): Promise<void> {
    const page = await browser.newPage();
    await serveReferenceModules(page);
    try {
        await page.route('https://mc.yandex.ru/**', (route) =>
            route.fulfill({ status: 204, body: '' }),
        );
        await page.goto('http://127.0.0.1:8091/');
        const result = await page.evaluate(async () => {
            const [
                { loadRemasteredArtwork },
                { createRemasteredArt },
                { drawAstronaut },
                { getHeroPose },
                { createRemasteredSprites },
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
                import(new URL('./view/astronaut.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/astronaut.ts')
                >,
                import(new URL('./view/hero-motion.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/hero-motion.ts')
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
            const loadedImages = await loadRemasteredArtwork(document);
            if (!loadedImages) throw Error('Hero atlas must decode');
            const images = loadedImages;
            const art = createRemasteredArt(document, images);
            let comparisons = 0;
            let barrelSamples = 0;
            for (const scale of [2, 4])
                for (const direction of [1, -1])
                    for (const kind of ['idle', 'walk', 'crouch', 'death'] as const) {
                        const pose = getHeroPose(kind, 0.23, 1, 'remastered');
                        const poseBefore = JSON.stringify(pose);
                        function paint(armored: boolean, transparent = false) {
                            const canvas = document.createElement('canvas');
                            canvas.width = canvas.height = 80 * scale;
                            const context = canvas.getContext('2d')!;
                            if (!transparent) {
                                context.fillStyle = '#07111b';
                                context.fillRect(0, 0, canvas.width, canvas.height);
                            }
                            context.setTransform(
                                scale * direction,
                                0,
                                0,
                                scale,
                                40 * scale,
                                40 * scale,
                            );
                            let torsoDraws = 0;
                            const drawImage = context.drawImage.bind(context);
                            context.drawImage = (...args: unknown[]) => {
                                const [image, sx, sy, , , dx, dy, width] = args;
                                if (
                                    kind !== 'death' &&
                                    image === images.hero &&
                                    sy === 28 &&
                                    sx === (armored ? 547 : 34)
                                ) {
                                    const transform = context.getTransform();
                                    require(dx === -7 &&
                                        dy === -15.2 &&
                                        width === 20.8 &&
                                        Math.abs(
                                            transform.e / scale - (40 + direction * pose.body.x),
                                        ) < 0.00001 &&
                                        Math.abs(transform.f / scale - (40 + pose.body.y)) <
                                            0.00001, 'Armor moved the original native body center or upper-body viewport');
                                    torsoDraws++;
                                }
                                Reflect.apply(drawImage, context, args);
                            };
                            if (transparent) art.drawHero(context, pose, armored, false);
                            else
                                drawAstronaut(context, pose, {
                                    armored,
                                    death: kind === 'death',
                                    art,
                                });
                            require(kind === 'death' ||
                                torsoDraws ===
                                    1, 'Living suit must draw exactly one torso at its original native center');
                            return context.getImageData(0, 0, canvas.width, canvas.height).data;
                        }
                        const normal = paint(false);
                        const armored = paint(true);
                        function colors(pixels: Uint8ClampedArray) {
                            let green = 0;
                            let gold = 0;
                            for (let offset = 0; offset < pixels.length; offset += 4) {
                                const r = pixels[offset],
                                    g = pixels[offset + 1],
                                    b = pixels[offset + 2];
                                if (g > 60 && g > r * 1.2 && g > b * 1.3) green++;
                                if (r > 70 && g > 60 && r > b * 1.25 && g > b * 1.1) gold++;
                            }
                            return { green, gold };
                        }
                        const originalColors = colors(normal);
                        const armorColors = colors(armored);
                        let changed = 0;
                        for (let offset = 0; offset < normal.length; offset += 4)
                            if (
                                [0, 1, 2].some(
                                    (channel) =>
                                        Math.abs(
                                            normal[offset + channel] - armored[offset + channel],
                                        ) > 40,
                                )
                            )
                                changed++;
                        require(armorColors.green > originalColors.green + 12 * scale * scale &&
                            armorColors.gold > originalColors.gold + 6 * scale * scale &&
                            changed >
                                64 *
                                    scale *
                                    scale, `Armor barely changes ${kind} at ${scale}x direction ${direction}: normal green/gold ${originalColors.green}/${originalColors.gold}, armored ${armorColors.green}/${armorColors.gold}, changed ${changed}`);
                        require(JSON.stringify(pose) ===
                            poseBefore, 'Armor rendering changed original body center or gait joints');
                        if (kind !== 'death') {
                            const pixels = paint(true, true);
                            const lean = pose.body.lean;
                            // Independently measured final muzzle ends in body space.
                            // Upper alpha band [-2.427,-0.926], lower [2.911,4.429].
                            function alphaAt(localY: number) {
                                const x =
                                    (40 +
                                        direction *
                                            (pose.body.x +
                                                13 * Math.cos(lean) -
                                                localY * Math.sin(lean))) *
                                    scale;
                                const y =
                                    (40 +
                                        pose.body.y +
                                        13 * Math.sin(lean) +
                                        localY * Math.cos(lean)) *
                                    scale;
                                let maximum = 0;
                                for (const dx of [-1, 0])
                                    for (const dy of [-1, 0]) {
                                        const offset =
                                            ((Math.floor(y) + dy) * 80 * scale +
                                                Math.floor(x) +
                                                dx) *
                                                4 +
                                            3;
                                        maximum = Math.max(maximum, pixels[offset]);
                                    }
                                return maximum;
                            }
                            const upper = alphaAt(-2);
                            const lower = alphaAt(4);
                            const opening = alphaAt(1);
                            require(upper > 200 &&
                                lower > 200 &&
                                opening <
                                    8, `Double-barrel silhouette failed for ${kind} at ${scale}x direction ${direction}: upper/lower/gap alpha ${upper}/${lower}/${opening}`);
                            barrelSamples += 3;
                        }
                        comparisons++;
                    }
            const state = createState(world);
            state.objects = [];
            const sprites = createRemasteredSprites(graphics);
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 176;
            const context = canvas.getContext('2d')!;
            const observed: boolean[] = [];
            const drawHero = art.drawHero.bind(art);
            art.drawHero = (paint, pose, armored, death) => {
                observed.push(armored);
                drawHero(paint, pose, armored, death);
            };
            for (const exoskeleton of [false, true, false]) {
                const sample = { ...state, exoskeleton };
                const before = JSON.stringify(sample);
                sprites.reset();
                sprites.observe(sample, []);
                sprites.draw(context, sample, 0, 0, art);
                require(JSON.stringify(sample) ===
                    before, 'Armor presentation changed model state');
                require(observed.at(-1) ===
                    exoskeleton, 'Displayed armor disagrees with model exoskeleton flag');
            }
            sprites.reset();
            art.reset();
            return { comparisons, flags: observed.length, barrelSamples };
        });
        assert.equal(result.comparisons, 16);
        assert.equal(result.flags, 3);
        assert.equal(result.barrelSamples, 36);
        console.log(
            `PASS: ${name} armor: ${result.comparisons} visible green/gold pose comparisons and ${result.flags} model-driven suit states, ${result.barrelSamples} measured muzzle samples.`,
        );
    } finally {
        await page.close();
    }
}
