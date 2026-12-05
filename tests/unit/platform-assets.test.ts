import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { LAUNCH_CHOICES } from '../../src/utils/game-launch.ts';
import { nativeBanners } from '../fixtures/png-pixels.ts';
import { pngFingerprint } from '../helpers/png.ts';

const root = new URL('../../', import.meta.url);
test('all eight platform banners are saved runtime assets', async () => {
    assert.equal(LAUNCH_CHOICES.length, 8);
    for (const { image } of LAUNCH_CHOICES) {
        assert.match(image, /^\.\/assets\/images\//);
        await access(new URL('src/' + image.slice(2), root));
    }
});
test('saved native banners preserve their original dimensions, colors and transparency', async () => {
    assert.equal(Object.keys(nativeBanners).length, 5, 'Retain all previously checked banners');
    for (const [file, reference] of Object.entries(nativeBanners)) {
        const bytes = await readFile(new URL(file, root));
        assert.deepEqual(pngFingerprint(bytes), reference.pixels, file);
    }
});
