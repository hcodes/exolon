// Run from any directory: node --experimental-strip-types path/to/comparison.mjs
// Requires the local development server on 127.0.0.1:8091. No production build runs here.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { serveReferenceModules } from '../../../../tests/browser/reference-mode.ts';

const directory = fileURLToPath(new URL('.', import.meta.url));
const project = fileURLToPath(new URL('../../../../', import.meta.url));
const packing = JSON.parse(fs.readFileSync(directory + 'packing.json', 'utf8'));
const definitions = [
    ['sphere', 'Generator sphere', 'projectiles', 8, 8, 'Shifted 7: fixed red 8×8 sphere'],
    [
        'playerRocket',
        'Player rocket',
        'projectiles',
        8,
        8,
        'Shifted 0/1: one body in opposite directions',
    ],
    ['blaster', 'Blaster shot', 'projectiles', 8, 1, 'Original 0xbd 8×1 bitmap'],
    ['enemyShot', 'Enemy shot', 'projectiles', 2, 2, 'Original 2×2 square'],
    [
        'barrel',
        'Telescoping turret barrel',
        'mechanisms',
        16,
        8,
        'One housing; eight source recoil positions',
    ],
    ['exhaust', 'Shared downward exhaust', 'mechanisms', 8, 16, 'Three 8×16 torch masks'],
    ['mineFire', 'Spent mine fire', 'mechanisms', 16, 8, 'Two 16×8 spent-mine masks'],
    ['arc', 'High-voltage arc', 'mechanisms', 32, 16, 'Source pairs 28/29, 29/30, 30/31, 31/32'],
    ['beam', 'Vertical energy beam', 'mechanisms', 8, 16, 'Repeated 8×8 tile; centered 4px stripe'],
    ['pump', 'Retracting pump', 'mechanisms', 24, 32, 'Player bank 24: one moving 24×32 fixture'],
    ['lamp', 'Floor indicator tab', 'mechanisms', 8, 8, 'Fixed source glyph 74; animated ink'],
    [
        'blastIgnite',
        'Blast ignition',
        'effects',
        8,
        8,
        'Shared original particle family; ignition interpretation',
    ],
    [
        'blastBloom',
        'Blast bloom',
        'effects',
        16,
        16,
        'Shared original particle family; middle interpretation',
    ],
    [
        'blastRing',
        'Late blast fragments',
        'effects',
        16,
        16,
        'Shared original particle family; late interpretation',
    ],
    [
        'teleport',
        'Teleport shimmer',
        'effects',
        20,
        32,
        'Illustrative shared particles; no dedicated source bitmap',
    ],
    [
        'pickup',
        'Pickup feedback',
        'effects',
        24,
        24,
        'Illustrative shared particles; no dedicated source bitmap',
    ],
    [
        'smoke',
        'Rocket smoke puff',
        'effects',
        8,
        8,
        'Illustrative shared particles; no dedicated source bitmap',
    ],
    [
        'shard',
        'Falling debris material',
        'effects',
        4,
        8,
        'Source debris reuses shifted 2; runtime clips original half-cells',
    ],
    [
        'muzzle',
        'Muzzle flash',
        'effects',
        12,
        8,
        'Illustrative shared particles; no dedicated source bitmap',
    ],
    [
        'impact',
        'Impact spark',
        'effects',
        8,
        8,
        'Illustrative shared particles; no dedicated source bitmap',
    ],
    [
        'mine',
        'Armed floor mine',
        'mechanisms',
        16,
        8,
        'Source block 12: two neighboring mine glyphs',
    ],
    [
        'lampCeiling',
        'Ceiling indicator tab',
        'mechanisms',
        8,
        8,
        'Fixed source glyph 89; animated ink',
    ],
    [
        'lampPanel',
        'Narrow indicator panel',
        'mechanisms',
        8,
        8,
        'Fixed source glyph 214; animated ink',
    ],
    [
        'lampWide',
        'Wide indicator panel',
        'mechanisms',
        8,
        8,
        'Fixed source glyph 383; animated ink',
    ],
];
const sourceInks = {
    sphere: 66,
    playerRocket: 71,
    blaster: 70,
    enemyShot: 71,
    barrel: 70,
    exhaust: 67,
    mineFire: 70,
    arc: 67,
    beam: 69,
    pump: 68,
};
const hash = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const url = (file) => 'data:image/png;base64,' + fs.readFileSync(file).toString('base64');
const atlasPath = project + 'src/assets/images/remastered/art/operations.png';
if (hash(fs.readFileSync(atlasPath)) !== packing.sha256)
    throw Error('The active operations atlas differs from packing.json');
