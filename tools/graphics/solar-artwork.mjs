// Offline conversion only. Production builds copy the saved JPEG/alpha pairs.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { decodePng } from './png.mjs';

const root = new URL('../../', import.meta.url);
const runtime = new URL('src/assets/images/remastered/art/', root);
const archive = new URL('originals/images/remastered/jpeg-solar-2026-12-05/', root);
const cleanup = new URL('originals/images/remastered/jpeg-solar-cleanup-2026-12-05/', root);
const previous = JSON.parse(await readFile(new URL('manifest.json', archive), 'utf8'));
const minimumSeedAlpha = 16;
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
// Clear hidden and nearly invisible quantized RGB, without extending the outline.
// Full chroma resolution in cjpeg preserves edges without an added color border.
function prepareColor({ width, height, rgba }) {
    const color = Buffer.alloc(width * height * 3);
    for (let pixel = 0; pixel < width * height; pixel++) {
        const offset = pixel * 4;
        if (rgba[offset + 3] >= minimumSeedAlpha)
            color.set(rgba.subarray(offset, offset + 3), pixel * 3);
    }
    return Buffer.concat([Buffer.from(`P6\n${width} ${height}\n255\n`), color]);
}
await mkdir(cleanup, { recursive: true });
const inputs = await Promise.all(
    sources.map(async (source) => {
        const bytes = await readFile(new URL(source.file, archive));
        if (digest(bytes) !== source.sha256) throw Error(`Original changed: ${source.name}`);
        const previousColor = previous.images
            .find((image) => image.name === source.name)
            .files.find((file) => file.file === `${source.name}.jpg`);
        const saved = new URL(`previous-${source.name}.jpg`, cleanup);
        const previousBytes = await readFile(saved).catch(async (error) => {
            if (error.code !== 'ENOENT') throw error;
            const bytes = await readFile(new URL(previousColor.file, runtime));
            if (digest(bytes) !== previousColor.sha256)
                throw Error(`Previous JPEG changed: ${source.name}`);
            await writeFile(saved, bytes);
            return bytes;
        });
        if (digest(previousBytes) !== previousColor.sha256)
            throw Error(`Archived JPEG changed: ${source.name}`);
        const image = decodePng(bytes);
        if (image.width !== 1254 || image.height !== 1254)
            throw Error(`Unexpected dimensions: ${source.name}`);
        const mask = await readFile(new URL(`${source.name}-alpha.png`, runtime));
        const after = decodePng(mask);
        if (after.width !== image.width || after.height !== image.height)
            throw Error(`Mask dimensions changed: ${source.name}`);
        for (let offset = 3; offset < image.rgba.length; offset += 4)
            if (image.rgba[offset] !== after.rgba[offset])
                throw Error(`Alpha changed: ${source.name}`);
        return {
            ...source,
            bytes: bytes.length,
            previousColor,
            color: prepareColor(image),
            mask,
        };
    }),
);
const version = spawnSync('cjpeg', ['-version'], { encoding: 'utf8' });
if (version.error) throw version.error;
if (version.status !== 0) throw Error(version.stderr);
const encoder = (version.stdout + version.stderr).trim();
const manifest = {
    created: '2026-12-05',
    quality: 0.9,
    width: 1254,
    height: 1254,
    transparentBackground: [0, 0, 0],
    encoder,
    chromaSubsampling: '4:4:4',
    edgePadding: 0,
    minimumSeedAlpha,
    images: [],
};
for (const input of inputs) {
    const color = execFileSync('cjpeg', ['-quality', '90', '-sample', '1x1', '-optimize'], {
        input: input.color,
        maxBuffer: 16 * 1024 * 1024,
    });
    const mask = input.mask;
    const files = [];
    for (const [file, bytes] of [
        [`${input.name}.jpg`, color],
        [`${input.name}-alpha.png`, mask],
    ]) {
        if (file.endsWith('.jpg')) await writeFile(new URL(file, runtime), bytes);
        files.push({ file, bytes: bytes.length, sha256: digest(bytes) });
    }
    manifest.images.push({
        name: input.name,
        source: `../jpeg-solar-2026-12-05/${input.file}`,
        sourceBytes: input.bytes,
        sourceSha256: input.sha256,
        previousColor: { ...input.previousColor, file: `previous-${input.name}.jpg` },
        files,
        alphaUnchanged: true,
    });
    console.log(
        `${input.name}: ${input.bytes} -> ${color.length + mask.length} bytes; alpha unchanged`,
    );
}
await writeFile(new URL('manifest.json', cleanup), JSON.stringify(manifest, null, 2) + '\n');
