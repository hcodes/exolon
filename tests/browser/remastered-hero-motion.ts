import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { World } from '../../src/types/game.ts';
import type { Graphics, HeroPose } from '../../src/types/graphics.ts';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkRemasteredHeroMotion(browser: Browser, name: string) {
    const page = await browser.newPage();
    await serveReferenceModules(page);
    try {
        await page.goto('http://127.0.0.1:8091/');
        const result = await page.evaluate(async () => {
            const [
                { loadRemasteredArtwork },
                { createRemasteredArt },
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
                import(new URL('./view/remastered-sprites.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-sprites.ts')
                >,
                import(new URL('./model/state.js', document.baseURI).href) as Promise<
                    typeof import('../../src/model/state.ts')
                >,
                fetch('./data/world.json').then((response) => response.json() as Promise<World>),
                fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                    (response) => response.json() as Promise<Graphics>,
                ),
            ]);
            function require(condition: boolean, message: string) {
                if (!condition) throw Error(message);
            }
            const images = await loadRemasteredArtwork(document);
            if (!images) throw Error('Hero artwork must decode');
            const art = createRemasteredArt(document, images);
            let observed: HeroPose | undefined;
            const drawHero = art.drawHero.bind(art);
            art.drawHero = (context, pose, armored, death) => {
                observed = pose;
                drawHero(context, pose, armored, death);
            };
            let comparisons = 0;
            const preview = document.createElement('canvas');
            preview.width = 1100;
            preview.height = 180;
            const previewContext = preview.getContext('2d')!;
            previewContext.fillStyle = '#07111b';
            previewContext.fillRect(0, 0, preview.width, preview.height);
            let previewColumn = 0;
            for (const scale of [2, 4])
                for (const direction of [1, -1])
                    for (const armored of [false, true]) {
                        const state = createState(world);
                        state.status = 'playing';
                        state.objects = [];
                        state.invulnerable = 0;
                        state.exoskeleton = armored;
                        Object.assign(state.player, {
                            x: 32,
                            y: 80,
                            direction,
                            jump: -1,
                            falling: false,
                            duck: false,
                        });
                        const sprites = createRemasteredSprites(graphics);
                        const canvas = document.createElement('canvas');
                        canvas.width = 256 * scale;
                        canvas.height = 176 * scale;
                        const context = canvas.getContext('2d')!;
                        function paint(fraction: number, label = '') {
                            context.clearRect(0, 0, canvas.width, canvas.height);
                            context.setTransform(scale, 0, 0, scale, 0, 0);
                            sprites.draw(context, state, 0, fraction, art);
                            const pixels = context.getImageData(
                                48 * scale,
                                60 * scale,
                                64 * scale,
                                64 * scale,
                            ).data;
                            let hash = 2166136261;
                            for (const value of pixels)
                                hash = Math.imul(hash ^ value, 16777619) >>> 0;
                            if (label && scale === 4 && direction === 1 && !armored) {
                                previewContext.drawImage(
                                    canvas,
                                    54 * scale,
                                    72 * scale,
                                    44 * scale,
                                    48 * scale,
                                    previewColumn * 100 + 6,
                                    20,
                                    88,
                                    96,
                                );
                                previewContext.fillStyle = '#f0ead6';
                                previewContext.font = '12px sans-serif';
                                previewContext.fillText(label, previewColumn++ * 100 + 4, 155);
                            }
                            comparisons++;
                            return { hash, pose: observed! };
                        }
                        function step(duck: boolean, jump = -1) {
                            state.tick++;
                            state.player.duck = duck;
                            state.player.jump = jump;
                            sprites.observe(state);
                        }
                        sprites.observe(state);
                        const idle = paint(1, 'Standing');
                        step(true);
                        require(paint(0).hash === idle.hash, 'Crouch starts without a pose snap');
                        const early = paint(0.5, 'Lowering');
                        const later = paint(1);
                        require(early.hash !== idle.hash &&
                            early.hash !== later.hash, 'Crouch has visible sub-tick frames');
                        step(true);
                        paint(1, 'Half crouch');
                        step(true);
                        const crouch = paint(1, 'Crouched');
                        require(crouch.pose.body.y === 5, 'Crouch reaches the original height');
                        step(false);
                        require(paint(0).hash ===
                            crouch.hash, 'Standing starts at the crouched pose');
                        paint(1, 'Rising');
                        step(false);
                        step(false);
                        require(paint(1).hash ===
                            idle.hash, 'Standing settles at the original pose');
                        step(false, 1);
                        paint(0.5, 'Takeoff');
                        for (let phase = 2; phase <= 9; phase++) step(false, phase);
                        const apex = paint(1, 'Apex');
                        for (let phase = 10; phase <= 20; phase++) step(false, phase);
                        const descent = paint(1, 'Descent');
                        require(apex.hash !== descent.hash, 'Jump legs extend before landing');
                        step(false);
                        require(paint(0).hash ===
                            descent.hash, 'Landing starts without a pose snap');
                        step(false);
                        paint(1, 'Landing');
                        const frozen = paint(0.5);
                        const before = JSON.stringify(state);
                        require(paint(0.5).hash ===
                            frozen.hash, 'Paused rendering freezes the pose');
                        require(JSON.stringify(state) === before, 'Drawing cannot alter gameplay');
                        step(false);
                        step(false);
                        step(false);
                        require(paint(1, 'Recovered').hash ===
                            idle.hash, 'Landing recovers completely');
                        state.screenIndex++;
                        state.player.duck = true;
                        sprites.observe(state);
                        require(paint(0).pose.body.y === 5, 'Screen change clears posture history');
                        sprites.reset();
                    }
            document.body.replaceChildren(preview);
            return comparisons;
        });
        assert.equal(result, 144);
        await page.locator('canvas').screenshot({ path: '.cache/remastered-hero-motion.png' });
        console.log(
            `PASS: ${name} Remastered crouch/jump/landing frames, both suits/directions/scales, pause and reset (${result} renders).`,
        );
    } finally {
        await page.close();
    }
}
