import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import type { Browser } from 'playwright';
import type { ObjectSprite } from '../../src/view/remastered-objects.ts';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkRemasteredObjectProportions(browser: Browser, name: string) {
    // Native dimensions and preceding pixels are independent of the new frame helper.
    const { cells } = JSON.parse(
        await readFile(
            new URL(
                '../../originals/images/remastered/objects-2026-11-28/packing.json',
                import.meta.url,
            ),
            'utf8',
        ),
    ) as { cells: { name: ObjectSprite; index: number; native: { w: number; h: number } }[] };
    const bytes = await readFile(
        new URL(
            '../../originals/images/remastered/objects-proportions-2026-12-05/previous-objects.png',
            import.meta.url,
        ),
    );
    const page = await browser.newPage();
    await serveReferenceModules(page);
    await page.route('https://mc.yandex.ru/**', (route) =>
        route.fulfill({ status: 204, body: '' }),
    );
    await page.route('**/reference-original-objects.png', (route) =>
        route.fulfill({ contentType: 'image/png', body: bytes }),
    );
    try {
        await page.goto('http://127.0.0.1:8091/');
        const result = await page.evaluate(async (cells) => {
            const [
                { loadRemasteredArtwork },
                { createRemasteredObjects, getRemasteredObjectFrame },
            ] = await Promise.all([
                import(
                    new URL('./services/remastered-artwork.js', document.baseURI).href
                ) as Promise<typeof import('../../src/services/remastered-artwork.ts')>,
                import(new URL('./view/remastered-objects.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-objects.ts')
                >,
            ]);
            const images = await loadRemasteredArtwork(document);
            if (!images) throw Error('Object artwork must decode');
            const original = new Image();
            original.src = './reference-original-objects.png';
            await original.decode();
            const raw = document.createElement('canvas');
            raw.width = raw.height = 1536;
            const rawPaint = raw.getContext('2d')!;
            rawPaint.drawImage(images.objects, 0, 0);
            const pixels = rawPaint.getImageData(0, 0, 1536, 1536).data;
            const objects = createRemasteredObjects(document, images.objects);
            const differences: { name: string; error: number }[] = [];
            for (const { name, index, native } of cells) {
                const frame = getRemasteredObjectFrame(name);
                if (frame.w * native.h !== frame.h * native.w)
                    throw Error(`${name} atlas frame changes native proportions`);
                const cellX = (index % 6) * 256,
                    cellY = Math.floor(index / 6) * 256;
                for (let y = cellY; y < cellY + 256; y++)
                    for (let x = cellX; x < cellX + 256; x++) {
                        if (
                            x >= frame.x &&
                            x < frame.x + frame.w &&
                            y >= frame.y &&
                            y < frame.y + frame.h
                        )
                            continue;
                        if (pixels[(y * 1536 + x) * 4 + 3])
                            throw Error(`${name} still contains pixels outside its native frame`);
                    }
                const canvas = document.createElement('canvas');
                canvas.width = native.w * 2;
                canvas.height = native.h * 2;
                const context = canvas.getContext('2d')!;
                context.fillStyle = '#03070b';
                context.fillRect(0, 0, canvas.width, canvas.height);
                context.drawImage(
                    original,
                    cellX,
                    cellY,
                    256,
                    256,
                    0,
                    0,
                    canvas.width,
                    canvas.height,
                );
                const before = context.getImageData(0, 0, canvas.width, canvas.height).data;
                context.fillRect(0, 0, canvas.width, canvas.height);
                const drawImage = context.drawImage.bind(context);
                let traced = false;
                context.drawImage = function (image, sx, sy, sw, sh, dx, dy, dw, dh) {
                    if (Math.abs(dw / sw - dh / sh) > 1e-10)
                        throw Error(`${name} changes proportions during drawing`);
                    traced = true;
                    drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
                } as typeof context.drawImage;
                objects.draw(context, name, { x: 0, y: 0, w: canvas.width, h: canvas.height });
                if (!traced) throw Error(`${name} did not draw`);
                const after = context.getImageData(0, 0, canvas.width, canvas.height).data;
                // Compare local colors over 2x2 gameplay pixels. Engines use
                // different downsampling kernels for the former anisotropic
                // image and the new uniform frame; individual texture pixels
                // cannot be an independent cross-engine visual reference.
                let error = 0;
                for (let y = 0; y < canvas.height; y += 4)
                    for (let x = 0; x < canvas.width; x += 4)
                        for (let channel = 0; channel < 3; channel++) {
                            let beforeSum = 0,
                                afterSum = 0;
                            for (let dy = 0; dy < 4; dy++)
                                for (let dx = 0; dx < 4; dx++) {
                                    const offset = ((y + dy) * canvas.width + x + dx) * 4 + channel;
                                    beforeSum += before[offset];
                                    afterSum += after[offset];
                                }
                            error += Math.abs(beforeSum - afterSum);
                        }
                differences.push({ name, error: error / (canvas.width * canvas.height * 3) });
            }
            objects.reset();
            return differences;
        }, cells);
        assert.equal(result.length, 35);
        for (const item of result)
            assert.ok(item.error < 8, `${item.name} native local colors changed: ${item.error}`);
        console.log(
            `PASS: ${name} 35 object frames preserve native atlas proportions and uniform display scale; maximum 4x4 mean RGB error ${Math.max(...result.map((item) => item.error)).toFixed(2)} against the preceding native-size artwork.`,
        );
    } finally {
        await page.close();
    }
}
