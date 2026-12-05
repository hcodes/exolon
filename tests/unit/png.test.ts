import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { decodePng, encodePng } from '../../tools/graphics/png.mjs';
import { createSocialPreview } from '../../tools/build/social-preview.mjs';
import { pngFingerprint } from '../helpers/png.ts';

const palette = [
    [10, 20, 30],
    [240, 80, 40],
    [20, 220, 90],
    [50, 70, 250],
];
// Fixed fixtures packed independently of the production codec. Each contains two IDAT chunks;
// successive scanlines use PNG filter types 0 through 4, including sub-byte row padding.
const fixtures = [
    {
        depth: 1,
        png: 'iVBORw0KGgoAAAANSUhEUgAAAAkAAAACAQMAAACwmGSQAAAABlBMVEUKFB7wUCgbkA05AAAAB0lEQVR4nGOIamBcSGo4lwAAAAdJREFUGg0ABXAB3MM3PKYAAAAASUVORK5CYII=',
        rows: [
            [0, 1, 0, 1, 1, 0, 1, 0, 1],
            [1, 0, 1, 0, 0, 1, 0, 1, 0],
        ],
    },
    {
        depth: 2,
        png: 'iVBORw0KGgoAAAANSUhEUgAAAAUAAAACAgMAAADtBP7OAAAADFBMVEUKFB7wUCgU3FoyRvprQmEuAAAAB0lEQVR4nGOQbmB84aDP8wAAAAdJREFUEgMABLQB3ZPPet4AAAAASUVORK5CYII=',
        rows: [
            [0, 1, 2, 3, 2],
            [3, 2, 1, 0, 1],
        ],
    },
    {
        depth: 4,
        png: 'iVBORw0KGgoAAAANSUhEUgAAAAcAAAAFBAMAAAB7tOvrAAAADFBMVEUKFB7wUCgU3FoyRvprQmEuAAAAA3RSTlMAQMifsMFZAAAAEUlEQVR4nGNgVFZkYDS6xyTH9EBB4adBlSsAAAARSURBVAGzxO3nEiyP5JjuAgBIOAdRzjcCEwAAAABJRU5ErkJggg==',
        rows: [
            [0, 1, 2, 3, 2, 1, 0],
            [3, 2, 1, 0, 1, 2, 3],
            [1, 2, 3, 0, 3, 2, 1],
            [2, 1, 0, 3, 0, 1, 2],
            [0, 3, 2, 1, 2, 3, 0],
        ],
        alpha: [0, 64, 200],
    },
    {
        depth: 8,
        png: 'iVBORw0KGgoAAAANSUhEUgAAAAMAAAAFCAMAAAC3r6aQAAAADFBMVEUKFB7wUCgU3FoyRvprQmEuAAAADklEQVR4nAXBgQEAAAiCMI3+PzwblrsAAAAOSURBVJnaklLOMTDnig81rwcOa5MLLwAAAABJRU5ErkJggg==',
        rows: [
            [0, 1, 3],
            [3, 2, 0],
            [1, 2, 3],
            [2, 1, 0],
            [0, 3, 1],
        ],
    },
];

for (const fixture of fixtures)
    test(`PNG decodes ${fixture.depth}-bit palette indices, filters and transparency`, () => {
        const result = decodePng(Buffer.from(fixture.png, 'base64'));
        assert.equal(result.width, fixture.rows[0].length);
        assert.equal(result.height, fixture.rows.length);
        assert.deepEqual(
            [...result.rgba],
            fixture.rows
                .flat()
                .flatMap((index) => [...palette[index], fixture.alpha?.[index] ?? 255]),
        );
    });

test('PNG decodes optimized grayscale samples and transparent gray at every supported depth', () => {
    const grayscale = [
        {
            depth: 1,
            png: 'iVBORw0KGgoAAAANSUhEUgAAAAUAAAACAQAAAAC4ESvwAAAADElEQVR4nGPIYJwAAAHOAPoEXhdrAAAAAElFTkSuQmCC',
            rows: [
                [0, 1, 1, 0, 1],
                [1, 0, 0, 1, 0],
            ],
        },
        {
            depth: 2,
            png: 'iVBORw0KGgoAAAANSUhEUgAAAAUAAAACAgAAAAD/sVEgAAAAAnRSTlMAAQGU/a4AAAAOSURBVHicY5BuYHwSAwAEtAHd7DlLagAAAABJRU5ErkJggg==',
            rows: [
                [0, 1, 2, 3, 2],
                [3, 2, 1, 0, 1],
            ],
            transparent: 1,
        },
        {
            depth: 4,
            png: 'iVBORw0KGgoAAAANSUhEUgAAAAUAAAACBAAAAABw8aSAAAAAEElEQVR4nGNgXb+A8VcYAwALAwKmS7a4KAAAAABJRU5ErkJggg==',
            rows: [
                [0, 5, 10, 15, 10],
                [15, 10, 5, 0, 5],
            ],
        },
        {
            depth: 8,
            png: 'iVBORw0KGgoAAAANSUhEUgAAAAUAAAACCAAAAAC1AUmBAAAAAnRSTlMAVW2SaEMAAAAVSURBVHicY2AIXfV/FeP/1atXhwIAIU8F/5DkRd4AAAAASUVORK5CYII=',
            rows: [
                [0, 85, 170, 255, 170],
                [255, 170, 85, 0, 85],
            ],
            transparent: 85,
        },
    ];
    for (const fixture of grayscale) {
        const result = decodePng(Buffer.from(fixture.png, 'base64'));
        assert.equal(result.width, 5);
        assert.equal(result.height, 2);
        assert.deepEqual(
            [...result.rgba],
            fixture.rows.flat().flatMap((sample) => {
                const level = (sample * 255) / ((1 << fixture.depth) - 1);
                return [level, level, level, sample === fixture.transparent ? 0 : 255];
            }),
            `${fixture.depth}-bit grayscale`,
        );
    }
});

