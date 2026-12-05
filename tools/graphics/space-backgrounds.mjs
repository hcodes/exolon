// Offline preparation only; production builds copy the saved pages unchanged.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';

const originals = new URL(
    '../../originals/images/remastered/space-planet-relocation-2026-11-28/',
    import.meta.url,
);
const previousRoot = new URL('../space-phenomena-36-39-2026-11-28/', originals);
const runtime = new URL('../../src/assets/images/remastered/art/', import.meta.url);
const digest = (data) => createHash('sha256').update(data).digest('hex');
const previousBytes = await readFile(new URL('manifest.json', previousRoot));
const previous = JSON.parse(previousBytes.toString('utf8'));
for (const [index, page] of previous.pages.entries()) {
    if (index === 2) continue;
    const bytes = await readFile(new URL(`../../${page.file}`, import.meta.url));
    if (digest(bytes) !== page.sha256) throw new Error(`Earlier page changed: ${page.file}`);
}
const moves = new Map([
    [20, { screen: 41, frame: { x: 136, y: 8, w: 88, h: 88 } }],
    [21, { screen: 46, frame: { x: 4, y: 8, w: 88, h: 88 } }],
]);
const entries = previous.sources
    .filter((source) => source.page === 2)
    .map((source) => ({ ...source, ...moves.get(source.screen) }));
const previousPage = await readFile(new URL('previous-space-planets.jpg', originals));
if (digest(previousPage) !== previous.pages[2].sha256)
    throw new Error('Archived previous planet page does not match its manifest');
const sources = await Promise.all(entries.map(({ file }) => readFile(new URL(file, previousRoot))));
for (const [index, source] of sources.entries())
    if (digest(source) !== entries[index].sha256) throw new Error('Planet source hash changed');
const browser = await chromium.launch({ headless: true });
try {
    const page = await browser.newPage();
    const result = await page.evaluate(
        async (inputs) => {
            const atlas = document.createElement('canvas');
            atlas.width = 1536;
            atlas.height = 2640;
            const c = atlas.getContext('2d', { alpha: false });
            c.fillStyle = '#000104';
            c.fillRect(0, 0, atlas.width, atlas.height);
            for (const { url, column, row, frame, crop } of inputs) {
                const image = new Image();
                image.src = url;
                await image.decode();
                const cellX = column * 768;
                const cellY = row * 528;
                const scale = Math.min(frame.w / crop.w, frame.h / crop.h) * 3;
                const w = crop.w * scale,
                    h = crop.h * scale;
                c.drawImage(
                    image,
                    crop.x,
                    crop.y,
                    crop.w,
                    crop.h,
                    cellX + frame.x * 3 + (frame.w * 3 - w) / 2,
                    cellY + frame.y * 3 + (frame.h * 3 - h) / 2,
                    w,
                    h,
                );
                const shade = c.createLinearGradient(0, cellY, 0, cellY + 528);
                shade.addColorStop(0, '#00010424');
                shade.addColorStop(0.45, '#00010450');
                shade.addColorStop(0.76, '#000104d8');
                shade.addColorStop(1, '#000104f0');
                c.fillStyle = shade;
                c.fillRect(cellX, cellY, 768, 528);
            }
            return atlas.toDataURL('image/jpeg', 0.88).split(',')[1];
        },
        entries.map((entry, index) => ({
            ...entry,
            url: `data:image/png;base64,${sources[index].toString('base64')}`,
        })),
    );
    const bytes = Buffer.from(result, 'base64');
    const changed = await page.evaluate(
        async ({ before, after, cells }) => {
            const frames = [];
            for (const url of [before, after]) {
                const image = new Image();
                image.src = url;
                await image.decode();
                const canvas = document.createElement('canvas');
                canvas.width = image.naturalWidth;
                canvas.height = image.naturalHeight;
                const context = canvas.getContext('2d');
                context.drawImage(image, 0, 0);
                frames.push(context.getImageData(0, 0, canvas.width, canvas.height).data);
            }
            let changed = 0;
            for (const { column, row } of cells)
                for (let y = row * 528; y < (row + 1) * 528; y++)
                    for (let x = column * 768; x < (column + 1) * 768; x++) {
                        const offset = (y * 1536 + x) * 4;
                        for (let channel = 0; channel < 4; channel++)
                            if (frames[0][offset + channel] !== frames[1][offset + channel])
                                changed++;
                    }
            return changed;
        },
        {
            before: `data:image/jpeg;base64,${previousPage.toString('base64')}`,
            after: `data:image/jpeg;base64,${bytes.toString('base64')}`,
            cells: previous.sources.filter(
                (source) => source.page === 2 && !moves.has(source.screen),
            ),
        },
    );
    if (changed) throw new Error(`Packing changed ${changed} unchanged-cell channels`);
    const manifest = {
        tool: 'Saved ImageGen masters; offline Canvas alpha-contain packing',
        previousManifest: {
            file: '../space-phenomena-36-39-2026-11-28/manifest.json',
            sha256: digest(previousBytes),
        },
        previousPage: { file: 'previous-space-planets.jpg', sha256: digest(previousPage) },
        pages: previous.pages.map((page, index) =>
            index === 2 ? { ...page, bytes: bytes.length, sha256: digest(bytes) } : page,
        ),
        sources: previous.sources.map((source) => ({
            ...source,
            file: source.file.startsWith('../')
                ? source.file
                : `../space-phenomena-36-39-2026-11-28/${source.file}`,
            ...moves.get(source.screen),
        })),
    };
    await writeFile(new URL('space-planets.jpg', runtime), bytes);
    await writeFile(new URL('manifest.json', originals), JSON.stringify(manifest, null, 2) + '\n');
    console.log(
        `Moved planets 20 → 41 and 21 → 46 at 88px: ${bytes.length} bytes. Eight other cells and three pages unchanged.`,
    );
} finally {
    await browser.close();
}
