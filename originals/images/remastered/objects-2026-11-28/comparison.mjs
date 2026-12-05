// Run after the final object atlas is packed and repository checks are idle:
// node --experimental-strip-types originals/images/remastered/objects-2026-11-28/comparison.mjs
// Reads actual source data and runtime factories; never builds production bundles.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { serveReferenceModules } from '../../../../tests/browser/reference-mode.ts';

const directory = fileURLToPath(new URL('.', import.meta.url));
const project = fileURLToPath(new URL('../../../../', import.meta.url));
const sourceManifest = JSON.parse(fs.readFileSync(directory + 'source-manifest.json', 'utf8'));
const packing = JSON.parse(fs.readFileSync(directory + 'packing.json', 'utf8'));
const operationsDirectory = directory + '../operations-2026-11-28/';
const operationsPacking = JSON.parse(fs.readFileSync(operationsDirectory + 'packing.json', 'utf8'));
const world = JSON.parse(fs.readFileSync(project + 'src/data/world.json', 'utf8'));
const graphics = JSON.parse(
    fs.readFileSync(project + 'src/assets/graphics/zx-spectrum/graphics.json', 'utf8'),
);
const hash = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const imageUrl = (file) => 'data:image/png;base64,' + fs.readFileSync(file).toString('base64');
const atlasFile = project + 'src/assets/images/remastered/art/objects.png';
if (hash(fs.readFileSync(atlasFile)) !== packing.sha256)
    throw Error('Active object atlas differs from packing.json');
const terrain = new Set([6, 7, 10, 14, 41, 58, 59, 60, 61]);
const planets = new Set([3, 4, 30, 35, 36, 37]);
const props = new Set([2, 5, 12, 13, 15, 16, 19, 20, 26, 31, 32, 40, 43, 44, 45, 46]);
const masterImages = {};
const records = sourceManifest.blockInventory
    .filter((entry) => entry.block !== 22)
    .map((entry) => {
        const family = sourceManifest.families.find((candidate) =>
            candidate.blocks.includes(entry.block),
        );
        const name = family?.name ?? 'mine';
        const cell = (entry.block === 12 ? operationsPacking : packing).cells.find(
            (candidate) => candidate.name === name,
        );
        if (!cell) throw Error(`No packed master for block ${entry.block}: ${name}`);
        const master =
            entry.block === 12 ? '../operations-2026-11-28/mine-master.png' : name + '-master.png';
        const bytes = fs.readFileSync(directory + master);
        if (cell.sha256 && cell.sha256 !== hash(bytes))
            throw Error(`Master differs from packing: ${name}`);
        masterImages[master] ??= imageUrl(directory + master);
        return {
            block: entry.block,
            family: name,
            label: (world.blockNames?.[entry.block] ?? name).replaceAll('-', ' '),
            subject: entry.subject,
            category: planets.has(entry.block)
                ? 'planets'
                : terrain.has(entry.block)
                  ? 'terrain'
                  : props.has(entry.block)
                    ? 'props'
                    : 'structures',
            sourceWidth: entry.nativeWidth,
            sourceHeight: entry.nativeHeight,
            master,
            masterHash: hash(bytes),
            crop: cell.source ?? cell.crop,
            sourceReference: family?.native.file ?? '../operations-2026-11-28/source/mine.png',
            sourceBlocks: family?.blocks ?? [12],
            comparison: `block-${String(entry.block).padStart(2, '0')}-comparison.png`,
            notes:
                entry.block === 5 || entry.block === 44
                    ? 'Master is the fixed housing; the game column adds its separate recoil barrel.'
                    : entry.block === 12
                      ? 'Reuses the previously generated operations mine texture.'
                      : 'One shared family master; source variants use the actual runtime palette and repeat rules.',
        };
    });
if (records.length !== 55 || new Set(records.map((entry) => entry.block)).size !== 55)
    throw Error('Expected all 55 static block records');
