import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import type { Browser } from 'playwright';
import type { World } from '../../src/types/game.ts';
import type { Graphics } from '../../src/types/graphics.ts';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkRemasteredSpace(browser: Browser, name: string) {
    const page = await browser.newPage({ viewport: { width: 1560, height: 860 } });
    await serveReferenceModules(page);
    await page.route('https://mc.yandex.ru/**', (route) =>
        route.fulfill({ status: 204, body: '' }),
    );
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    try {
        await page.goto('http://127.0.0.1:8091/');
        const result = await page.evaluate(async () => {
            const [
                { createState },
                { createRemasteredArt },
                { loadRemasteredArtwork, loadRemasteredSpaceArtwork },
                scene,
                { createRemasteredLayerCache },
                { createRemasteredRenderer },
                { drawRemasteredSpaceEffects },
                world,
                graphics,
            ] = await Promise.all([
                import(new URL('./model/state.js', document.baseURI).href) as Promise<
                    typeof import('../../src/model/state.ts')
                >,
                import(new URL('./view/remastered-art.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-art.ts')
                >,
                import(
                    new URL('./services/remastered-artwork.js', document.baseURI).href
                ) as Promise<typeof import('../../src/services/remastered-artwork.ts')>,
                import(new URL('./view/remastered-scene.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-scene.ts')
                >,
                import(new URL('./view/remastered-cache.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-cache.ts')
                >,
                import(new URL('./view/remastered-renderer.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-renderer.ts')
                >,
                import(new URL('./view/remastered-space.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-space.ts')
                >,
                fetch('./data/world.json').then((r) => r.json() as Promise<World>),
                fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                    (r) => r.json() as Promise<Graphics>,
                ),
            ]);
            const sprites = await loadRemasteredArtwork(document);
            if (!sprites) throw Error('Required sprites must decode');
            const artwork = await loadRemasteredSpaceArtwork(document, sprites);
            if (
                !artwork?.space ||
                !artwork.spaceExtra ||
                !artwork.spacePlanets ||
                !artwork.spacePhenomena
            )
                throw Error('All four saved space atlas pages must decode');
            const {
                space: _space,
                spaceExtra: _extra,
                spacePlanets: _planets,
                spacePhenomena: _phenomena,
                ...spritesOnly
            } = artwork;
            const art = createRemasteredArt(document, artwork);
            const fallback = createRemasteredArt(document, spritesOnly);
            const samples: { screen: number; scale: number; changed: number; visible?: number }[] =
                [];
            const review = document.createElement('canvas');
            review.id = 'space-review';
            review.width = 1536;
            review.height = 5768;
            const sheet = review.getContext('2d')!;
            const newScenes = document.createElement('canvas');
            newScenes.id = 'space-new-scenes';
            newScenes.width = 1024;
            newScenes.height = 1236;
            const newSheet = newScenes.getContext('2d')!;
            const crossings = document.createElement('canvas');
            crossings.id = 'space-crossing-review';
            crossings.width = 1536;
            crossings.height = 412;
            const crossingSheet = crossings.getContext('2d')!;
            crossingSheet.fillStyle = '#080e18';
            crossingSheet.fillRect(0, 0, 1536, 412);
            newSheet.fillStyle = '#080e18';
            newSheet.fillRect(0, 0, 1024, 1236);
            sheet.fillStyle = '#080e18';
            sheet.fillRect(0, 0, review.width, review.height);
            const screens = [
                0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 21, 22, 23, 24,
                25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 40, 45, 50, 75, 100,
            ];
            const changedScreens = [35, 36, 37, 38, 40, 45];
            const names = [
                'CRATER MOON',
                'BLACK HOLE',
                'MILKY WAY',
                'ANDROMEDA',
                'GLOBULAR CLUSTER',
                'HORSEHEAD NEBULA',
                'TOTAL ECLIPSE',
                'SUPERNOVA REMNANT',
                'OCEAN WORLD',
                'GAS GIANT',
                'BINARY STARS',
                'COMET',
                'INTERACTING GALAXIES',
                'RING NEBULA',
                'METEOR STREAM',
                'PROTOPLANETARY DISK',
                'RED SUPERGIANT',
                'CYAN ICE PLANET',
                'DESERT PLANET',
                'LAVA PLANET',
                'BLUE RINGED PLANET',
                'NIGHT CITY PLANET',
                'PEARL CLOUD PLANET',
                'PULSAR',
                'COPPER CRATER PLANET',
                'AMETHYST PLANET',
                'AMBER STORM PLANET',
                'STELLAR STREAM',
                'EDGE-ON GALAXY',
                'SPATIAL RIFT',
                'VERTICAL RING PLANET',
                'ASTEROID CLOUD',
                'PLANET COLLISION',
                'QUIET ECLIPSE',
                'PILLARS OF CREATION',
                'EGG NEBULA',
                'JUPITER AURORA',
                'VIOLET GAS GIANT',
                'EMERALD PLANET',
                'RINGED WORLD',
                'ICE MOON',
                'TWIN PLANETS',
            ];
            const subjects: Readonly<
                Partial<Record<number, { x: number; y: number; w: number; h: number }>>
            > = {
                4: { x: 176, y: 2, w: 76, h: 61 },
                7: { x: 150, y: 0, w: 100, h: 60 },
                8: { x: 110, y: 0, w: 146, h: 112 },
                9: { x: 104, y: 8, w: 144, h: 104 },
                10: { x: 175, y: 4, w: 76, h: 54 },
                11: { x: 150, y: 16, w: 97, h: 32 },
                12: { x: 32, y: 0, w: 150, h: 60 },
                13: { x: 177, y: 8, w: 63, h: 57 },
                14: { x: 72, y: 0, w: 123, h: 65 },
                15: { x: 28, y: 8, w: 201, h: 77 },
                16: { x: 54, y: 14, w: 99, h: 75 },
                17: { x: 168, y: 14, w: 56, h: 56 },
                18: { x: 42, y: 12, w: 60, h: 60 },
                40: { x: 136, y: 8, w: 88, h: 88 },
                45: { x: 4, y: 8, w: 88, h: 88 },
                21: { x: 128, y: 14, w: 56, h: 56 },
                22: { x: 146, y: 10, w: 96, h: 68 },
                23: { x: 28, y: 8, w: 64, h: 64 },
                24: { x: 166, y: 12, w: 52, h: 52 },
                26: { x: 146, y: 12, w: 60, h: 60 },
                27: { x: 52, y: 14, w: 56, h: 56 },
                28: { x: 174, y: 10, w: 60, h: 60 },
                29: { x: 76, y: 19, w: 42, h: 26 },
                30: { x: 82, y: 8, w: 120, h: 28 },
                31: { x: 152, y: 8, w: 80, h: 64 },
                32: { x: 80, y: 6, w: 70, h: 78 },
                33: { x: 88, y: 18, w: 120, h: 38 },
                34: { x: 150, y: 6, w: 102, h: 50 },
                35: { x: 188, y: 30, w: 62, h: 62 },
                36: { x: 88, y: 6, w: 150, h: 94 },
                37: { x: 28, y: 10, w: 84, h: 78 },
                38: { x: 128, y: 6, w: 52, h: 52 },
                25: { x: 72, y: 75, w: 96, h: 39 },
                75: { x: 168, y: 16, w: 70, h: 72 },
            };
            for (const scale of [2, 4] as const) {
                let planetCalls = 0,
                    fallbackPlanetCalls = 0;
                const observedArt: typeof art = {
                    ...art,
                    draw(...args: Parameters<typeof art.draw>) {
                        if (args[1] === 'planet') planetCalls++;
                        return art.draw(...args);
                    },
                };
                const observedFallback: typeof fallback = {
                    ...fallback,
                    draw(...args: Parameters<typeof fallback.draw>) {
                        if (args[1] === 'planet') fallbackPlanetCalls++;
                        return fallback.draw(...args);
                    },
                };
                const flatArt: typeof art = {
                    ...art,
                    drawSpace(context, screenIndex) {
                        if (!art.hasSpace(screenIndex)) return false;
                        context.fillStyle = '#000104';
                        context.fillRect(0, 0, 256, 176);
                        return true;
                    },
                };
                const canvas = document.createElement('canvas');
                canvas.width = 256 * scale;
                canvas.height = 176 * scale;
                const c = canvas.getContext('2d')!;
                c.scale(scale, scale);
                const cache = createRemasteredLayerCache(document, scale);
                const usedLayers = new Set<HTMLCanvasElement>();
                let trackLayers = false;
                let drawingLayer = false;
                const drawLayer = cache.draw;
                cache.draw = function (...args: Parameters<typeof cache.draw>) {
                    drawingLayer = true;
                    try {
                        return drawLayer(...args);
                    } finally {
                        drawingLayer = false;
                    }
                };
                const drawImage = c.drawImage;
                Object.defineProperty(c, 'drawImage', {
                    value(...args: Parameters<typeof drawImage>) {
                        // Operation tint canvases belong to the shared artwork,
                        // while only cache.draw composites screen raster layers.
                        if (trackLayers && drawingLayer && args[0] instanceof HTMLCanvasElement)
                            usedLayers.add(args[0]);
                        return drawImage.apply(c, args);
                    },
                });
                function pixels() {
                    return c.getImageData(0, 0, canvas.width, canvas.height).data;
                }
                function differences(a: Uint8ClampedArray, b: Uint8ClampedArray, tolerance = 6) {
                    let changed = 0;
                    for (let i = 0; i < a.length; i += 4)
                        if (
                            Math.max(
                                Math.abs(a[i] - b[i]),
                                Math.abs(a[i + 1] - b[i + 1]),
                                Math.abs(a[i + 2] - b[i + 2]),
                            ) > tolerance
                        )
                            changed++;
                    return changed;
                }
                function dustFrame(screenIndex: number, time: number) {
                    c.fillStyle = '#000';
                    c.fillRect(0, 0, 256, 176);
                    drawRemasteredSpaceEffects(c, screenIndex, time);
                    return pixels();
                }
                const emptySky = createState(world, { screenIndex: 0 });
                emptySky.screen = { ...emptySky.screen, tiles: [], placements: [] };
                emptySky.objects = [];
                function starFrame(time: number) {
                    scene.drawRemasteredScene(c, emptySky, graphics, time);
                    return pixels();
                }
                const initialStars = starFrame(0);
                const nativeSky = document.createElement('canvas');
                nativeSky.width = 256;
                nativeSky.height = 176;
                const nativeContext = nativeSky.getContext('2d')!;
                function nativeStarFrame(time: number) {
                    starFrame(time);
                    nativeContext.drawImage(canvas, 0, 0, 256, 176);
                    return nativeContext.getImageData(0, 0, 256, 176).data;
                }
                for (const time of [0, 500, 1000, 1500]) {
                    if (differences(nativeStarFrame(time), nativeStarFrame(time + 500), 15) < 16)
                        throw Error('Star twinkling is imperceptible at native display size');
                }
                let twinkled = false;
                for (const time of [100, 700, 1900, 4300, 8000, 16000]) {
                    const later = starFrame(time);
                    let brightCores = 0;
                    for (let offset = 0; offset < initialStars.length; offset += 4) {
                        const initial = Math.max(...initialStars.subarray(offset, offset + 3));
                        if (initial < 40) continue;
                        brightCores++;
                        const current = Math.max(...later.subarray(offset, offset + 3));
                        if (current < initial * 0.4)
                            throw Error(
                                'A background star disappeared or moved instead of twinkling',
                            );
                    }
                    if (brightCores < 30 * scale * scale)
                        throw Error('The background needs a visible field of persistent stars');
                    twinkled ||= differences(initialStars, later, 2) > 0;
                    if (differences(later, starFrame(time), 0))
                        throw Error('Stars moved while the visual clock was frozen');
                }
                if (!twinkled) throw Error('The background stars no longer twinkle');
                for (const screenIndex of screens) {
                    const still = dustFrame(screenIndex, 0);
                    if (differences(still, dustFrame(screenIndex, 0), 0))
                        throw Error('Dust moved while its visual clock was frozen');
                    if (differences(still, dustFrame(screenIndex, 1900), 0) < 20 * scale * scale)
                        throw Error('The new dust effect did not animate independently');
                }
                art.drawSpace(c, 1);
                const shadow = c.getImageData(164 * scale, 50 * scale, scale, scale).data;
                for (let i = 0; i < shadow.length; i += 4)
                    if (Math.max(shadow[i], shadow[i + 1], shadow[i + 2]) > 12)
                        throw Error('The black hole shadow must remain dark');
                const disk = c.getImageData(115 * scale, 48 * scale, 105 * scale, 24 * scale).data;
                let amber = 0;
                for (let i = 0; i < disk.length; i += 4)
                    if (
                        disk[i] > 40 &&
                        disk[i] > disk[i + 1] * 1.3 &&
                        disk[i + 1] > disk[i + 2] * 1.2
                    )
                        amber++;
                if (amber < 100 * scale * scale)
                    throw Error('The accretion disk must remain visible');
                art.drawSpace(c, 2);
                function meanLight(x: number, y: number, w: number, h: number) {
                    const data = c.getImageData(x * scale, y * scale, w * scale, h * scale).data;
                    let total = 0;
                    for (let i = 0; i < data.length; i += 4)
                        total += data[i] + data[i + 1] + data[i + 2];
                    return total / (data.length / 4) / 3;
                }
                if (meanLight(80, 15, 130, 60) < meanLight(80, 132, 130, 30) * 3 + 4)
                    throw Error(
                        'The Milky Way must have a visible upper star band and a dark lower playfield',
                    );
                for (const [screenIndex, x, width] of [
                    [4, 176, 76],
                    [5, 80, 135],
                    [6, 170, 80],
                ]) {
                    art.drawSpace(c, screenIndex);
                    const top = 0;
                    if (meanLight(x, top, width, 70) < meanLight(x, 132, width, 30) + 4)
                        throw Error(
                            `Screen ${screenIndex + 1} needs a visible upper subject and dark playfield`,
                        );
                }
                const eclipseShadow = c.getImageData(
                    208 * scale,
                    24 * scale,
                    2 * scale,
                    2 * scale,
                ).data;
                for (let i = 0; i < eclipseShadow.length; i += 4)
                    if (Math.max(eclipseShadow[i], eclipseShadow[i + 1], eclipseShadow[i + 2]) > 12)
                        throw Error('The eclipsing disk must remain black');
                art.drawSpace(c, 25);
                const pulsar = c.getImageData(80 * scale, 85 * scale, 85 * scale, 20 * scale).data;
                let beamPixels = 0;
                let coreLight = 0;
                for (let i = 0; i < pulsar.length; i += 4) {
                    coreLight = Math.max(coreLight, pulsar[i + 2]);
                    if (pulsar[i + 1] > 24 && pulsar[i + 1] > pulsar[i] * 1.5) beamPixels++;
                }
                if (coreLight < 80 || beamPixels < 12 * scale * scale)
                    throw Error('The pulsar core and cyan beams must remain visible after packing');
                art.drawSpace(c, 16);
                const starRow = c.getImageData(0, 50 * scale, 150 * scale, 1).data;
                const warm = [];
                for (let x = 0; x < 150 * scale; x++) {
                    const i = x * 4;
                    if (
                        starRow[i] > 50 &&
                        starRow[i] > starRow[i + 1] * 1.4 &&
                        starRow[i] > starRow[i + 2] * 2
                    )
                        warm.push(x / scale);
                }
                const starWidth = warm[warm.length - 1] - warm[0];
                if (
                    !warm.length ||
                    starWidth < 50 ||
                    starWidth > 72 ||
                    warm[0] < 58 ||
                    warm[warm.length - 1] > 132
                )
                    throw Error(
                        `Screen 17's red body must stay reduced: width=${starWidth}, bounds=${warm[0]}..${warm[warm.length - 1]}`,
                    );
                for (const screenIndex of changedScreens) {
                    art.drawSpace(c, screenIndex);
                    const subject = subjects[screenIndex]!;
                    const data = pixels();
                    let left = 256,
                        right = -1,
                        top = 176,
                        bottom = -1,
                        colored = 0;
                    for (let y = 0; y < 120 * scale; y++)
                        for (let x = 0; x < canvas.width; x++) {
                            const i = (y * canvas.width + x) * 4;
                            if (
                                Math.abs(data[i]) +
                                    Math.abs(data[i + 1] - 1) +
                                    Math.abs(data[i + 2] - 4) <=
                                36
                            )
                                continue;
                            colored++;
                            left = Math.min(left, x / scale);
                            right = Math.max(right, x / scale);
                            top = Math.min(top, y / scale);
                            bottom = Math.max(bottom, y / scale);
                        }
                    if (
                        colored < (screenIndex === 29 ? 65 : 150) * scale * scale ||
                        left < subject.x - 2 ||
                        right > subject.x + subject.w + 2 ||
                        top < subject.y - 2 ||
                        bottom > subject.y + subject.h + 2 ||
                        right - left < subject.w * (screenIndex === 32 ? 0.5 : 0.72) ||
                        bottom - top <
                            subject.h * (screenIndex === 29 || screenIndex === 30 ? 0.2 : 0.72)
                    )
                        throw Error(
                            `Screen ${screenIndex + 1} planet size/placement escaped its clear frame: ${left},${top}..${right},${bottom}`,
                        );

                    if (screenIndex === 35) {
                        const shadow = c.getImageData(
                            214 * scale,
                            56 * scale,
                            10 * scale,
                            10 * scale,
                        ).data;
                        let dark = 0;
                        for (let i = 0; i < shadow.length; i += 4)
                            if (Math.max(shadow[i], shadow[i + 1], shadow[i + 2]) < 25) dark++;
                        if (dark < 90 * scale * scale)
                            throw Error('The quiet eclipse needs a dark unobstructed central disc');
                    }
                    if (screenIndex === 38) {
                        const polar = c.getImageData(
                            128 * scale,
                            6 * scale,
                            52 * scale,
                            22 * scale,
                        ).data;
                        let aurora = 0;
                        for (let i = 0; i < polar.length; i += 4)
                            if (
                                polar[i + 1] > 45 &&
                                polar[i + 1] > polar[i] * 1.1 &&
                                polar[i + 2] > polar[i] * 1.15
                            )
                                aurora++;
                        if (aurora < 8 * scale * scale)
                            throw Error(
                                'The auroral world needs a readable cool polar glow above its warm belts',
                            );
                    }
                    if (screenIndex === 34) {
                        const impact = c.getImageData(
                            subject.x * scale,
                            subject.y * scale,
                            subject.w * scale,
                            subject.h * scale,
                        ).data;
                        let warm = 0,
                            cool = 0,
                            bright = 0;
                        for (let i = 0; i < impact.length; i += 4) {
                            if (
                                impact[i] > 80 &&
                                impact[i] > impact[i + 1] * 1.3 &&
                                impact[i + 1] > impact[i + 2] * 1.2
                            )
                                warm++;
                            if (impact[i + 2] > 30 && impact[i + 2] > impact[i] * 1.08) cool++;
                            if (
                                impact[i] > 160 &&
                                impact[i + 1] > 100 &&
                                impact[i + 2] < impact[i + 1] * 0.9
                            )
                                bright++;
                        }
                        if (
                            warm < 50 * scale * scale ||
                            cool < 100 * scale * scale ||
                            bright < 6 * scale * scale
                        )
                            throw Error(
                                `The impact needs distinct cold/warm worlds and a bright core: ${warm},${cool},${bright}`,
                            );
                    }
                    if (
                        meanLight(subject.x, subject.y, subject.w, subject.h) <
                        meanLight(80, 132, 130, 30) + 3
                    )
                        throw Error(
                            `Screen ${screenIndex + 1} needs visible artwork above its dark playfield`,
                        );
                }
                for (const screenIndex of [
                    ...screens,
                    19,
                    20,
                    39,
                    41,
                    49,
                    51,
                    74,
                    76,
                    99,
                    101,
                    124,
                    0,
                ]) {
                    trackLayers = false;
                    const state = createState(world, { screenIndex });
                    const before = JSON.stringify(state);
                    planetCalls = fallbackPlanetCalls = 0;
                    scene.drawRemasteredScene(c, state, graphics, 0, undefined, observedFallback);
                    const original = pixels();
                    scene.drawRemasteredScene(c, state, graphics, 0, undefined, observedArt);
                    const painted = pixels();
                    const changed = differences(original, painted);
                    const hasBackdrop = screens.includes(screenIndex);
                    if (hasBackdrop && planetCalls)
                        throw Error('Original decorative planets covered the replacement sky');
                    if (!hasBackdrop && planetCalls !== fallbackPlanetCalls)
                        throw Error(
                            'A screen without replacement artwork lost its original planets',
                        );
                    if (
                        state.screen.tiles.some(
                            (tile) => tile && [3, 4, 30, 35, 36, 37].includes(tile.block),
                        ) &&
                        !fallbackPlanetCalls
                    )
                        throw Error('The missing-atlas fallback lost its original planets');
                    if (hasBackdrop && changed < 1000 * scale * scale)
                        throw Error(
                            `Screen ${screenIndex + 1} did not draw its painted background`,
                        );
                    if (!hasBackdrop && changed !== 0)
                        throw Error(`Later screen ${screenIndex + 1} changed`);
                    const subject = subjects[screenIndex];
                    let visible: number | undefined;
                    if (subject) {
                        scene.drawRemasteredScene(c, state, graphics, 0, undefined, flatArt);
                        const flat = pixels();
                        const sky = document.createElement('canvas');
                        sky.width = canvas.width;
                        sky.height = canvas.height;
                        const skyContext = sky.getContext('2d')!;
                        skyContext.scale(scale, scale);
                        art.drawSpace(skyContext, screenIndex);
                        drawRemasteredSpaceEffects(skyContext, screenIndex, 0);
                        const expected = skyContext.getImageData(0, 0, sky.width, sky.height).data;
                        // Match the translucent dust in both counterfactual skies;
                        // its contrast attenuation is not foreground occlusion.
                        skyContext.fillStyle = '#000104';
                        skyContext.fillRect(0, 0, 256, 176);
                        drawRemasteredSpaceEffects(skyContext, screenIndex, 0);
                        const expectedFlat = skyContext.getImageData(
                            0,
                            0,
                            sky.width,
                            sky.height,
                        ).data;
                        const left = Math.ceil(subject.x * scale);
                        const top = Math.ceil(subject.y * scale);
                        const right = Math.min(canvas.width, (subject.x + subject.w) * scale);
                        const bottom = Math.min(canvas.height, (subject.y + subject.h) * scale);
                        let potential = 0,
                            contribution = 0;
                        for (let y = top; y < bottom; y++)
                            for (let x = left; x < right; x++) {
                                const offset = (y * canvas.width + x) * 4;
                                const energy =
                                    Math.abs(expected[offset] - expectedFlat[offset]) +
                                    Math.abs(expected[offset + 1] - expectedFlat[offset + 1]) +
                                    Math.abs(expected[offset + 2] - expectedFlat[offset + 2]);
                                if (energy < 24) continue;
                                const actual =
                                    Math.abs(painted[offset] - flat[offset]) +
                                    Math.abs(painted[offset + 1] - flat[offset + 1]) +
                                    Math.abs(painted[offset + 2] - flat[offset + 2]);
                                potential += energy;
                                contribution += Math.min(energy, actual);
                            }
                        visible = contribution / potential;
                        if (
                            !potential ||
                            visible < (changedScreens.includes(screenIndex) ? 0.98 : 0.9)
                        )
                            throw Error(
                                `Screen ${screenIndex + 1} obscured its subject: ${visible}`,
                            );
                    }
                    const previous = [...usedLayers];
                    usedLayers.clear();
                    trackLayers = true;
                    scene.drawRemasteredScene(c, state, graphics, 0, cache, art);
                    if (previous.some((layer) => layer.width || layer.height))
                        throw Error('Changing screens retained a raster layer');
                    if (differences(painted, pixels(), 16) > 16)
                        throw Error(`Cached background differs on screen ${screenIndex + 1}`);
                    const count = usedLayers.size;
                    scene.drawRemasteredScene(c, state, graphics, 0, cache, art);
                    if (usedLayers.size !== count)
                        throw Error('Warm background allocated another layer');
                    scene.drawRemasteredScene(c, state, graphics, 1900, cache, art);
                    if (!differences(painted, pixels()))
                        throw Error('Live space animation stopped');
                    if (JSON.stringify(state) !== before)
                        throw Error('Space rendering changed the model');
                    samples.push({ screen: screenIndex + 1, scale, changed, visible });
                }
                cache.reset();
                if ([...usedLayers].some((layer) => layer.width || layer.height))
                    throw Error('Disposal retained space layers');
                const display = document.createElement('canvas');
                const renderer = createRemasteredRenderer(display, graphics, scale);
                renderer.setArtwork(artwork);
                const reference = document.createElement('canvas');
                const stable = createRemasteredRenderer(reference, graphics, scale);
                stable.setArtwork(artwork);
                const previousState = createState(world, { screenIndex: 30 });
                const nextState = createState(world, { screenIndex: 31 });
                function snapshot(surface: HTMLCanvasElement) {
                    return surface
                        .getContext('2d')!
                        .getImageData(0, 0, surface.width, surface.height).data;
                }
                function regionDiff(
                    a: Uint8ClampedArray,
                    b: Uint8ClampedArray,
                    top: number,
                    bottom: number,
                ) {
                    let count = 0;
                    for (let y = top * scale; y < bottom * scale; y++)
                        for (let x = 0; x < display.width; x++) {
                            const i = (y * display.width + x) * 4;
                            if (
                                Math.max(
                                    Math.abs(a[i] - b[i]),
                                    Math.abs(a[i + 1] - b[i + 1]),
                                    Math.abs(a[i + 2] - b[i + 2]),
                                ) > 3
                            )
                                count++;
                        }
                    return count;
                }
                renderer.reset();
                renderer.render(previousState);
                for (const tick of [1, 7, 16]) {
                    const next = { ...nextState, tick };
                    stable.render(next);
                    renderer.render(next);
                    const actual = snapshot(display),
                        expected = snapshot(reference);
                    if (scale === 4) {
                        const column = tick === 1 ? 0 : tick === 7 ? 1 : 2;
                        crossingSheet.fillStyle = '#b6dbe7';
                        crossingSheet.font = '14px sans-serif';
                        crossingSheet.fillText(
                            ['AT CROSSING', 'AFTER 200 MS', 'AFTER 500 MS'][column],
                            column * 512 + 12,
                            20,
                        );
                        crossingSheet.drawImage(display, column * 512, 28, 512, 384);
                    }
                    if (regionDiff(actual, expected, 0, 176))
                        throw Error('Screen crossing retained pixels from the previous sky');
                    if (tick === 7) {
                        renderer.render(next, 0, 0, { paused: true });
                        if (regionDiff(actual, snapshot(display), 0, 72))
                            throw Error('Paused sky changed');
                    }
                }
                for (const screenIndex of [30, 31, 32, 31]) {
                    const next = { ...createState(world, { screenIndex }), tick: 17 };
                    stable.reset();
                    stable.render(next);
                    renderer.render(next);
                    if (regionDiff(snapshot(display), snapshot(reference), 0, 176))
                        throw Error('Rapid screen crossing retained a previous backdrop');
                }
                renderer.reset();
                stable.reset();
                renderer.render(nextState);
                stable.render(nextState);
                if (regionDiff(snapshot(display), snapshot(reference), 0, 176))
                    throw Error('Reset retained a previous backdrop');
                stable.reset();
                for (const [panel, screenIndex] of screens.entries()) {
                    renderer.reset();
                    const state = createState(world, { screenIndex });
                    renderer.render(state);
                    const first = display.toDataURL();
                    renderer.render(state);
                    if (display.toDataURL() !== first)
                        throw Error('Frozen visual time changed the frame');
                    renderer.setArtwork(spritesOnly);
                    renderer.render(state);
                    if (display.toDataURL() === first)
                        throw Error('Replacing artwork retained the old backdrop');
                    renderer.setArtwork(artwork);
                    renderer.render(state);
                    if (display.toDataURL() !== first)
                        throw Error('Reinstalling artwork changed its composition');
                    if (scale === 4) {
                        const x = (panel % 3) * 512,
                            y = Math.floor(panel / 3) * 412;
                        sheet.fillStyle = '#b6dbe7';
                        sheet.font = '14px sans-serif';
                        sheet.fillText(`${screenIndex + 1}  ${names[panel]}`, x + 12, y + 20);
                        sheet.drawImage(display, x, y + 28, 512, 384);
                        const changedPanel = changedScreens.indexOf(screenIndex);
                        if (changedPanel >= 0) {
                            const newX = (changedPanel % 2) * 512;
                            const newY = Math.floor(changedPanel / 2) * 412;
                            newSheet.fillStyle = '#b6dbe7';
                            newSheet.font = '14px sans-serif';
                            newSheet.fillText(
                                `${screenIndex + 1}  ${names[panel]}`,
                                newX + 12,
                                newY + 20,
                            );
                            newSheet.drawImage(display, newX, newY + 28, 512, 384);
                        }
                    }
                }
                renderer.reset();
            }
            document.body.replaceChildren(review, newScenes, crossings);
            return samples;
        });
        assert.equal(result.length, 108);
        assert.deepEqual(errors, []);
        console.log(
            `${name} visible subject contributions: ${JSON.stringify(result.filter((sample) => sample.visible !== undefined).map(({ screen, scale, visible }) => ({ screen, scale, visible })))}`,
        );
        if (name === 'Chromium') {
            await mkdir('.cache', { recursive: true });
            await page.locator('#space-review').screenshot({ path: '.cache/remastered-space.png' });
            await page
                .locator('#space-new-scenes')
                .screenshot({ path: '.cache/remastered-planet-relocation.png' });
            await page
                .locator('#space-crossing-review')
                .screenshot({ path: '.cache/remastered-sky-crossing.png' });
        }
        console.log(
            `PASS: ${name} forty-two mixed space scenes, planets moved from20/21 to41/46 and immediate sky changes, geometry-fitted subjects, fallback, other screens, both scales, cache, animation and reset.`,
        );
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const reducedMotionSnaps = await page.evaluate(async () => {
            const [{ createRemasteredRenderer }, { createState }, loader, world, graphics] =
                await Promise.all([
                    import(
                        new URL('./view/remastered-renderer.js', document.baseURI).href
                    ) as Promise<typeof import('../../src/view/remastered-renderer.ts')>,
                    import(new URL('./model/state.js', document.baseURI).href) as Promise<
                        typeof import('../../src/model/state.ts')
                    >,
                    import(
                        new URL('./services/remastered-artwork.js', document.baseURI).href
                    ) as Promise<typeof import('../../src/services/remastered-artwork.ts')>,
                    fetch('./data/world.json').then((r) => r.json() as Promise<World>),
                    fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                        (r) => r.json() as Promise<Graphics>,
                    ),
                ]);
            const sprites = await loader.loadRemasteredArtwork(document);
            if (!sprites) throw Error('Reduced motion sprites must decode');
            const art = await loader.loadRemasteredSpaceArtwork(document, sprites);
            if (!art) throw Error('Reduced motion sky must decode');
            const a = document.createElement('canvas'),
                b = document.createElement('canvas');
            const first = createRemasteredRenderer(a, graphics, 2),
                reference = createRemasteredRenderer(b, graphics, 2);
            first.setArtwork(art);
            reference.setArtwork(art);
            first.render(createState(world, { screenIndex: 30 }));
            const next = { ...createState(world, { screenIndex: 31 }), tick: 1 };
            first.render(next);
            reference.render(next);
            const equal = a.toDataURL() === b.toDataURL();
            first.reset();
            reference.reset();
            return matchMedia('(prefers-reduced-motion: reduce)').matches && equal;
        });
        assert.equal(
            reducedMotionSnaps,
            true,
            'Native reduced-motion preference snaps directly to the new sky',
        );
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        console.log(`PASS: ${name} immediate sky changes with native reduced-motion preference.`);
        for (const file of [
            'space.jpg',
            'space-extra.jpg',
            'space-planets.jpg',
            'space-phenomena.jpg',
            'solar-system.jpg',
            'solar-system-alpha.png',
            'moon.jpg',
            'moon-alpha.png',
        ]) {
            const launch = await browser.newPage();
            let release!: () => void;
            let requested = false;
            const held = new Promise<void>((resolve) => {
                release = resolve;
            });
            await launch.route('https://mc.yandex.ru/**', (route) =>
                route.fulfill({ status: 204, body: '' }),
            );
            await launch.route(`**/remastered/art/${file}*`, async (route) => {
                requested = true;
                await held;
                await route.abort();
            });
            try {
                await launch.goto('http://127.0.0.1:8091/?platform=remastered', {
                    waitUntil: 'domcontentloaded',
                });
                await launch.locator('#new-game:not([disabled])').waitFor({ state: 'attached' });
                await launch.waitForFunction(
                    () => document.getElementById('game')?.dataset.graphics === 'remastered',
                );
                assert.equal(
                    requested,
                    true,
                    'The optional image is held while required sprites are already ready',
                );
                console.log(
                    `PASS: ${name} Remastered starts while its optional ${file} page is held.`,
                );
            } finally {
                release();
                await launch.close();
            }
        }
    } finally {
        await page.close();
    }
}
