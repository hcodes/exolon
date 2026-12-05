// Offline only. Bake native proportions into the saved object atlas.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { OBJECT_CELLS, getRemasteredObjectFrame } from '../../src/view/remastered-objects.ts';

const root = new URL('../../', import.meta.url);
const archive = new URL('originals/images/remastered/objects-proportions-2026-12-05/', root);
const source = await readFile(new URL('previous-objects.png', archive));
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const sourceSha256 = '3d7262d1f6e7286958ff2c8e249779e629e97faa3af3be5c00d0a9e36035e542';
if (digest(source) !== sourceSha256) throw Error('Preserved object atlas changed');
const previous = JSON.parse(
    await readFile(
        new URL('originals/images/remastered/objects-2026-11-28/packing.json', root),
        'utf8',
    ),
);
const cells = Object.entries(OBJECT_CELLS).map(([name, index]) => {
    const frame = getRemasteredObjectFrame(name);
    const native = previous.cells.find((cell) => cell.name === name).native;
    if (frame.w * native.h !== frame.h * native.w)
        throw Error(`Frame changes native proportions: ${name}`);
    // Thin ship masts must retain their source coverage instead of being
    // smoothed once here and a second time at display size.
    return { name, index, native, frame, resampling: name === 'ship' ? 'nearest' : 'smooth' };
});
const browser = await chromium.launch({ headless: true });
try {
    const page = await browser.newPage();
    const result = await page.evaluate(
        async ({ url, cells }) => {
            const image = new Image();
            image.src = url;
            await image.decode();
            if (image.naturalWidth !== 1536 || image.naturalHeight !== 1536)
                throw Error('Unexpected original atlas dimensions');
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 1536;
            const context = canvas.getContext('2d');
            context.imageSmoothingQuality = 'high';
            for (const { index, frame, resampling } of cells) {
                context.imageSmoothingEnabled = resampling !== 'nearest';
                context.drawImage(
                    image,
                    (index % 6) * 256,
                    Math.floor(index / 6) * 256,
                    256,
                    256,
                    frame.x,
                    frame.y,
                    frame.w,
                    frame.h,
                );
            }
            return canvas.toDataURL('image/png').split(',')[1];
        },
        { url: 'data:image/png;base64,' + source.toString('base64'), cells },
    );
    const bytes = Buffer.from(result, 'base64');
    await writeFile(new URL('src/assets/images/remastered/art/objects.png', root), bytes);
    await writeFile(
        new URL('manifest.json', archive),
        JSON.stringify(
            {
                created: '2026-12-05',
                width: 1536,
                height: 1536,
                source: 'previous-objects.png',
                sourceSha256,
                file: 'src/assets/images/remastered/art/objects.png',
                sha256: digest(bytes),
                bytes: bytes.length,
                cells,
            },
            null,
            2,
        ) + '\n',
    );
    console.log(`Packed ${cells.length} families in native proportions: ${bytes.length} bytes`);
} finally {
    await browser.close();
}
