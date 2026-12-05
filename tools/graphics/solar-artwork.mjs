// Offline conversion only. Production builds copy the saved JPEG/alpha pairs.
import { readFile, writeFile, mkdir, unlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { decodePng, encodePng } from './png.mjs';

const root = new URL('../../', import.meta.url);
const runtime = new URL('src/assets/images/remastered/art/', root);
const archive = new URL('originals/images/remastered/jpeg-solar-2026-12-05/', root);
const sources = [
    {
        name: 'moon',
        file: 'previous-moon.png',
        sha256: '74b16609aa7646b1ba85d31d756dad9161a2de47d90f0a41cfb17012940e5c88',
    },
    {
        name: 'solar-system',
        file: 'previous-solar-system.png',
        sha256: 'd3026b45bee27c85f9c6d78896b77bacd3cf7cd9c1708fcaa968d2d8cb4f5acd',
    },
];
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
await mkdir(archive, { recursive: true });
const inputs = await Promise.all(
    sources.map(async (source) => {
        const preserved = new URL(source.file, archive);
        const bytes = await readFile(preserved).catch((error) => {
            if (error.code !== 'ENOENT') throw error;
            return readFile(new URL(`${source.name}.png`, runtime));
        });
        if (digest(bytes) !== source.sha256) throw Error(`Original changed: ${source.name}`);
        await writeFile(preserved, bytes);
        const image = decodePng(bytes);
        if (image.width !== 1254 || image.height !== 1254)
            throw Error(`Unexpected dimensions: ${source.name}`);
        const color = image.rgba.slice(),
            mask = image.rgba.slice();
        for (let offset = 0; offset < color.length; offset += 4) {
            color[offset + 3] = 255;
            mask[offset] = mask[offset + 1] = mask[offset + 2] = 255;
        }
        return {
            ...source,
            bytes: bytes.length,
            color: 'data:image/png;base64,' + encodePng(1254, 1254, color).toString('base64'),
            mask: 'data:image/png;base64,' + encodePng(1254, 1254, mask).toString('base64'),
        };
    }),
);
const browser = await chromium.launch({ headless: true });
try {
    const page = await browser.newPage();
    const outputs = await page.evaluate(async (inputs) => {
        const outputs = [];
        for (const input of inputs) {
            const images = await Promise.all(
                [input.color, input.mask].map(async (src) => {
                    const image = new Image();
                    image.src = src;
                    await image.decode();
                    return image;
                }),
            );
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 1254;
            const context = canvas.getContext('2d');
            context.drawImage(images[0], 0, 0);
            const color = canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
            context.clearRect(0, 0, 1254, 1254);
            context.drawImage(images[1], 0, 0);
            outputs.push({ color, mask: canvas.toDataURL('image/png').split(',')[1] });
        }
        return outputs;
    }, inputs);
    const manifest = { created: '2026-12-05', quality: 0.9, width: 1254, height: 1254, images: [] };
    await mkdir(archive, { recursive: true });
    for (const [index, input] of inputs.entries()) {
        const color = Buffer.from(outputs[index].color, 'base64');
        const mask = Buffer.from(outputs[index].mask, 'base64');
        const before = decodePng(Buffer.from(input.mask.split(',')[1], 'base64'));
        const after = decodePng(mask);
        for (let offset = 3; offset < before.rgba.length; offset += 4)
            if (before.rgba[offset] !== after.rgba[offset])
                throw Error(`Alpha changed: ${input.name}`);
        const files = [];
        for (const [file, bytes] of [
            [`${input.name}.jpg`, color],
            [`${input.name}-alpha.png`, mask],
        ]) {
            await writeFile(new URL(file, runtime), bytes);
            files.push({ file, bytes: bytes.length, sha256: digest(bytes) });
        }
        // Remove a superseded runtime copy only when the untouched master is verified.
        const previous = new URL(`${input.name}.png`, runtime);
        const bytes = await readFile(previous).catch((error) => {
            if (error.code !== 'ENOENT') throw error;
            return null;
        });
        if (bytes) {
            if (digest(bytes) !== input.sha256)
                throw Error(`Runtime PNG differs from preserved master: ${input.name}`);
            await unlink(previous);
        }
        manifest.images.push({
            name: input.name,
            source: input.file,
            sourceBytes: input.bytes,
            sourceSha256: input.sha256,
            files,
            alphaUnchanged: true,
        });
        console.log(
            `${input.name}: ${input.bytes} -> ${color.length + mask.length} bytes; alpha unchanged`,
        );
    }
    await writeFile(new URL('manifest.json', archive), JSON.stringify(manifest, null, 2) + '\n');
} finally {
    await browser.close();
}
