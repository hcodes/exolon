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
            const results: { name: string; alphaDifferences: number; meanColorError: number }[] =
                [];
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
                context.clearRect(0, 0, 1254, 1254);
                context.drawImage(source, 0, 0);
                const after = context.getImageData(0, 0, 1254, 1254).data;
                let alphaDifferences = 0,
                    error = 0,
                    weight = 0;
                for (let offset = 0; offset < before.length; offset += 4) {
                    if (before[offset + 3] !== after[offset + 3]) alphaDifferences++;
                    const alpha = before[offset + 3] / 255;
                    weight += alpha * 3;
                    for (let channel = 0; channel < 3; channel++)
                        error +=
                            Math.abs(before[offset + channel] - after[offset + channel]) * alpha;
                }
                results.push({ name, alphaDifferences, meanColorError: error / weight });
            }
            return results;
        });
        for (const image of result) {
            assert.equal(image.alphaDifferences, 0, `${image.name} transparency remains exact`);
            assert.ok(
                image.meanColorError < 6,
                `${image.name} JPEG color error ${image.meanColorError}`,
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
            `PASS: ${name} JPEG Moon/planets preserve every alpha pixel; mean color errors ${result.map((item) => item.meanColorError.toFixed(2)).join('/')}.`,
        );
    } finally {
        await page.close();
    }
}