const images = Object.fromEntries(
    ['objects', 'hero', 'enemies', 'operations'].map((name) => [
        name,
        imageUrl(project + 'src/assets/images/remastered/art/' + name + '.png'),
    ]),
);
const browser = await chromium.launch({ headless: true });
let captures;
let witnesses;
try {
    const page = await browser.newPage();
    await serveReferenceModules(page);
    await page.route('https://mc.yandex.ru/**', (route) =>
        route.fulfill({ status: 204, body: '' }),
    );
    await page.goto('http://127.0.0.1:8091/');
    // Transfer one large master at a time. Keep only exact-crop display previews
    // in the browser payload rather than retaining every full-resolution decode.
    for (const master of Object.keys(masterImages)) {
        const crop = records.find((record) => record.master === master).crop;
        masterImages[master] = await page.evaluate(
            async ({ address, crop }) => {
                const image = new Image();
                await new Promise((resolve, reject) => {
                    image.onload = resolve;
                    image.onerror = reject;
                    image.src = address;
                });
                const canvas = document.createElement('canvas');
                canvas.width = canvas.height = 256;
                const context = canvas.getContext('2d');
                const fit = Math.min(248 / crop.w, 248 / crop.h);
                context.drawImage(
                    image,
                    crop.x,
                    crop.y,
                    crop.w,
                    crop.h,
                    4 + (248 - crop.w * fit) / 2,
                    4 + (248 - crop.h * fit) / 2,
                    crop.w * fit,
                    crop.h * fit,
                );
                image.src = '';
                return canvas.toDataURL('image/png');
            },
            { address: masterImages[master], crop },
        );
    }
    ({ captures, witnesses } = await page.evaluate(
        async ({ records, world, graphics, images, masterImages }) => {
            const [{ createRemasteredArt }, { getRemasteredLayout }, { createState }] =
                await Promise.all([
                    import('/view/remastered-art.js'),
                    import('/view/remastered-layout.js'),
                    import('/model/state.js'),
                ]);
            async function decode(address) {
                const image = new Image();
                await new Promise((resolve, reject) => {
                    image.onload = resolve;
                    image.onerror = reject;
                    image.src = address;
                });
                return image;
            }
            const artwork = Object.fromEntries(
                await Promise.all(
                    Object.entries(images).map(async ([name, address]) => [
                        name,
                        await decode(address),
                    ]),
                ),
            );
            const art = createRemasteredArt(document, artwork);
            const layouts = world.screens.map((_, screenIndex) =>
                getRemasteredLayout(createState(world, { screenIndex })),
            );
            function surface(width, height) {
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                return canvas;
            }
            function witness(block) {
                if (block === 12) {
                    return world.screens
                        .flatMap((screen, screenIndex) =>
                            (screen.placements || []).flatMap((placement, instance) => {
                                if (placement.block !== 12) return [];
                                const tiles = screen.tiles.flatMap((tile, index) =>
                                    tile?.instance === instance && tile.ink && index < 704
                                        ? [{ ...tile, x: index % 32, y: index >> 5 }]
                                        : [],
                                );
                                if (!tiles.length) return [];
                                return [
                                    {
                                        screenIndex,
                                        item: {
                                            x: Math.min(...tiles.map((tile) => tile.x * 8)),
                                            y: Math.min(...tiles.map((tile) => tile.y * 8)),
                                            w: 16,
                                            h: 8,
                                            instance,
                                            tiles,
                                        },
                                    },
                                ];
                            }),
                        )
                        .sort(
                            (a, b) =>
                                b.item.tiles.length - a.item.tiles.length ||
                                a.screenIndex - b.screenIndex,
                        )[0];
                }
                return layouts
                    .flatMap((items, screenIndex) =>
                        items
                            .filter((item) => item.block === block)
                            .map((item) => ({ item, screenIndex })),
                    )
                    .sort(
                        (a, b) =>
                            b.item.tiles.length - a.item.tiles.length ||
                            a.screenIndex - b.screenIndex,
                    )[0];
            }
            function source(item, width, height) {
                const canvas = surface(width, height);
                const context = canvas.getContext('2d');
                const pixels = context.createImageData(width, height);
                for (const tile of item.tiles) {
                    const bitmap = graphics.shapes[tile.shape ?? 0];
                    const attribute = tile.color ?? 0;
                    const ink = attribute & 7;
                    const brightness = attribute & 64 ? 255 : 205;
                    for (let y = 0; y < 8; y++)
                        for (let x = 0; x < 8; x++) {
                            if (!(bitmap[y] & (128 >> x))) continue;
                            const px = tile.x * 8 + x - item.x;
                            const py = tile.y * 8 + y - item.y;
                            if (px < 0 || px >= width || py < 0 || py >= height) continue;
                            const offset = (py * width + px) * 4;
                            pixels.data[offset] = ink & 2 ? brightness : 0;
                            pixels.data[offset + 1] = ink & 4 ? brightness : 0;
                            pixels.data[offset + 2] = ink & 1 ? brightness : 0;
                            pixels.data[offset + 3] = 255;
                        }
                }
                context.putImageData(pixels, 0, 0);
                return canvas;
            }
            function modern(record, width, height) {
                const canvas = surface(width * 4, height * 4);
                const context = canvas.getContext('2d');
                context.scale(4, 4);
                const area = { x: 0, y: 0, w: width, h: height };
                if (record.block === 12) art.drawOperation(context, 'mine', area);
                else if (!art.drawObject(context, record.block, area))
                    throw Error(`Runtime has no static block ${record.block}`);
                if (record.block === 5) art.drawTurretBarrel(context, area, 0);
                else if (record.block === 44)
                    art.drawOperation(context, 'barrel', { x: 0, y: 0, w: 16, h: 8 });
                return canvas;
            }
            const captures = {};
            const witnesses = [];
            const cards = new Map();
            const masters = new Map();
            for (const record of records) {
                let master = masters.get(record.master);
                if (!master) {
                    master = await decode(masterImages[record.master]);
                    delete masterImages[record.master];
                    masters.set(record.master, master);
                }
                const evidence = witness(record.block);
                if (!evidence) throw Error(`No original visual witness for block ${record.block}`);
                const { item, screenIndex } = evidence;
                const width = Math.min(
                    item.w,
                    record.sourceWidth > 64 && item.h <= 24 ? 64 : item.w,
                );
                const height = item.h;
                const zoom = Math.min(8, 256 / Math.max(width, height));
                const original = source(item, width, height);
                const game = modern(record, width, height);
                const canvas = surface(1120, 410);
                const context = canvas.getContext('2d');
                context.fillStyle = '#091321';
                context.fillRect(0, 0, canvas.width, canvas.height);
                context.fillStyle = '#edf5ff';
                context.font = 'bold 22px system-ui,sans-serif';
                context.fillText(
                    `Block ${String(record.block).padStart(2, '0')} · ${record.label}`,
                    16,
                    30,
                );
                context.fillStyle = '#9cb3cf';
                context.font = '13px system-ui,sans-serif';
                context.fillText(record.subject, 16, 54, 1088);
                context.fillStyle = '#78ddff';
                context.fillText(`Original 8-bit / native ${item.w}×${item.h}px`, 180, 82);
                context.fillStyle = '#98edb0';
                context.fillText(`High-resolution ${record.family} master`, 460, 82);
                context.fillText(`Actual game sprite / ${zoom.toFixed(1)}× view`, 740, 82);
                for (const x of [180, 460, 740]) {
                    context.fillStyle = '#02060b';
                    context.fillRect(x, 96, 256, 256);
                }
                const dx = (256 - width * zoom) / 2;
                const dy = (256 - height * zoom) / 2;
                context.imageSmoothingEnabled = false;
                context.drawImage(original, 180 + dx, 96 + dy, width * zoom, height * zoom);
                context.imageSmoothingEnabled = true;
                context.drawImage(master, 460, 96);
                context.drawImage(game, 740 + dx, 96 + dy, width * zoom, height * zoom);
                context.fillStyle = '#9cb3cf';
                context.font = '12px system-ui,sans-serif';
                context.fillText(record.notes, 16, 377, 1088);
                context.fillText(
                    `Shared blocks: ${record.sourceBlocks.join(', ')}. ${width !== item.w ? `64px repeating sample from native ${item.w}px span.` : 'Full native object bounds.'} True openings remain clear; source dithering becomes material shading.`,
                    16,
                    398,
                    1088,
                );
                captures[record.comparison] = canvas.toDataURL('image/png');
                cards.set(record.block, canvas);
                witnesses.push({
                    block: record.block,
                    screen: screenIndex + 1,
                    instance: item.instance,
                    fullBounds: { x: item.x, y: item.y, w: item.w, h: item.h },
                    sample: { width, height },
                    attributes: [...new Set(item.tiles.map((tile) => tile.color ?? 0))].sort(
                        (a, b) => a - b,
                    ),
                });
            }
            for (const category of ['structures', 'props', 'terrain', 'planets']) {
                const selected = records.filter((record) => record.category === category);
                const canvas = surface(1120, 64 + selected.length * 422);
                const context = canvas.getContext('2d');
                context.fillStyle = '#030911';
                context.fillRect(0, 0, canvas.width, canvas.height);
                context.fillStyle = '#edf5ff';
                context.font = 'bold 24px system-ui,sans-serif';
                context.fillText(
                    `Exolon static ${category}: original / master / reduced game`,
                    16,
                    38,
                );
                selected.forEach((record, index) =>
                    context.drawImage(cards.get(record.block), 0, 64 + index * 422),
                );
                captures[`overview-${category}.png`] = canvas.toDataURL('image/png');
            }
            art.reset();
            return { captures, witnesses };
        },
        { records, world, graphics, images, masterImages },
    ));
} finally {
    await browser.close();
}
const catalog = {
    created: '2026-11-28',
    description:
        'All 55 static block records from the historical 56-object inventory, excluding the moving pump. 35 high-resolution static families are reused with actual runtime reskins/repeats; mine 12 reuses operations artwork. Original panels contain only recovered ZX masks and original tile attributes.',
    atlas: {
        file: '../../../../src/assets/images/remastered/art/objects.png',
        sha256: packing.sha256,
    },
    records: records.map((record) => ({
        ...record,
        witness: witnesses.find((witness) => witness.block === record.block),
    })),
    captures: [],
};
for (const [file, data] of Object.entries(captures)) {
    const bytes = Buffer.from(data.split(',')[1], 'base64');
    if (!bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
        throw Error(`Invalid PNG: ${file}`);
    fs.writeFileSync(directory + file, bytes);
    catalog.captures.push({ file, sha256: hash(bytes) });
}
fs.writeFileSync(directory + 'catalog.json', JSON.stringify(catalog, null, 2) + '\n');
const sections = ['structures', 'props', 'terrain', 'planets']
    .map(
        (category) =>
            `<section class="catalog__section"><h2 class="catalog__heading">${category[0].toUpperCase() + category.slice(1)}</h2>${catalog.records
                .filter((record) => record.category === category)
                .map(
                    (record) =>
                        `<article class="catalog__row"><h3 class="catalog__title">Block ${record.block}: ${record.label}</h3><img class="catalog__comparison" src="${record.comparison}" alt="Original ZX block ${record.block}, high-resolution ${record.family} master and actual game sprite" loading="lazy"><p class="catalog__notes">${record.subject}. Native bounds: ${record.witness.fullBounds.w}×${record.witness.fullBounds.h}px. ${record.notes}</p><p class="catalog__links"><a class="catalog__link" href="${record.master}">High-resolution master</a> · <a class="catalog__link" href="${record.sourceReference}">Original family bitmap</a></p></article>`,
                )
                .join('\n')}</section>`,
    )
    .join('\n');
fs.writeFileSync(
    directory + 'index.html',
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Exolon static objects: original / Remastered</title><style>
.catalog-page{margin:0;background:#030911;color:#e7efff;font:16px system-ui,sans-serif}.catalog{max-width:1160px;margin:0 auto;padding:24px;display:flex;flex-direction:column;gap:20px}.catalog__section{display:flex;flex-direction:column;gap:16px}.catalog__heading{font-size:26px;margin:14px 0}.catalog__row{padding:16px;background:#091321;border-radius:10px}.catalog__comparison{display:block;width:100%;height:auto}.catalog__title{font-size:20px;margin:0 0 12px}.catalog__notes{color:#a9c0dc;margin:10px 0}.catalog__links{margin:10px 0}.catalog__link{color:#75dcff}
</style></head><body class="catalog-page"><main class="catalog"><h1>Exolon static objects: original / Remastered</h1><p>All 55 static block records, including source color variants and repeated structures.35 saved high-resolution family masters are shared across125 screens. The moving pump remains in the <a class="catalog__link" href="../operations-2026-11-28/index.html">operations catalog</a>; floor mines reuse its generated mine texture.</p><p>Left: original ZX masks in their recovered tile colors. Center: the exact saved high-resolution master crop. Right: the actual runtime drawObject output at native dimensions, enlarged for inspection. Long repeating surfaces use a64px sample; the full native dimensions are recorded. Turret barrels remain separate animated pieces. No enemies, actors, projectiles, flames or other effects are included.</p><nav><a class="catalog__link" href="overview-structures.png">Structures</a> · <a class="catalog__link" href="overview-props.png">Props</a> · <a class="catalog__link" href="overview-terrain.png">Terrain</a> · <a class="catalog__link" href="overview-planets.png">Planets</a> · <a class="catalog__link" href="source-manifest.json">Original-source inventory</a> · <a class="catalog__link" href="packing.json">Atlas packing</a> · <a class="catalog__link" href="generation-prompts.json">Generation prompts</a></nav><p>Maps, collision geometry, object membership and foreground ordering remain source-controlled. Major openings remain transparent. The existing exhaust behavior and 0.8-second portal-glass transitions are separate from this static comparison. Earlier historical comparisons remain unchanged.</p>${sections}</main></body></html>\n`,
);
console.log(
    JSON.stringify({
        records: catalog.records.length,
        captures: catalog.captures.length,
        directory,
    }),
);
