// Offline only: pack selected masters; never a build prerequisite.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { decodePng } from './png.mjs';
const project = fileURLToPath(new URL('../../', import.meta.url));
const root = project + 'originals/images/remastered/enemies-2026-11-28/';
const defs = [
    ['crescent', 1],
    ['orb', 16],
    ['collar', 20],
    ['dart', 24],
    ['box-core', 37],
    ['open-frame', 41],
    ['pursuer', 36],
    ['bolt', -1],
    ['homing-closed', 10],
    ['homing-open', 11],
];
const g = JSON.parse(fs.readFileSync(project + 'src/assets/graphics/zx-spectrum/graphics.json'));
const sha = (x) => crypto.createHash('sha256').update(x).digest('hex');
const inputs = defs.map(([name, id], index) => {
    const bytes = fs.readFileSync(root + name + '-color-master.png'),
        p = decodePng(bytes);
    let x0 = p.width,
        y0 = p.height,
        x1 = -1,
        y1 = -1;
    for (let y = 0; y < p.height; y++)
        for (let x = 0; x < p.width; x++)
            if (p.rgba[(y * p.width + x) * 4 + 3] > 192) {
                x0 = Math.min(x0, x);
                y0 = Math.min(y0, y);
                x1 = Math.max(x1, x);
                y1 = Math.max(y1, y);
            }
    const logical = id === -1 ? 8 : 16;
    let ax = logical,
        ay = logical,
        bx = -1,
        by = -1;
    for (let y = 0; y < logical; y++)
        for (let x = 0; x < logical; x++) {
            const bit =
                id === -1
                    ? g.shifted[8 * 64 + y * 2 + (x >> 3)] & (128 >> (x & 7))
                    : g.small[id * 32 + y * 2 + (x >> 3)] & (128 >> (x & 7));
            if (bit) {
                ax = Math.min(ax, x);
                ay = Math.min(ay, y);
                bx = Math.max(bx, x);
                by = Math.max(by, y);
            }
        }
    const scale = 64 / logical;
    return {
        name,
        id,
        index,
        url: 'data:image/png;base64,' + bytes.toString('base64'),
        source: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 },
        target: {
            x: ax * scale,
            y: ay * scale,
            w: (bx - ax + 1) * scale,
            h: (by - ay + 1) * scale,
        },
        logical,
        sha256: sha(bytes),
        width: p.width,
        height: p.height,
    };
});
const b = await chromium.launch({ headless: true });
try {
    const page = await b.newPage();
    const result = await page.evaluate(async (inputs) => {
        const atlas = document.createElement('canvas');
        atlas.width = 640;
        atlas.height = 64;
        const paint = atlas.getContext('2d');
        const preview = document.createElement('canvas');
        preview.width = 1000;
        preview.height = 600;
        const pc = preview.getContext('2d');
        pc.fillStyle = '#08111e';
        pc.fillRect(0, 0, 1000, 600);
        for (const i of inputs) {
            const image = new Image();
            const ready = new Promise((resolve, reject) => {
                image.onload = resolve;
                image.onerror = reject;
            });
            image.src = i.url;
            await ready;
            const cell = document.createElement('canvas');
            cell.width = cell.height = 64;
            const c = cell.getContext('2d');
            c.imageSmoothingEnabled = true;
            c.imageSmoothingQuality = 'high';
            if (i.index >= 7) {
                c.translate(64, 0);
                c.scale(-1, 1);
            }
            c.drawImage(
                image,
                i.source.x,
                i.source.y,
                i.source.w,
                i.source.h,
                i.target.x,
                i.target.y,
                i.target.w,
                i.target.h,
            );
            const rgba = c.getImageData(0, 0, 64, 64);
            for (let n = 0; n < rgba.data.length; n += 4) {
                const value = Math.max(rgba.data[n], rgba.data[n + 1], rgba.data[n + 2]);
                rgba.data[n] = rgba.data[n + 1] = rgba.data[n + 2] = value;
            }
            c.putImageData(rgba, 0, 0);
            paint.drawImage(cell, i.index * 64, 0);
            const col = i.index % 5,
                row = Math.floor(i.index / 5),
                fit = Math.min(172 / i.source.w, 230 / i.source.h);
            pc.drawImage(
                image,
                i.source.x,
                i.source.y,
                i.source.w,
                i.source.h,
                col * 200 + 14 + (172 - i.source.w * fit) / 2,
                row * 300 + 35 + (230 - i.source.h * fit) / 2,
                i.source.w * fit,
                i.source.h * fit,
            );
            pc.fillStyle = '#eaf2ff';
            pc.font = '14px sans-serif';
            pc.fillText(i.name, col * 200 + 14, row * 300 + 24);
        }
        return { atlas: atlas.toDataURL('image/png'), preview: preview.toDataURL('image/png') };
    }, inputs);
    for (const [key, path] of [
        ['atlas', project + 'src/assets/images/remastered/art/enemies.png'],
        ['preview', root + 'masters-overview.png'],
    ])
        fs.writeFileSync(path, Buffer.from(result[key].split(',')[1], 'base64'));
    const atlasBytes = fs.readFileSync(project + 'src/assets/images/remastered/art/enemies.png');
    fs.writeFileSync(
        root + 'packing.json',
        JSON.stringify(
            {
                atlas: {
                    file: 'src/assets/images/remastered/art/enemies.png',
                    width: 640,
                    height: 64,
                    sha256: sha(atlasBytes),
                },
                sourceGraphicsSha256: sha(
                    fs.readFileSync(project + 'src/assets/graphics/zx-spectrum/graphics.json'),
                ),
                resampling:
                    'Chromium Canvas2D high; HSV value neutralization for shared source-ink tint cache',
                cells: inputs.map(({ url: _url, ...rest }) => rest),
            },
            null,
            2,
        ) + '\n',
    );
    console.log(inputs.map(({ name, source, target }) => ({ name, source, target })));
} finally {
    await b.close();
}
