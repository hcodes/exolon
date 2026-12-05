// Offline only. Pack saved object masters; normal builds copy the saved atlas.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { decodePng } from './png.mjs';

const project = fileURLToPath(new URL('../../', import.meta.url));
const root = project + 'originals/images/remastered/objects-2026-11-28/';
const records = JSON.parse(fs.readFileSync(root + 'generation-prompts.json')).records;
const refs = JSON.parse(fs.readFileSync(root + 'source-manifest.json')).families;
const sha = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const inputs = records.map((record) => {
    const bytes = fs.readFileSync(root + record.name + '-master.png');
    const image = decodePng(bytes);
    let left = image.width,
        top = image.height,
        right = -1,
        bottom = -1;
    for (let y = 0; y < image.height; y++)
        for (let x = 0; x < image.width; x++) {
            if (image.rgba[(y * image.width + x) * 4 + 3] <= 96) continue;
            left = Math.min(left, x);
            top = Math.min(top, y);
            right = Math.max(right, x);
            bottom = Math.max(bottom, y);
        }
    if (right < left) throw Error('Empty master: ' + record.name);
    const ref = refs.find((ref) => ref.name === record.name);
    const native = decodePng(fs.readFileSync(root + ref.native.file));
    let ax = native.width,
        ay = native.height,
        bx = -1,
        by = -1;
    for (let y = 0; y < native.height; y++)
        for (let x = 0; x < native.width; x++) {
            if (!native.rgba[(y * native.width + x) * 4 + 3]) continue;
            if (record.name === 'turret' && x < 16 && y >= 8 && y < 16) continue;
            if (record.name === 'upperTurret' && x < 16 && y < 8) continue;
            ax = Math.min(ax, x);
            ay = Math.min(ay, y);
            bx = Math.max(bx, x);
            by = Math.max(by, y);
        }
    return {
        name: record.name,
        index: record.index,
        width: image.width,
        height: image.height,
        sha256: sha(bytes),
        url: 'data:image/png;base64,' + bytes.toString('base64'),
        source: { x: left, y: top, w: right - left + 1, h: bottom - top + 1 },
        target: {
            x: (ax * 256) / native.width,
            y: (ay * 256) / native.height,
            w: ((bx - ax + 1) * 256) / native.width,
            h: ((by - ay + 1) * 256) / native.height,
        },
        native: { w: native.width, h: native.height },
    };
});
const browser = await chromium.launch({ headless: true });
try {
    const page = await browser.newPage();
    const output = await page.evaluate(async (inputs) => {
        const atlas = document.createElement('canvas');
        atlas.width = atlas.height = 1536;
        const a = atlas.getContext('2d');
        a.imageSmoothingQuality = 'high';
        const preview = document.createElement('canvas');
        preview.width = 1440;
        preview.height = 1400;
        const p = preview.getContext('2d');
        p.fillStyle = '#07111f';
        p.fillRect(0, 0, 1440, 1400);
        for (const item of inputs) {
            const img = new Image();
            await new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = reject;
                img.src = item.url;
            });
            const s = item.source,
                t = item.target;
            a.drawImage(
                img,
                s.x,
                s.y,
                s.w,
                s.h,
                (item.index % 6) * 256 + t.x,
                Math.floor(item.index / 6) * 256 + t.y,
                t.w,
                t.h,
            );
            const x = (item.index % 7) * 205,
                y = Math.floor(item.index / 7) * 280;
            const fit = Math.min(185 / s.w, 234 / s.h);
            p.drawImage(
                img,
                s.x,
                s.y,
                s.w,
                s.h,
                x + 10 + (185 - s.w * fit) / 2,
                y + 35 + (234 - s.h * fit) / 2,
                s.w * fit,
                s.h * fit,
            );
            p.fillStyle = '#e7f0ff';
            p.font = '15px sans-serif';
            p.fillText(item.name, x + 10, y + 24);
        }
        const checks = {
            gantry: [[0.5, 0.6]],
            portal: [[0.5, 0.5]],
            spherePod: [[0.5, 1 / 3]],
            stageGate: [[0.5, 0.4]],
            openColumn: [
                [0.5, 0.25],
                [0.5, 0.8],
                [7 / 24, 15.5 / 40],
                [17 / 24, 29.5 / 40],
            ],
            voltageTerminals: [[0.5, 0.5]],
            diagonalRail: [
                [0.15, 0.15],
                [0.85, 0.85],
            ],
        };
        const holes = [];
        for (const item of inputs)
            for (const [x, y] of checks[item.name] || []) {
                const alpha = a.getImageData(
                    (item.index % 6) * 256 + Math.floor(x * 256),
                    Math.floor(item.index / 6) * 256 + Math.floor(y * 256),
                    1,
                    1,
                ).data[3];
                holes.push({ name: item.name, x, y, alpha });
            }
        return {
            atlas: atlas.toDataURL('image/png'),
            preview: preview.toDataURL('image/png'),
            holes,
        };
    }, inputs);
    const holeIssues = output.holes.filter((hole) => hole.alpha > 16);
    if (holeIssues.length)
        throw Error('Closed original object openings: ' + JSON.stringify(holeIssues));
    const bytes = Buffer.from(output.atlas.split(',')[1], 'base64');
    fs.writeFileSync(project + 'src/assets/images/remastered/art/objects.png', bytes);
    fs.writeFileSync(
        root + 'masters-overview.png',
        Buffer.from(output.preview.split(',')[1], 'base64'),
    );
    fs.writeFileSync(
        root + 'packing.json',
        JSON.stringify(
            {
                created: '2026-11-28',
                width: 1536,
                height: 1536,
                cells: inputs.map(({ url: _url, ...item }) => item),
                sha256: sha(bytes),
                holes: output.holes,
            },
            null,
            2,
        ) + '\n',
    );
    console.log({
        cells: inputs.length,
        bytes: bytes.length,
        sha256: sha(bytes),
        holeIssues,
    });
} finally {
    await browser.close();
}