if (packing.cells.length !== definitions.length) throw Error('Expected exactly24 packed masters');
const inputs = definitions.map(([name, label, category, width, height, source]) => {
    const cell = packing.cells.find((entry) => entry.name === name);
    if (!cell) throw Error(`Missing packed cell ${name}`);
    const master = directory + name + '-master.png';
    if (hash(fs.readFileSync(master)) !== cell.sha256) throw Error(`Master changed: ${name}`);
    const sourceFile = name === 'barrel' ? '../barrel-profile-2026-11-28/source-guide.png'
        : name === 'enemyShot' ? '../shot-visibility-2026-11-28/source-native.png'
        : 'source/' + name + '.png';
    return {
        name,
        label,
        category,
        width,
        height,
        displayWidth: name === 'enemyShot' ? 6 : width,
        displayHeight: name === 'enemyShot' ? 6 : height,
        source,
        sourceInk: sourceInks[name] ?? (['teleport', 'pickup', 'smoke'].includes(name) ? 71 : 70),
        color: name.startsWith('lamp') ? 70 : undefined,
        illustrative: ['teleport', 'pickup', 'smoke', 'muzzle', 'impact'].includes(name),
        sourceFile,
        sourceUrl: url(directory + sourceFile),
        masterUrl: url(master),
        crop: cell.source,
    };
});
const graphics = JSON.parse(
    fs.readFileSync(project + 'src/assets/graphics/zx-spectrum/graphics.json', 'utf8'),
);
const images = Object.fromEntries(
    ['objects', 'hero', 'enemies', 'operations'].map((name) => [
        name,
        url(project + 'src/assets/images/remastered/art/' + name + '.png'),
    ]),
);
const browser = await chromium.launch({ headless: true });
let captures;
try {
    const page = await browser.newPage();
    await serveReferenceModules(page);
    await page.route('https://mc.yandex.ru/**', (route) =>
        route.fulfill({ status: 204, body: '' }),
    );
    await page.goto('http://127.0.0.1:8091/');
    captures = await page.evaluate(
        async ({ inputs, graphics, images }) => {
            const [{ createRemasteredArt }, { createRemasteredSprites }, { createState }] =
                await Promise.all([
                    import('/view/remastered-art.js'),
                    import('/view/remastered-sprites.js'),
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
            function surface(width, height) {
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                return canvas;
            }
            function game(input) {
                const canvas = surface(256, 256);
                const context = canvas.getContext('2d');
                context.setTransform(8, 0, 0, 8, 128, 128);
                art.drawOperation(
                    context,
                    input.name,
                    { x: -input.displayWidth / 2, y: -input.displayHeight / 2, w: input.displayWidth, h: input.displayHeight },
                    input.color,
                );
                return canvas;
            }
            const results = {};
            const cards = new Map();
            const sourceColors = [
                '#000000',
                '#0000ff',
                '#ff0000',
                '#ff00ff',
                '#00ff00',
                '#00ffff',
                '#ffff00',
                '#ffffff',
            ];
            const sourceNames = [
                'black',
                'blue',
                'red',
                'magenta',
                'green',
                'cyan',
                'yellow',
                'white',
            ];
            function coloredSource(image, ink) {
                const canvas = surface(image.naturalWidth, image.naturalHeight);
                const paint = canvas.getContext('2d');
                paint.drawImage(image, 0, 0);
                const bitmap = paint.getImageData(0, 0, canvas.width, canvas.height);
                const color = sourceColors[ink & 7]
                    .slice(1)
                    .match(/../g)
                    .map((channel) => parseInt(channel, 16));
                for (let index = 0; index < bitmap.data.length; index += 4) {
                    if (!(bitmap.data[index] || bitmap.data[index + 1] || bitmap.data[index + 2]))
                        bitmap.data[index + 3] = 0;
                    else
                        for (let channel = 0; channel < 3; channel++)
                            bitmap.data[index + channel] = color[channel];
                }
                paint.putImageData(bitmap, 0, 0);
                return canvas;
            }
            for (const input of inputs) {
                const [original, master] = await Promise.all([
                    decode(input.sourceUrl),
                    decode(input.masterUrl),
                ]);
                const canvas = surface(1120, 384);
                const context = canvas.getContext('2d');
                context.fillStyle = '#0a1422';
                context.fillRect(0, 0, canvas.width, canvas.height);
                context.fillStyle = '#eef5ff';
                context.font = 'bold 22px system-ui,sans-serif';
                context.fillText(input.label, 16, 31);
                context.fillStyle = '#91a9c6';
                context.font = '13px system-ui,sans-serif';
                context.fillText(input.source, 16, 55);
                context.fillStyle = '#76ddff';
                context.fillText(
                    `8-bit / bright ${sourceNames[input.sourceInk & 7]} (${input.sourceInk})`,
                    180,
                    82,
                );
                context.fillStyle = '#9aefb4';
                context.fillText('High-resolution master / saved crop', 460, 82);
                context.fillText(
                    `Game sprite: ${input.displayWidth}×${input.displayHeight}px (8× view)`,
                    740,
                    82,
                );
                for (const x of [180, 460, 740]) {
                    context.fillStyle = '#02060c';
                    context.fillRect(x, 96, 256, 256);
                }
                context.imageSmoothingEnabled = false;
                // Use the same native aspect and 8x view as the game column.
                const sourceWidth = input.width * 8, sourceHeight = input.height * 8;
                context.drawImage(coloredSource(original, input.sourceInk),
                    180 + (256 - sourceWidth) / 2, 96 + (256 - sourceHeight) / 2,
                    sourceWidth, sourceHeight);
                context.imageSmoothingEnabled = true;
                const crop = input.crop;
                const fit = Math.min(248 / crop.w, 248 / crop.h);
                context.drawImage(
                    master,
                    crop.x,
                    crop.y,
                    crop.w,
                    crop.h,
                    464 + (248 - crop.w * fit) / 2,
                    100 + (248 - crop.h * fit) / 2,
                    crop.w * fit,
                    crop.h * fit,
                );
                context.drawImage(game(input), 740, 96);
                context.fillStyle = input.illustrative ? '#ffc887' : '#91a9c6';
                context.font = '12px system-ui,sans-serif';
                context.fillText(
                    input.illustrative
                        ? 'No dedicated original bitmap; source column illustrates shared particles.'
                        : 'Source movement and placement are separate from this asset comparison.',
                    16,
                    373,
                );
                cards.set(input.name, canvas);
                results[input.name + '-comparison.png'] = canvas.toDataURL('image/png');
            }
            for (const category of ['projectiles', 'mechanisms', 'effects']) {
                const selected = inputs.filter((input) => input.category === category);
                const canvas = surface(1120, 62 + selected.length * 394);
                const context = canvas.getContext('2d');
                context.fillStyle = '#040a12';
                context.fillRect(0, 0, canvas.width, canvas.height);
                context.fillStyle = '#eef5ff';
                context.font = 'bold 24px system-ui,sans-serif';
                context.fillText(`Exolon: ${category} / 8-bit, master and game sprite`, 16, 38);
                selected.forEach((input, index) =>
                    context.drawImage(cards.get(input.name), 0, 62 + index * 394),
                );
                results['overview-' + category + '.png'] = canvas.toDataURL('image/png');
            }
            // Correct original runtime sequences. The historical catalog used enemy
            // crescent frames 1–4 by mistake; its files remain untouched.
            const sequences = [
                { label: 'Small explosion', shifted: true, frames: [3, 4, 5, 3, 5, 4, 5, 5, 5, 6] },
                {
                    label: 'Large explosion',
                    shifted: false,
                    frames: [5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 0],
                },
            ];
            const phases = surface(1984, 490);
            const phasePaint = phases.getContext('2d');
            phasePaint.fillStyle = '#040a12';
            phasePaint.fillRect(0, 0, phases.width, phases.height);
            phasePaint.fillStyle = '#eef5ff';
            phasePaint.font = 'bold 23px system-ui,sans-serif';
            phasePaint.fillText(
                'Actual explosion sequences: source masks and current runtime effect',
                16,
                33,
            );
            phasePaint.font = '13px system-ui,sans-serif';
            phasePaint.fillStyle = '#99b0cd';
            phasePaint.fillText(
                'Yellow pixels are the original masks; the adjacent image is the generated effect sampled at that tick. Blank terminal frames stay blank in the source.',
                16,
                58,
            );
            for (const [row, sequence] of sequences.entries()) {
                const y = 88 + row * 192;
                phasePaint.fillStyle = '#eef5ff';
                phasePaint.font = 'bold 16px system-ui,sans-serif';
                phasePaint.fillText(sequence.label, 16, y + 20);
                phasePaint.font = '12px system-ui,sans-serif';
                phasePaint.fillText(
                    sequence.shifted ? 'Shifted8×8 bank' : 'Small16×16 bank',
                    16,
                    y + 42,
                );
                for (const [age, frame] of sequence.frames.entries()) {
                    const x = 180 + age * 164;
                    phasePaint.fillStyle = '#91a9c6';
                    phasePaint.fillText(`Tick ${age} / mask ${frame}`, x, y + 18);
                    const original = surface(64, 64);
                    const paint = original.getContext('2d');
                    const size = sequence.shifted ? 8 : 16;
                    paint.fillStyle = '#ffff58';
                    for (let py = 0; py < size; py++)
                        for (let px = 0; px < size; px++) {
                            const byte = sequence.shifted
                                ? graphics.shifted[frame * 64 + py * 2 + (px >> 3)]
                                : graphics.small[frame * 32 + py * 2 + (px >> 3)];
                            if (byte & (128 >> (px & 7)))
                                paint.fillRect(
                                    (px * 64) / size,
                                    (py * 64) / size,
                                    64 / size,
                                    64 / size,
                                );
                        }
                    phasePaint.drawImage(original, x, y + 38);
                    const modern = surface(128, 128);
                    const context = modern.getContext('2d');
                    context.setTransform(4, 0, 0, 4, -64, -64);
                    const sprites = createRemasteredSprites(graphics);
                    const state = createState({ tiles: Array(768).fill(null) });
                    state.player.x = -1000;
                    state.player.y = -1000;
                    const event = sequence.shifted
                        ? { type: 'explosion', x: 32, y: 32 }
                        : { type: 'enemy-destroyed', x: 32, y: 32, points: 150 };
                    sprites.observe(state, [event]);
                    state.tick = age;
                    sprites.draw(context, state, (age * 1000) / 30, 0, art);
                    phasePaint.drawImage(modern, x + 66, y + 6, 96, 96);
                    sprites.reset();
                }
            }
            results['overview-phases.png'] = phases.toDataURL('image/png');
            art.reset();
            return results;
        },
        { inputs, graphics, images },
    );
} finally {
    await browser.close();
}

const catalog = {
    created: '2026-11-28',
    description:
        'Original source, exact saved master crops and actual drawOperation output at nominal gameplay sizes. Source samples for modern-only feedback are explicitly illustrative.',
    atlas: {
        path: '../../../../src/assets/images/remastered/art/operations.png',
        sha256: packing.sha256,
    },
    records: inputs.map(
        ({
            name,
            label,
            category,
            width,
            height,
            displayWidth,
            displayHeight,
            source,
            sourceInk,
            illustrative,
            crop,
            color,
            sourceFile,
        }) => ({
            name,
            label,
            category,
            source,
            sourceInk,
            illustrative,
            nominalSize: { width, height },
            displaySize: { width: displayWidth, height: displayHeight },
            color,
            master: name + '-master.png',
            crop,
            original: sourceFile,
            comparison: name + '-comparison.png',
        }),
    ),
    sequences: {
        small: { bank: 'shifted', frames: [3, 4, 5, 3, 5, 4, 5, 5, 5, 6] },
        large: { bank: 'small', frames: [5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 0] },
    },
    captures: [],
};
for (const [file, data] of Object.entries(captures)) {
    const bytes = Buffer.from(data.split(',')[1], 'base64');
    if (!bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
        throw Error(`Invalid PNG capture ${file}`);
    fs.writeFileSync(directory + file, bytes);
    catalog.captures.push({ file, sha256: hash(bytes) });
}
fs.writeFileSync(directory + 'catalog.json', JSON.stringify(catalog, null, 2) + '\n');
const sections = ['projectiles', 'mechanisms', 'effects']
    .map((category) => {
        const records = catalog.records.filter((entry) => entry.category === category);
        return `<section class="catalog__section"><h2 class="catalog__heading">${category[0].toUpperCase() + category.slice(1)}</h2>${records.map((entry) => `<article class="catalog__row"><h3 class="catalog__title">${entry.label}</h3><img class="catalog__comparison" src="${entry.comparison}" alt="${entry.label}: original source, high-resolution master and game sprite" loading="lazy"><p class="catalog__notes">${entry.source}. Nominal game size: ${entry.nominalSize.width}×${entry.nominalSize.height}px.</p><p class="catalog__links"><a class="catalog__link" href="${entry.master}">Saved master</a> · <a class="catalog__link" href="${entry.original}">Original source sample</a></p></article>`).join('\n')}</section>`;
    })
    .join('\n');
fs.writeFileSync(
    directory + 'index.html',
    `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Exolon projectiles, mechanisms and effects</title><style>
.catalog-page{margin:0;background:#040a12;color:#e6efff;font:16px system-ui,sans-serif}.catalog{max-width:1160px;margin:0 auto;padding:24px;display:flex;flex-direction:column;gap:20px}.catalog__section{display:flex;flex-direction:column;gap:14px}.catalog__heading{font-size:25px;margin:12px 0}.catalog__row{background:#0a1422;padding:16px;border-radius:10px}.catalog__comparison{display:block;width:100%;height:auto}.catalog__title{font-size:20px;margin:0 0 10px}.catalog__notes{color:#aac0da;margin:10px 0}.catalog__links{margin:10px 0 0}.catalog__link{color:#76ddff}
</style></head><body class="catalog-page"><main class="catalog"><h1>Exolon: projectiles, mechanisms and effects</h1><p>Twenty-four saved high-resolution masters beside their original source samples in documented source ink colors and actual runtime drawOperation output. Game sprites use their nominal gameplay sizes, enlarged eight times for inspection. Lamp materials use yellow source ink; other masters retain their saved colors.</p><p>Teleport, pickup, smoke, muzzle and impact have no dedicated original bitmap. Their source panels illustrate shared particles. Reused airborne enemies, pursuer and hostile missiles remain in the <a class="catalog__link" href="../enemies-2026-11-28/index.html">enemy comparison catalog</a>.</p><nav><a class="catalog__link" href="overview-projectiles.png">Projectiles overview</a> · <a class="catalog__link" href="overview-mechanisms.png">Mechanisms overview</a> · <a class="catalog__link" href="overview-effects.png">Effects overview</a> · <a class="catalog__link" href="overview-phases.png">Correct explosion sequences</a> · <a class="catalog__link" href="packing.json">Packing and crops</a> · <a class="catalog__link" href="generation.json">Generation records</a></nav><p>The historical comparison remains unchanged. Its large-explosion source labels were incorrect: the corrected source sequence is 5,5,6,6,7,7,8,8,9,9,0; frames 1–4 are crescent enemies.</p>${sections}</main></body></html>\n`,
);
console.log(
    JSON.stringify({
        comparisons: catalog.records.length,
        captures: catalog.captures.length,
        directory,
    }),
);
