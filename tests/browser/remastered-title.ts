import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { Graphics } from '../../src/types/graphics.ts';
import { serveReferenceModules } from './reference-mode.ts';
import { checkSolarArtwork } from './solar-artwork.ts';

export async function checkRemasteredTitle(browser: Browser, name: string) {
    await checkSolarArtwork(browser, name);
    const page = await browser.newPage({ reducedMotion: 'no-preference' });
    await serveReferenceModules(page);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('https://mc.yandex.ru/**', (route) =>
        route.fulfill({ status: 204, body: '' }),
    );
    try {
        await page.goto('http://127.0.0.1:8091/?platform=remastered');
        await page.locator('#new-game:not([disabled])').waitFor({ state: 'attached' });
        const result = await page.evaluate(async () => {
            const [loader, rendererModule, graphics] = await Promise.all([
                import(
                    new URL('./services/remastered-artwork.js', document.baseURI).href
                ) as Promise<typeof import('../../src/services/remastered-artwork.ts')>,
                import(new URL('./view/remastered-renderer.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-renderer.ts')
                >,
                fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                    (response) => response.json() as Promise<Graphics>,
                ),
            ]);
            const loadedImages = await loader.loadRemasteredArtwork(document);
            if (!loadedImages) throw Error('Remastered artwork must decode');
            const solarImages = await loader.loadRemasteredSpaceArtwork(document, loadedImages);
            if (!solarImages?.solarSystem || !solarImages.moon)
                throw Error('Detailed solar and Moon artwork must decode');
            const images = solarImages;
            const { drawRemasteredBlackHole } = (await import(
                new URL('./view/remastered-black-hole.js', document.baseURI).href
            )) as typeof import('../../src/view/remastered-black-hole.ts');
            const vectorCanvas = document.createElement('canvas');
            vectorCanvas.width = 1024;
            vectorCanvas.height = 768;
            const vector = vectorCanvas.getContext('2d')!;
            vector.scale(4, 4);
            function vectorFrame(time: number) {
                vector.clearRect(0, 0, 256, 192);
                drawRemasteredBlackHole(vector, time);
                return vector.getImageData(0, 0, 1024, 768).data;
            }
            const vectorStart = vectorFrame(0);
            let transparentCore = 0;
            let corePixels = 0;
            let frontLeft = 1024;
            let frontRight = 0;
            for (let y = 47 * 4; y < 86 * 4; y++) {
                for (let x = 108 * 4; x < 148 * 4; x++) {
                    const radius = Math.hypot(x / 4 - 128, y / 4 - 63);
                    if (radius < 6 || radius > 15) continue;
                    corePixels++;
                    if (vectorStart[(y * 1024 + x) * 4 + 3] < 64) transparentCore++;
                }
            }
            if (transparentCore < corePixels * 0.6)
                throw Error(
                    'The wireframe must leave the background visible without an opaque sphere',
                );
            for (let y = 78 * 4; y < 86 * 4; y++) {
                for (let x = 12 * 4; x < 244 * 4; x++) {
                    if (vectorStart[(y * 1024 + x) * 4 + 3] <= 32) continue;
                    frontLeft = Math.min(frontLeft, x);
                    frontRight = Math.max(frontRight, x);
                }
            }
            if (frontRight - frontLeft < 100 * 4)
                throw Error('The funnel must open toward the viewer with a broad near rim');
            const vectorMoving = vectorFrame(1000);
            const vectorRepeated = vectorFrame(1000);
            if (vectorMoving.some((value, index) => value !== vectorRepeated[index]))
                throw Error('A frozen clock must keep all vector contours still');
            if (vectorMoving.filter((value, index) => value !== vectorStart[index]).length < 2000)
                throw Error('The vector grid itself must flow, independently of the planets');
            const vectorZero = vectorFrame(0);
            const vectorInvalid = vectorFrame(Number.NaN);
            if (vectorZero.some((value, index) => value !== vectorInvalid[index]))
                throw Error('An invalid vector animation clock must use the initial composition');

            const [{ createRemasteredArt }, { drawRemasteredMenu }] = await Promise.all([
                import(new URL('./view/remastered-art.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-art.ts')
                >,
                import(new URL('./view/remastered-scene.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-scene.ts')
                >,
            ]);
            const art = createRemasteredArt(document, images);
            const fallbackArt = createRemasteredArt(document, { ...images, title: undefined });
            const revealCanvas = document.createElement('canvas');
            revealCanvas.width = 1024;
            revealCanvas.height = 768;
            const revealContext = revealCanvas.getContext('2d')!;
            revealContext.scale(4, 4);
            function revealFrame(time: number, artwork = art) {
                drawRemasteredMenu(revealContext, graphics, time, {}, artwork);
                return revealContext.getImageData(0, 0, 1024, 768).data;
            }
            function visibleLetters(time: number) {
                const picture = revealFrame(time);
                const fallback = revealFrame(time, fallbackArt);
                let count = 0;
                let top = 192;
                let bottom = 0;
                for (let y = 110 * 4; y < 165 * 4; y++)
                    for (let x = 29 * 4; x < 227 * 4; x++) {
                        const offset = (y * 1024 + x) * 4;
                        if (
                            ![0, 1, 2].some(
                                (channel) =>
                                    picture[offset + channel] !== fallback[offset + channel],
                            )
                        )
                            continue;
                        count++;
                        top = Math.min(top, y / 4);
                        bottom = Math.max(bottom, y / 4);
                    }
                return { count, top, bottom };
            }
            if (visibleLetters(0).count !== 0)
                throw Error('EXOLON must start completely hidden below the reveal line');
            const emerging = visibleLetters(500);
            const raised = visibleLetters(1000);
            const complete = visibleLetters(3000);
            if (
                emerging.count < 100 ||
                raised.top >= emerging.top ||
                raised.count <= emerging.count
            )
                throw Error('EXOLON must rise progressively out of the line');
            if (emerging.bottom >= 154 || raised.bottom >= 154 || complete.bottom >= 150)
                throw Error('Hidden letters must never paint below the reveal line');
            const lineStart = revealFrame(0);
            const lineEnd = revealFrame(3000);
            const linePixel = (154 * 4 * 1024 + 128 * 4) * 4;
            if (lineStart[linePixel + 1] <= lineEnd[linePixel + 1] + 10)
                throw Error('The reveal line must disappear after the word has risen');
            const letterOrigins: number[] = [];
            const wavingArt: typeof art = {
                ...art,
                drawTitle(context, ...args) {
                    letterOrigins.push(context.getTransform().f / 4);
                    return art.drawTitle(context, ...args);
                },
            };
            function letterPositions(elapsed: number) {
                letterOrigins.length = 0;
                drawRemasteredMenu(
                    revealContext,
                    graphics,
                    0,
                    {},
                    wavingArt,
                    0,
                    undefined,
                    elapsed,
                );
                return letterOrigins.slice();
            }
            const settled = letterPositions(1400);
            const startingWave = letterPositions(1401);
            if (settled.some((y, index) => Math.abs(startingWave[index] - y) > 0.001))
                throw Error('The sine wave must start smoothly after the rise');
            const wave = letterPositions(4000);
            if (wave.length !== 6 || Math.max(...wave) - Math.min(...wave) < 2)
                throw Error('The six revealed letters must wave with different sine phases');
            const nextWave = letterPositions(4001);
            if (wave.some((y, index) => Math.abs(nextWave[index] - y) > 0.01))
                throw Error('The letter wave must move smoothly between frames');
            const repeatedWave = letterPositions(4000);
            if (wave.some((y, index) => y !== repeatedWave[index]))
                throw Error('A frozen title clock must freeze every waving letter');
            const nextCycle = letterPositions(7200);
            if (wave.some((y, index) => Math.abs(nextCycle[index] - y) > 0.0001))
                throw Error('The letter wave must follow a continuous sine cycle');
            if (letterPositions(Infinity).some((y) => y !== 113))
                throw Error('Reduced motion must keep all letters at their settled height');
            fallbackArt.reset();
            const planetFrames: { x: number; y: number; w: number; h: number; angle: number }[] =
                [];
            const tracedArt: typeof art = {
                ...art,
                draw(context, sprite, rectangle, ...rest) {
                    if (sprite === 'planet') {
                        const transform = context.getTransform();
                        const cx = rectangle.x + rectangle.w / 2;
                        const cy = rectangle.y + rectangle.h / 2;
                        const w = (rectangle.w * Math.hypot(transform.a, transform.b)) / 4;
                        const h = (rectangle.h * Math.hypot(transform.c, transform.d)) / 4;
                        planetFrames.push({
                            x: (transform.a * cx + transform.c * cy + transform.e) / 4 - w / 2,
                            y: (transform.b * cx + transform.d * cy + transform.f) / 4 - h / 2,
                            w,
                            h,
                            angle: Math.atan2(transform.b, transform.a),
                        });
                    }
                    return art.draw(context, sprite, rectangle, ...rest);
                },
            };
            const scene = document.createElement('canvas');
            scene.width = 1024;
            scene.height = 768;
            const context = scene.getContext('2d')!;
            context.scale(4, 4);
            function planets(time: number, scores = false) {
                planetFrames.length = 0;
                drawRemasteredMenu(
                    context,
                    graphics,
                    time,
                    { kind: scores ? 'scores' : 'title' },
                    tracedArt,
                );
                return planetFrames.slice();
            }
            const initialPlanets = planets(0);
            const approaching = planets(7000);
            if (initialPlanets.length !== 17 || approaching.length !== 17)
                throw Error('Planets must approach gradually before disappearing');
            if (
                [...initialPlanets, ...approaching].some((body) => Math.abs(body.w - body.h) > 1e-8)
            )
                throw Error(
                    'Title planet sprites must retain their circular proportions during flight',
                );
            function distance(planet: (typeof planetFrames)[number]) {
                return Math.hypot(planet.x + planet.w / 2 - 128, planet.y + planet.h / 2 - 63);
            }
            if (
                distance(approaching[0]) >= distance(initialPlanets[0]) ||
                approaching[0].w >= initialPlanets[0].w
            )
                throw Error('An approaching planet must move toward the hole and shrink');
            if (
                approaching.some(
                    (planet, index) => distance(planet) >= distance(initialPlanets[index]),
                )
            )
                throw Error('Every planet must start moving inward together');
            const beforeTurn = planets(6400)[0].angle;
            const afterTurn = planets(6500)[0].angle;
            if (Math.cos(afterTurn - beforeTurn) < Math.cos(0.2))
                throw Error('Spiralling planets must rotate continuously across angle boundaries');
            const consumed = planets(20000);
            if (consumed.length < 1 || consumed.length >= 17)
                throw Error('The black hole must consume planets successively');
            if (planets(30000).length !== 0)
                throw Error('Consumed planets must disappear inside the black hole');
            if (planets(0, true).length !== 0)
                throw Error('SCORE must use solar bodies instead of the decorative sprite planets');
            art.reset();
            let changed = 0;
            let green = 0;
            for (const scale of [2, 4] as const) {
                const canvas = document.createElement('canvas');
                const renderer = rendererModule.createRemasteredRenderer(canvas, graphics, scale);
                const c = canvas.getContext('2d')!;
                function intro(time: number) {
                    renderer.setArtwork({ ...images, title: undefined });
                    renderer.renderTitle(time);
                    const fallback = c.getImageData(0, 0, canvas.width, canvas.height).data;
                    renderer.setArtwork(images);
                    renderer.renderTitle(time);
                    const picture = c.getImageData(0, 0, canvas.width, canvas.height).data;
                    return picture.filter((value, index) => value !== fallback[index]).length;
                }
                if (intro(0) !== 0 || intro(50000) !== 0)
                    throw Error('Delayed artwork loading must not skip the title entrance');
                if (intro(50500) < 100 || intro(53000) < 1000)
                    throw Error('The title entrance must advance from its first visible frame');
                renderer.renderTitle(54000, { scores: true });
                if (intro(100000) !== 0 || intro(103000) < 1000)
                    throw Error('Returning from scores must replay the title entrance');
                renderer.reset();
                if (intro(200000) !== 0) throw Error('Reset must restart the title entrance');
                function pixels(time: number, scores = false) {
                    renderer.renderTitle(time + 3000, { scores });
                    return c.getImageData(0, 0, canvas.width, canvas.height).data;
                }
                renderer.setArtwork({ ...images, title: undefined });
                renderer.renderTitle(1);
                const fallback = pixels(0);
                const scores = pixels(0, true);
                renderer.setArtwork(images);
                renderer.renderTitle(1);
                const first = pixels(0);
                let gridPixels = 0;
                for (let y = 22 * scale; y < 92 * scale; y++) {
                    for (let x = 68 * scale; x < 188 * scale; x++) {
                        const offset = (y * canvas.width + x) * 4;
                        if (
                            first[offset + 1] > 50 &&
                            first[offset + 2] > 60 &&
                            first[offset + 1] > first[offset] * 1.35
                        )
                            gridPixels++;
                    }
                }
                if (gridPixels < 60 * scale * scale)
                    throw Error('The title must contain a visible cyan vector funnel');
                const later = pixels(8000);
                const repeated = pixels(8000);
                const weapon = pixels(24000);
                if (later.some((value, index) => value !== repeated[index]))
                    throw Error('An unchanged title clock must keep the image still');
                const movingStem = first.some((value, index) => {
                    const x = (Math.floor(index / 4) % canvas.width) / scale;
                    const y = Math.floor(index / 4 / canvas.width) / scale;
                    return x >= 32 && x < 35 && y >= 116 && y < 140 && value !== later[index];
                });
                if (!movingStem) throw Error('The picture must move through the title');
                const unchangedScores = pixels(0, true);
                if (scores.some((value, index) => value !== unchangedScores[index]))
                    throw Error('The scores logo must retain its existing appearance');
                const bodyFrames: { x: number; y: number; radius: number }[] = [];
                const originalScale = c.scale;
                c.scale = function (x, y) {
                    if (x === y && x >= 5) {
                        const m = c.getTransform();
                        bodyFrames.push({ x: m.e / scale, y: m.f / scale, radius: x });
                    }
                    originalScale.call(c, x, y);
                };
                function scoreFrame(time: number) {
                    bodyFrames.length = 0;
                    renderer.renderTitle(time, {
                        scores: true,
                        rows: [{ name: 'SOLAR', score: 123456 }],
                    });
                    return bodyFrames.slice();
                }
                renderer.renderTitle(99000);
                const scoreStart = scoreFrame(100000);
                if (
                    scoreStart.length !== 1 ||
                    scoreStart[0].radius !== 64 ||
                    scoreStart[0].y !== 60
                )
                    throw Error('Entering SCORE after a long title must start beside the Sun');
                const rising = scoreFrame(100100);
                if (rising[0].y >= scoreStart[0].y)
                    throw Error('The Sun must rise as the SCORE flight starts');
                const nominalSizes = [
                    [107000, 'moon'],
                    [102000, 'mercury'],
                    [105000, 'venus'],
                    [108000, 'earth'],
                ] as const;
                const radii = nominalSizes.map(([time, name]) => {
                    // Restart previews so sampling a prior body cannot change the clock origin.
                    renderer.renderTitle(99000);
                    scoreFrame(100000);
                    const frame = scoreFrame(time);
                    const body = frame.at(-1);
                    if (!body) throw Error(`Missing solar body: ${name}`);
                    return body.radius;
                });
                for (let index = 1; index < radii.length; index++)
                    if (radii[index] <= radii[index - 1])
                        throw Error('Rendered globe sizes must follow the real diameter order');
                if (scoreStart[0].radius <= radii.at(-1)!)
                    throw Error('The Sun must exceed every passing planet');
                renderer.renderTitle(99000);
                scoreFrame(100000);
                const approachingEarth = scoreFrame(108100).at(-1)!;
                const closerEarth = scoreFrame(110000).at(-1)!;
                if (closerEarth.radius <= approachingEarth.radius)
                    throw Error('Earth must visibly grow during the final camera approach');
                const finalScene = scoreFrame(114000);
                if (
                    finalScene.length !== 2 ||
                    finalScene[0].radius !== 16 ||
                    finalScene[0].x !== 25 ||
                    finalScene[0].y !== 62 ||
                    finalScene[1].radius !== 124 ||
                    finalScene[1].x !== 128 ||
                    finalScene[1].y !== 220
                )
                    throw Error(
                        'The stopped wide Earth must retain the Moon above its left horizon',
                    );
                for (const time of [115000, 117000, 120000, 124000, 130000, 135000])
                    if (JSON.stringify(scoreFrame(time)) !== JSON.stringify(finalScene))
                        throw Error(
                            'The settled Earth and Moon must remain together without outer planets',
                        );
                const moonPixels = c.getImageData(
                    15 * scale,
                    52 * scale,
                    20 * scale,
                    20 * scale,
                ).data;
                const moonColor = [0, 0, 0];
                for (let i = 0; i < moonPixels.length; i += 4)
                    for (let channel = 0; channel < 3; channel++)
                        moonColor[channel] += moonPixels[i + channel];
                if (moonColor[0] <= moonColor[2] * 1.3 || moonColor[1] <= moonColor[2] * 1.2)
                    throw Error('The Moon must appear golden yellow at both rendering scales');
                const earthPixels = c.getImageData(0, 0, canvas.width, canvas.height).data;
                for (const [x, y] of [
                    [22, 174],
                    [232, 174],
                    [36, 150],
                ]) {
                    const i = (y * scale * canvas.width + x * scale) * 4;
                    if (earthPixels[i + 2] < 35 || earthPixels[i + 2] <= earthPixels[i])
                        throw Error(
                            'The broad final Earth must have visible blue oceans at its sides',
                        );
                }
                if (JSON.stringify(scoreFrame(190000)) !== JSON.stringify(finalScene))
                    throw Error('The arrived Earth must hold without looping');
                const frozenEarth = scoreFrame(190000);
                if (JSON.stringify(scoreFrame(190000)) !== JSON.stringify(frozenEarth))
                    throw Error('Frozen SCORE frames must repeat exactly');
                if (JSON.stringify(scoreFrame(2000)) !== JSON.stringify(scoreStart))
                    throw Error('A backward clock must restart the flight safely');
                renderer.reset();
                if (JSON.stringify(scoreFrame(300000)) !== JSON.stringify(scoreStart))
                    throw Error('Renderer reset must discard the SCORE flight clock');
                for (const invalid of [NaN, -Infinity, Infinity]) {
                    renderer.reset();
                    scoreFrame(invalid);
                    if (JSON.stringify(scoreFrame(400000)) !== JSON.stringify(scoreStart))
                        throw Error('An invalid initial clock must not poison later SCORE frames');
                    if (JSON.stringify(scoreFrame(430000)) !== JSON.stringify(finalScene))
                        throw Error('SCORE must reach Earth after an invalid initial clock');
                }
                c.scale = originalScale;
                for (let offset = 0; offset < first.length; offset += 4) {
                    const x = (offset / 4) % canvas.width;
                    const y = Math.floor(offset / 4 / canvas.width);
                    const differs = [0, 1, 2].some(
                        (channel) => first[offset + channel] !== fallback[offset + channel],
                    );
                    if (!differs) continue;
                    if (x < 29 * scale || x >= 227 * scale || y < 110 * scale || y >= 150 * scale)
                        throw Error('Title artwork escaped its letter bounds');
                    // Independently measured holes in the two O glyphs.
                    if (
                        y >= 123 * scale &&
                        y < 137 * scale &&
                        ((x >= 107 * scale && x < 114 * scale) ||
                            (x >= 174 * scale && x < 181 * scale))
                    )
                        throw Error('The picture filled an O counter');
                    changed++;
                    if (
                        weapon[offset + 1] > 45 &&
                        weapon[offset + 1] > weapon[offset] * 1.25 &&
                        weapon[offset + 1] > weapon[offset + 2] * 1.2
                    )
                        green++;
                }
                renderer.reset();
            }
            const review = document.createElement('canvas');
            review.id = 'score-flight-review';
            review.width = 1536;
            review.height = 816;
            const reviewContext = review.getContext('2d')!;
            const previewCanvas = document.createElement('canvas');
            const previewRenderer = rendererModule.createRemasteredRenderer(
                previewCanvas,
                graphics,
                2,
            );
            previewRenderer.setArtwork(images);
            const stages = ['SUN', 'MERCURY', 'VENUS', 'MOON', 'EARTH APPROACH', 'EARTH + MOON'];
            const moments = [0, 2700, 5700, 8500, 11000, 14000];
            const rows = Array.from({ length: 10 }, (_, index) => ({
                name: ['EXOLON', 'PILOT', 'SOLAR'][index % 3],
                score: 999999 - index * 43210,
            }));
            for (let i = 0; i < moments.length; i++) {
                previewRenderer.reset();
                previewRenderer.renderTitle(0, { scores: true, rows });
                previewRenderer.renderTitle(moments[i], { scores: true, rows });
                const x = (i % 3) * 512;
                const y = Math.floor(i / 3) * 408;
                reviewContext.drawImage(previewCanvas, x, y);
                reviewContext.fillStyle = '#07111c';
                reviewContext.fillRect(x, y + 384, 512, 24);
                reviewContext.fillStyle = '#bdeaff';
                reviewContext.font = '14px monospace';
                reviewContext.fillText(stages[i], x + 12, y + 401);
            }
            previewRenderer.reset();
            document.body.appendChild(review);
            return { changed, green };
        });
        assert.ok(result.changed > 5000, 'The saved picture must visibly fill the logo');
        assert.ok(result.green > 100, 'The later crop must reveal the green weapon');
        await page
            .locator('#score-flight-review')
            .screenshot({ path: `/tmp/reex-score-flight-${name.toLowerCase()}.png` });
        await page.locator('#score-flight-review').evaluate((element) => element.remove());
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const still = await page.evaluate(async () => {
            const [
                { createRemasteredRenderer },
                { loadRemasteredArtwork, loadRemasteredSpaceArtwork },
                graphics,
            ] = await Promise.all([
                import(new URL('./view/remastered-renderer.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-renderer.ts')
                >,
                import(
                    new URL('./services/remastered-artwork.js', document.baseURI).href
                ) as Promise<typeof import('../../src/services/remastered-artwork.ts')>,
                fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                    (response) => response.json() as Promise<Graphics>,
                ),
            ]);
            const canvas = document.createElement('canvas');
            const renderer = createRemasteredRenderer(canvas, graphics, 4);
            const images = await loadRemasteredArtwork(document);
            if (!images) throw Error('Remastered artwork must decode');
            const enhanced = await loadRemasteredSpaceArtwork(document, images);
            if (!enhanced?.solarSystem || !enhanced.moon)
                throw Error('Detailed solar and Moon artwork must decode');
            renderer.setArtwork(enhanced);
            const c = canvas.getContext('2d')!;
            const grid: number[] = [];
            const lineTo = c.lineTo;
            function recordVectorLine(x: number, y: number) {
                if (Math.abs(c.lineWidth - 0.24) < 0.001 && typeof c.strokeStyle !== 'string')
                    grid.push(x, y);
                lineTo.call(c, x, y);
            }
            c.lineTo = recordVectorLine;
            function sample(time: number) {
                grid.length = 0;
                renderer.renderTitle(time);
                // Interior of the E stem; exclude the animated surrounding sky.
                return {
                    letters: c.getImageData(32 * 4, 116 * 4, 3 * 4, 24 * 4).data,
                    grid: grid.slice(),
                    planet: c.getImageData(229 * 4, 10 * 4, 4 * 4, 12 * 4).data,
                };
            }
            const first = sample(0);
            const next = sample(8000);
            function scorePlanet(time: number) {
                renderer.renderTitle(time, { scores: true });
                return {
                    earth: c.getImageData(32 * 4, 166 * 4, 16 * 4, 18 * 4).data,
                    moon: c.getImageData(20 * 4, 57 * 4, 10 * 4, 10 * 4).data,
                };
            }
            const firstScorePlanet = scorePlanet(0);
            const nextScorePlanet = scorePlanet(8000);
            renderer.reset();
            return (
                first.grid.length > 100 &&
                (['earth', 'moon'] as const).every((body) =>
                    firstScorePlanet[body].every(
                        (value, index) => value === nextScorePlanet[body][index],
                    ),
                ) &&
                (['letters', 'grid', 'planet'] as const).every((part) =>
                    first[part].every((value, index) => value === next[part][index]),
                )
            );
        });
        assert.ok(still, 'Reduced motion freezes the title picture, black hole and score planets');
        assert.deepEqual(errors, []);
        await page.screenshot({ path: `/tmp/reex-remastered-title-${name.toLowerCase()}.png` });
        console.log(
            `PASS: ${name} Remastered title rise, smooth sine-wave letters, disappearing line, artwork, animated vector gravity well, planet infall, solar SCORE flight, yellow Moon and stopped Earth, entry clocks, clipping and reduced motion.`,
        );
    } finally {
        await page.close();
    }
}
