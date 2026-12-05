import test from 'node:test';
import assert from 'node:assert/strict';
import {
    readGameIdentity,
    readLaunchPlatform,
    LAUNCH_CHOICES,
    launchPlatformQuery,
} from '../../src/utils/game-launch.ts';
import { GRAPHICS_MODES } from '../../src/constants/graphics.ts';
import { PLATFORM_CHOICES } from '../../src/constants/platforms.ts';

test('Amiga is a separate game identity and never a graphics or Split mode', () => {
    assert.equal(readGameIdentity('?platform=amiga&level=41'), 'amiga');
    assert.equal(readGameIdentity('?graphics=amiga'), 'classic');
    assert.equal(readGameIdentity('?game=unknown'), 'classic');
    assert.equal(readGameIdentity(''), 'classic');
    assert.equal(
        GRAPHICS_MODES.some((mode: string) => mode === 'amiga'),
        false,
    );
    assert.equal(
        PLATFORM_CHOICES.some((choice) => (choice.mode as string) === 'amiga'),
        false,
    );
    assert.deepEqual(
        LAUNCH_CHOICES.map((choice) => choice.mode),
        ['retro', 'c64', 'cpc', 'sharp-mz800', 'amiga', 'atari-st', 'remastered', 'split'],
    );
    assert.equal(
        LAUNCH_CHOICES.find((choice) => choice.mode === 'amiga')?.image,
        './assets/images/amiga/loading.png',
    );
});

test('Atari ST has its own game identity, banner and independent presentation', () => {
    assert.equal(readGameIdentity('?platform=atari-st&level=10'), 'atari-st');
    assert.equal(readGameIdentity('?graphics=atari-st'), 'classic');
    assert.equal(LAUNCH_CHOICES.find((choice) => choice.mode === 'amiga')?.name, 'Amiga 500');
    assert.equal(LAUNCH_CHOICES.find((choice) => choice.mode === 'atari-st')?.name, 'Atari ST');
    assert.equal(
        LAUNCH_CHOICES.find((choice) => String(choice.mode) === 'atari-st')?.image,
        './assets/images/atari-st/loading.png',
    );
    assert.equal(
        GRAPHICS_MODES.some((mode) => String(mode) === 'atari-st'),
        false,
    );
});

test('VR keeps its direct game identity while Split replaces its home banner', () => {
    assert.equal(readGameIdentity('?platform=vr&level=41'), 'vr');
    assert.equal(readGameIdentity('?graphics=vr'), 'classic');
    assert.deepEqual(LAUNCH_CHOICES.at(-1), {
        mode: 'split',
        query: 'split',
        name: 'Split',
        image: './assets/images/zx-spectrum/loading.png',
    });
    assert.equal(readLaunchPlatform('?platform=vr'), 'vr');
    assert.equal(readLaunchPlatform('?platform=split'), 'split');
    assert.equal(
        LAUNCH_CHOICES.some((choice) => String(choice.mode) === 'vr'),
        false,
    );
    assert.equal(
        GRAPHICS_MODES.some((mode) => String(mode) === 'vr'),
        false,
    );
    assert.equal(
        PLATFORM_CHOICES.some((choice) => String(choice.mode) === 'vr'),
        false,
    );
});

test('modern and legacy registries keep VR outside legacy game generation', async () => {
    const configuration = await import('../../rolldown.config.mjs');
    assert.deepEqual(Object.keys(configuration.gameEntries), [
        'classic',
        'amiga',
        'atari-st',
        'vr',
    ]);
    assert.deepEqual(Object.keys(configuration.legacyGameEntries), [
        'classic',
        'amiga',
        'atari-st',
    ]);
});

test('removed game parameters no longer choose a native game', () => {
    assert.equal(readGameIdentity('?game=amiga'), 'classic');
    assert.equal(readGameIdentity('?game=atari-st'), 'classic');
    assert.equal(readGameIdentity('?game=vr'), 'classic');
});

test('direct launch requires a valid platform and normalizes its public name', () => {
    for (const query of [
        '',
        '?platform=',
        '?platform=unknown',
        '?platform=cpc',
        '?level=41',
        '?game=amiga&graphics=c64',
    ])
        assert.equal(readLaunchPlatform(query), undefined, query);
    assert.equal(readLaunchPlatform('?platform=%20ZX-Spectrum%20'), 'retro');
    assert.equal(readLaunchPlatform('?platform=Remastered'), 'remastered');
    assert.equal(readLaunchPlatform('?platform=Atari-ST'), 'atari-st');
    assert.equal(readLaunchPlatform('?platform=%20AMSTRAD-CPC%20'), 'cpc');
    assert.equal(LAUNCH_CHOICES.find((choice) => choice.mode === 'cpc')?.query, 'amstrad-cpc');
    assert.equal(launchPlatformQuery('cpc'), 'amstrad-cpc');
    for (const mode of [...GRAPHICS_MODES, 'amiga', 'atari-st', 'vr'])
        if (mode !== 'cpc') assert.equal(launchPlatformQuery(mode), mode);
    assert.equal(readLaunchPlatform('?platform=c64&game=amiga&graphics=cpc'), 'c64');
});