test('PNG rejects missing palette entries and corrupt palette checksums', () => {
    const missing =
        'iVBORw0KGgoAAAANSUhEUgAAAAIAAAABAQMAAADO7O3JAAAABUlEQVR4nGNwABcWoFQAAAAFSURBVAAAQgBBPklxYQAAAABJRU5ErkJggg==';
    const undefinedIndex =
        'iVBORw0KGgoAAAANSUhEUgAAAAIAAAABBAMAAAAGDGK5AAAADFBMVEUKFB7wUCgU3FoyRvprQmEuAAAABUlEQVR4nGNgASrTgpMAAAAFSURBVAAABgAFOGvR9AAAAABJRU5ErkJggg==';
    assert.throws(() => decodePng(Buffer.from(missing, 'base64')), /palette/i);
    assert.throws(() => decodePng(Buffer.from(undefinedIndex, 'base64')), /palette index/i);
    const corrupt = Buffer.from(fixtures[2].png, 'base64');
    corrupt[corrupt.indexOf('PLTE') + 4] ^= 1;
    assert.throws(() => decodePng(corrupt), /checksum/);
});

test('PNG RGBA encoding retains channel bytes and transparent RGB', () => {
    const rgba = Uint8Array.from([12, 34, 56, 0, 78, 90, 123, 128, 45, 67, 89, 255]);
    assert.deepEqual(decodePng(encodePng(3, 1, rgba)).rgba, rgba);
});

test('PNG preservation accepts another encoding and detects pixel, alpha and dimension changes', () => {
    const fixture = fixtures[2];
    const rgba = Uint8Array.from(
        fixture.rows.flat().flatMap((index) => [...palette[index], fixture.alpha?.[index] ?? 255]),
    );
    const expected = {
        width: 7,
        height: 5,
        rgbaSha256: createHash('sha256').update(rgba).digest('hex'),
    };
    const indexed = Buffer.from(fixture.png, 'base64'),
        truecolor = encodePng(7, 5, rgba);
    assert.notDeepEqual(indexed, truecolor);
    assert.deepEqual(pngFingerprint(indexed), expected);
    assert.deepEqual(pngFingerprint(truecolor), expected);
    for (const channel of [12, 15]) {
        const altered = rgba.slice();
        altered[channel] ^= 1;
        assert.notDeepEqual(
            pngFingerprint(encodePng(7, 5, altered)),
            expected,
            channel === 15 ? 'Alpha mutation must fail' : 'Color mutation must fail',
        );
    }
    assert.notDeepEqual(
        pngFingerprint(encodePng(5, 7, rgba)),
        expected,
        'Same pixel bytes with different dimensions must fail',
    );
});

test('social preview accepts the optimized banner and retains every original pixel', async () => {
    // Independent RGBA hash preserved in originals/images/loading-screens-provenance.json.
    const expected = 'dcd3f49b0d2cb746b5a0755aede7f34ff2374d6fbb06c203888f821870c0ff6e';
    const root = new URL('../../src/', import.meta.url);
    const banner = decodePng(
        await readFile(new URL('assets/images/zx-spectrum/loading.png', root)),
    );
    const hash = (rgba: Uint8Array) => createHash('sha256').update(rgba).digest('hex');
    assert.equal(hash(banner.rgba), expected);
    const preview = decodePng(await createSocialPreview(root));
    assert.equal(preview.width, 1200);
    assert.equal(preview.height, 630);
    for (const dy of [0, 1])
        for (const dx of [0, 1]) {
            const copy = new Uint8Array(banner.rgba.length);
            for (let y = 0; y < banner.height; y++)
                for (let x = 0; x < banner.width; x++) {
                    const source = ((123 + y * 2 + dy) * preview.width + 624 + x * 2 + dx) * 4;
                    copy.set(preview.rgba.subarray(source, source + 4), (y * banner.width + x) * 4);
                }
            assert.equal(hash(copy), expected);
        }
});
