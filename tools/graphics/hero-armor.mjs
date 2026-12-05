// Offline only: reduce saved ImageGen masters and preserve original hero pixels.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { decodePng, encodePng } from './png.mjs';

const project = fileURLToPath(new URL('../../', import.meta.url));
const root = project + 'originals/images/remastered/armor-upgrade-2026-11-28/';
const hash = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const regions = [
    ['armor', 547, 28, 456, 454],
    ['death', 34, 1563, 443, 455],
    ['thigh', 154, 1072, 182, 327],
    ['shin', 679, 1075, 164, 416],
    ['boot', 1133, 1234, 299, 205],
];
const inputs = regions.map(([name, x, y, w, h]) => {
    const bytes = fs.readFileSync(root + name + '-master.png');
    const png = decodePng(bytes);
    let left = png.width,
        top = png.height,
        right = -1,
        bottom = -1;
    for (let yy = 0; yy < png.height; yy++)
        for (let xx = 0; xx < png.width; xx++)
            if (png.rgba[(yy * png.width + xx) * 4 + 3] > 96) {
                left = Math.min(left, xx);
                top = Math.min(top, yy);
                right = Math.max(right, xx);
                bottom = Math.max(bottom, yy);
            }
    if (right < left) throw Error('Empty armored component: ' + name);
    return {
        name,
        sha256: hash(bytes),
        // The living portrait has deliberately padded anatomical/muzzle anchors.
        // Keep its full frame; only the independent rig parts are alpha-trimmed.
        source:
            name === 'armor'
                ? { x: 0, y: 0, w: png.width, h: png.height }
                : { x: left, y: top, w: right - left + 1, h: bottom - top + 1 },
        target: { x, y, w, h },
        paintOffsetY: name === 'armor' ? (1.5 * h) / 22 : 0,
        url: 'data:image/png;base64,' + bytes.toString('base64'),
    };
});
const browser = await chromium.launch({ headless: true });
try {
    const page = await browser.newPage();
    const packed = await page.evaluate(async (inputs) => {
        const output = [];
        for (const input of inputs) {
            const image = new Image();
            await new Promise((resolve, reject) => {
                image.onload = resolve;
                image.onerror = reject;
                image.src = input.url;
            });
            const canvas = document.createElement('canvas');
            canvas.width = input.target.w;
            canvas.height = input.target.h;
            const c = canvas.getContext('2d');
            c.imageSmoothingQuality = 'high';
            const s = input.source;
            c.drawImage(
                image,
                s.x,
                s.y,
                s.w,
                s.h,
                0,
                input.paintOffsetY,
                canvas.width,
                canvas.height,
            );
            output.push(canvas.toDataURL('image/png'));
        }
        return output;
    }, inputs);
    const previousBytes = fs.readFileSync(root + 'previous-hero.png');
    const previous = decodePng(previousBytes);
    if (previous.width !== 1536 || previous.height !== 1024)
        throw Error('Unexpected original hero size');
    const pixels = new Uint8Array(1536 * 2048 * 4);
    pixels.set(previous.rgba);
    for (let index = 0; index < inputs.length; index++) {
        const image = decodePng(Buffer.from(packed[index].split(',')[1], 'base64'));
        const t = inputs[index].target;
        for (let yy = 0; yy < t.h; yy++)
            pixels.set(
                image.rgba.subarray(yy * t.w * 4, (yy + 1) * t.w * 4),
                ((t.y + yy) * 1536 + t.x) * 4,
            );
    }
    const bytes = encodePng(1536, 2048, pixels);
    fs.writeFileSync(project + 'src/assets/images/remastered/art/hero.png', bytes);
    fs.writeFileSync(
        root + 'packing.json',
        JSON.stringify(
            {
                created: '2026-11-28',
                width: 1536,
                height: 2048,
                previousSha256: hash(previousBytes),
                sha256: hash(bytes),
                regions: inputs.map(({ url: _url, ...input }) => input),
            },
            null,
            2,
        ) + '\n',
    );
    console.log({
        regions: inputs.length,
        width: 1536,
        height: 2048,
        bytes: bytes.length,
        sha256: hash(bytes),
    });
} finally {
    await browser.close();
}
