// Offline only. Generated masters are archived; builds copy the saved atlas.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { decodePng } from './png.mjs';

const project = fileURLToPath(new URL('../../', import.meta.url));
const root = project + 'originals/images/remastered/operations-2026-11-28/';
const names = [
    'sphere',
    'playerRocket',
    'blaster',
    'enemyShot',
    'barrel',
    'exhaust',
    'mineFire',
    'arc',
    'beam',
    'pump',
    'lamp',
    'blastIgnite',
    'blastBloom',
    'blastRing',
    'teleport',
    'pickup',
    'smoke',
    'shard',
    'muzzle',
    'impact',
    'mine',
    'lampCeiling',
    'lampPanel',
    'lampWide',
];
const sha = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const targets = {
    // Keep the thin painted shaft inside the original 16x8 recoil slot.
    barrel: { x: 0, y: 8, w: 128, h: 80 },
    lamp: { x: 32, y: 96, w: 64, h: 32 },
    lampCeiling: { x: 32, y: 16, w: 64, h: 32 },
    lampPanel: { x: 32, y: 16, w: 64, h: 96 },
    lampWide: { x: 16, y: 16, w: 96, h: 96 },
    beam: { x: 24, y: 0, w: 80, h: 128 },
};
const inputs = names.map((name, index) => {
    const bytes = fs.readFileSync(root + name + '-master.png');
    const png = decodePng(bytes);
    let x0 = png.width,
        y0 = png.height,
        x1 = -1,
        y1 = -1;
    // Keep luminous edges; low-alpha isolated generation specks do not set bounds.
    for (let y = 0; y < png.height; y++)
        for (let x = 0; x < png.width; x++)
            if (png.rgba[(y * png.width + x) * 4 + 3] > 32) {
                x0 = Math.min(x0, x);
                y0 = Math.min(y0, y);
                x1 = Math.max(x1, x);
                y1 = Math.max(y1, y);
            }
    if (x1 < 0 || y1 < 0) throw Error('Empty operation master: ' + name);
    return {
        name,
        index,
        sha256: sha(bytes),
        width: png.width,
        height: png.height,
        url: 'data:image/png;base64,' + bytes.toString('base64'),
        source: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 },
        target: targets[name] || { x: 0, y: 0, w: 128, h: 128 },
    };
});
const browser = await chromium.launch({ headless: true });
try {
    const page = await browser.newPage();
    const result = await page.evaluate(async (inputs) => {
        const atlas = document.createElement('canvas');
        atlas.width = 768;
        atlas.height = 512;
        const c = atlas.getContext('2d');
        c.imageSmoothingEnabled = true;
        c.imageSmoothingQuality = 'high';
        for (const cell of inputs) {
            const image = new Image();
            await new Promise((resolve, reject) => {
                image.onload = resolve;
                image.onerror = reject;
                image.src = cell.url;
            });
            const s = cell.source,
                t = cell.target;
            c.drawImage(
                image,
                s.x,
                s.y,
                s.w,
                s.h,
                (cell.index % 6) * 128 + t.x,
                Math.floor(cell.index / 6) * 128 + t.y,
                t.w,
                t.h,
            );
        }
        return atlas.toDataURL('image/png');
    }, inputs);
    const bytes = Buffer.from(result.split(',')[1], 'base64');
    fs.writeFileSync(project + 'src/assets/images/remastered/art/operations.png', bytes);
    const metadata = {
        created: '2026-11-28',
        atlas: 'operations.png',
        width: 768,
        height: 512,
        sha256: sha(bytes),
        cells: inputs.map(({ url: _url, ...cell }) => cell),
    };
    fs.writeFileSync(root + 'packing.json', JSON.stringify(metadata, null, 2) + '\n');
    console.log({ cells: inputs.length, bytes: bytes.length, sha256: metadata.sha256 });
} finally {
    await browser.close();
}
