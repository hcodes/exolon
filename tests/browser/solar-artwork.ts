import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import type { Browser } from 'playwright';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkSolarArtwork(browser: Browser, name: string) {
    const page = await browser.newPage();
    const requests: string[] = [];
    page.on('request', (request) => {
        if (request.url().includes('/assets/images/remastered/art/')) requests.push(request.url());
    });
    await serveReferenceModules(page);
    await page.route('https://mc.yandex.ru/**', (route) =>
        route.fulfill({ status: 204, body: '' }),
    );
    for (const body of ['moon', 'solar-system']) {
        const bytes = await readFile(
            new URL(
                `../../originals/images/remastered/jpeg-solar-2026-12-05/previous-${body}.png`,
                import.meta.url,
            ),
        );
        await page.route(`**/reference-solar/${body}.png`, (route) =>
            route.fulfill({ contentType: 'image/png', body: bytes }),
        );
        const jpeg = await readFile(
            new URL(`../../src/assets/images/remastered/art/${body}.jpg`, import.meta.url),
        );
        await page.route(`**/reference-solar/${body}.jpg`, (route) =>
            route.fulfill({ contentType: 'image/jpeg', body: jpeg }),
        );
    }
    try {
        await page.goto('http://127.0.0.1:8091/');
        const result = await page.evaluate(async () => {
            const loader = (await import(
                new URL('./services/remastered-artwork.js', document.baseURI).href
            )) as typeof import('../../src/services/remastered-artwork.ts');
            const sprites = await loader.loadRemasteredArtwork(document);
            if (!sprites) throw Error('Required PNG sprites must decode');
            const artwork = await loader.loadRemasteredSpaceArtwork(document, sprites);
            if (!artwork?.moon || !artwork.solarSystem)
                throw Error('JPEG/alpha artwork must decode');
            const results: {
                name: string;
                alphaDifferences: number;
                meanColorError: number;
                meanEdgeError: number;
                backgroundSamples: number;
                backgroundPeak: number;
            }[] = [];
            for (const [name, source] of [
                ['moon', artwork.moon],
                ['solar-system', artwork.solarSystem],
            ] as const) {
                const original = new Image();
                original.src = `./reference-solar/${name}.png`;
                await original.decode();
                const canvas = document.createElement('canvas');
                canvas.width = canvas.height = 1254;
                const context = canvas.getContext('2d')!;
                context.drawImage(original, 0, 0);
                const before = context.getImageData(0, 0, 1254, 1254).data;
                const jpeg = new Image();
                jpeg.src = `./reference-solar/${name}.jpg`;
                await jpeg.decode();
                context.drawImage(jpeg, 0, 0);
                const raw = context.getImageData(0, 0, 1254, 1254).data;
                // Sample JPEG backgrounds where a surrounding 17px square is
                // transparent in the PNG. Extra colored borders must fail too.
                const coverage = new Uint32Array(1255 * 1255);
                for (let y = 0; y < 1254; y++) {
                    let row = 0;
                    for (let x = 0; x < 1254; x++) {
                        if (before[(y * 1254 + x) * 4 + 3]) row++;
                        coverage[(y + 1) * 1255 + x + 1] = coverage[y * 1255 + x + 1] + row;
                    }
                }
                let backgroundSamples = 0,
                    backgroundPeak = 0;
                for (let y = 8; y < 1246; y += 4)
                    for (let x = 8; x < 1246; x += 4) {
                        const visible =
                            coverage[(y + 9) * 1255 + x + 9] -
                            coverage[(y - 8) * 1255 + x + 9] -
                            coverage[(y + 9) * 1255 + x - 8] +
                            coverage[(y - 8) * 1255 + x - 8];
                        if (visible) continue;
                        backgroundSamples++;
                        const offset = (y * 1254 + x) * 4;
                        backgroundPeak = Math.max(
                            backgroundPeak,
                            raw[offset],
                            raw[offset + 1],
                            raw[offset + 2],
                        );
                    }
                context.clearRect(0, 0, 1254, 1254);
                context.drawImage(source, 0, 0);
                const after = context.getImageData(0, 0, 1254, 1254).data;
                let alphaDifferences = 0,
                    error = 0,
                    weight = 0,
                    edgeError = 0,
                    edgeWeight = 0;
                for (let offset = 0; offset < before.length; offset += 4) {
                    if (before[offset + 3] !== after[offset + 3]) alphaDifferences++;
                    const alpha = before[offset + 3] / 255;
                    weight += alpha * 3;
                    for (let channel = 0; channel < 3; channel++) {
                        const difference =
                            Math.abs(before[offset + channel] - after[offset + channel]) * alpha;
                        error += difference;
                        if (alpha >= 16 / 255 && alpha <= 240 / 255) {
                            edgeError += difference;
                            edgeWeight += alpha;
                        }
                    }
                }
                results.push({
                    name,
                    alphaDifferences,
                    meanColorError: error / weight,
                    meanEdgeError: edgeError / edgeWeight,
                    backgroundSamples,
                    backgroundPeak,
                });
            }
            return results;
        });
        for (const image of result) {
            assert.equal(image.alphaDifferences, 0, `${image.name} transparency remains exact`);
            assert.ok(
                image.meanColorError < 6,
                `${image.name} JPEG color error ${image.meanColorError}`,
            );
            assert.ok(image.backgroundSamples > 100, `${image.name} has background coverage`);
            assert.ok(
                image.backgroundPeak <= 3,
                `${image.name} hidden JPEG background must be black, peak ${image.backgroundPeak}`,
            );
            assert.ok(
                image.meanEdgeError < 6,
                `${image.name} translucent edge color error ${image.meanEdgeError}`,
            );
        }
        assert.equal(
            requests.length,
            12,
            'Four PNG sprite atlases, four JPEG scenery pages and two JPEG/alpha pairs',
        );
        assert.ok(
            requests.every((url) => new URL(url).searchParams.has('v')),
            'Every image URL retains its content version',
        );
        assert.equal(
            requests.filter((url) => /\/(objects|hero|enemies|operations)\.png\?/.test(url)).length,
            4,
            'Gameplay sprite atlases remain PNG',
        );
        console.log(
            `PASS: ${name} JPEG Moon/planets preserve every alpha pixel and clean backgrounds; mean color errors ${result.map((item) => item.meanColorError.toFixed(2)).join('/')}, translucent edge errors ${result.map((item) => item.meanEdgeError.toFixed(2)).join('/')}.`,
        );
    } finally {
        await page.close();
    }
}
