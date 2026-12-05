import test from 'node:test';
import assert from 'node:assert/strict';
import type { RemasteredArtwork } from '../../src/types/graphics.ts';
import { createOptionalGraphicsInstaller } from '../../src/controllers/optional-graphics.ts';

test('optional Remastered backgrounds never delay readiness and ignore late failures or disposal', async () => {
    for (const outcome of ['ready', 'missing', 'rejected', 'disposed'] as const) {
        let finish!: (value: RemasteredArtwork | null) => void;
        let fail!: (error: Error) => void;
        const pending = new Promise<RemasteredArtwork | null>((resolve, reject) => {
            finish = resolve;
            fail = reject;
        });
        let disposed = false,
            enhancements = 0;
        const installed: RemasteredArtwork[] = [];
        const sprites = {
            objects: {} as HTMLImageElement,
            hero: {} as HTMLImageElement,
            enemies: {} as HTMLImageElement,
            operations: {} as HTMLImageElement,
        };
        const enhanced = { ...sprites, space: {} as HTMLImageElement };
        const ensure = createOptionalGraphicsInstaller({
            loaders: {
                c64: async () => null,
                cpc: async () => null,
                'sharp-mz800': async () => null,
            },
            renderer: {
                setC64Graphics: () => false,
                setCpcGraphics: () => false,
                setSharpGraphics: () => false,
            },
            isDisposed: () => disposed,
            onUnavailable() {
                throw Error('Optional backgrounds cannot reject launch readiness');
            },
            artwork: {
                load: async () => sprites,
                enhance() {
                    enhancements++;
                    return pending;
                },
                install(data) {
                    installed.push(data);
                },
            },
        });
        await ensure(['retro']);
        assert.equal(enhancements, 0);
        await ensure(['remastered']);
        await ensure(['remastered']);
        assert.deepEqual(
            installed,
            [sprites],
            'Required sprites are ready while the background is held',
        );
        assert.equal(enhancements, 1, 'Repeated selection shares the optional request');
        disposed = outcome === 'disposed';
        if (outcome === 'rejected') fail(Error('Image request failed'));
        else finish(outcome === 'missing' ? null : enhanced);
        await new Promise<void>(setImmediate);
        assert.deepEqual(installed, outcome === 'ready' ? [sprites, enhanced] : [sprites]);
    }
});

test('optional atlas pages stream independently and disposal blocks later updates', async () => {
    for (const stop of [false, true]) {
        let disposed = false;
        let finish!: () => void;
        const held = new Promise<void>((resolve) => {
            finish = resolve;
        });
        const image = {} as HTMLImageElement;
        const sprites: RemasteredArtwork = {
            objects: image,
            hero: image,
            enemies: image,
            operations: image,
        };
        const first = { ...sprites, space: image };
        const second = { ...first, spaceExtra: image };
        const third = { ...second, spacePlanets: image };
        const fourth = { ...third, spacePhenomena: image };
        const installed: RemasteredArtwork[] = [];
        const ensure = createOptionalGraphicsInstaller({
            loaders: {
                c64: async () => null,
                cpc: async () => null,
                'sharp-mz800': async () => null,
            },
            renderer: {
                setC64Graphics: () => false,
                setCpcGraphics: () => false,
                setSharpGraphics: () => false,
            },
            isDisposed: () => disposed,
            onUnavailable() {
                throw Error('Optional pages cannot block readiness');
            },
            artwork: {
                load: async () => sprites,
                async enhance(_data, onUpdate) {
                    onUpdate(first);
                    await held;
                    onUpdate(second);
                    onUpdate(third);
                    onUpdate(fourth);
                    return fourth;
                },
                install(data) {
                    installed.push(data);
                },
            },
        });
        await ensure(['remastered']);
        assert.deepEqual(installed, [sprites, first]);
        disposed = stop;
        finish();
        await new Promise<void>(setImmediate);
        assert.deepEqual(
            installed,
            stop ? [sprites, first] : [sprites, first, second, third, fourth],
        );
    }
});

test('Remastered waits for artwork before declaring launch readiness', async () => {
    let finish!: (value: RemasteredArtwork) => void;
    const pending = new Promise<RemasteredArtwork>((resolve) => {
        finish = resolve;
    });
    const ensure = createOptionalGraphicsInstaller({
        loaders: { c64: async () => null, cpc: async () => null, 'sharp-mz800': async () => null },
        renderer: {
            setC64Graphics: () => false,
            setCpcGraphics: () => false,
            setSharpGraphics: () => false,
        },
        isDisposed: () => false,
        onUnavailable: () => {},
        artwork: { load: () => pending, install() {} },
    });
    const ready = await Promise.race([
        ensure(['remastered']).then(() => true),
        new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 0)),
    ]);
    finish({
        objects: {} as HTMLImageElement,
        hero: {} as HTMLImageElement,
        enemies: {} as HTMLImageElement,
        operations: {} as HTMLImageElement,
    });
    assert.equal(ready, false, 'Remastered must not expose procedural frames while PNGs load');
    await ensure(['remastered']);
});

test('Remastered artwork loads only when selected, shares pending work and installs once', async () => {
    let finish!: (value: RemasteredArtwork) => void;
    const pending = new Promise<RemasteredArtwork>((resolve) => {
        finish = resolve;
    });
    let loads = 0;
    const installed: unknown[] = [];
    const images = {
        objects: {} as HTMLImageElement,
        hero: {} as HTMLImageElement,
        enemies: {} as HTMLImageElement,
        operations: {} as HTMLImageElement,
    };
    const ensure = createOptionalGraphicsInstaller({
        loaders: { c64: async () => null, cpc: async () => null, 'sharp-mz800': async () => null },
        renderer: {
            setC64Graphics: () => false,
            setCpcGraphics: () => false,
            setSharpGraphics: () => false,
        },
        isDisposed: () => false,
        onUnavailable: () => {
            throw new Error('Procedural Remastered remains available');
        },
        artwork: {
            load() {
                loads++;
                return pending;
            },
            install(value) {
                installed.push(value);
            },
        },
    });
    await ensure(['retro', 'gameboy']);
    assert.equal(loads, 0);
    const first = ensure(['remastered', 'remastered']);
    const second = ensure(['remastered']);
    assert.equal(loads, 1);
    finish(images);
    await Promise.all([first, second]);
    await ensure(['remastered']);
    assert.deepEqual(installed, [images]);
});

test('Remastered failures reject readiness and disposal prevents late installation', async () => {
    for (const outcome of ['disposed', 'missing', 'rejected'] as const) {
        let disposed = false;
        let finish!: () => void;
        const pending = new Promise<void>((resolve) => {
            finish = resolve;
        });
        let installs = 0;
        let loads = 0;
        const ensure = createOptionalGraphicsInstaller({
            loaders: {
                c64: async () => null,
                cpc: async () => null,
                'sharp-mz800': async () => null,
            },
            renderer: {
                setC64Graphics: () => false,
                setCpcGraphics: () => false,
                setSharpGraphics: () => false,
            },
            isDisposed: () => disposed,
            onUnavailable: () => {
                throw new Error('Procedural Remastered remains available');
            },
            artwork: {
                async load() {
                    loads++;
                    await pending;
                    if (outcome === 'rejected') throw new Error('Image request failed');
                    return outcome === 'missing'
                        ? null
                        : {
                              objects: {} as HTMLImageElement,
                              hero: {} as HTMLImageElement,
                              enemies: {} as HTMLImageElement,
                              operations: {} as HTMLImageElement,
                          };
                },
                install() {
                    installs++;
                },
            },
        });
        const loading = ensure(['remastered']);
        assert.equal(loads, 1, outcome);
        disposed = outcome === 'disposed';
        finish();
        if (outcome === 'disposed') {
            await loading;
            await ensure(['remastered']);
        } else {
            await assert.rejects(loading, /Could not load Remastered artwork/);
            await assert.rejects(ensure(['remastered']), /Could not load Remastered artwork/);
        }
        assert.equal(installs, 0, outcome);
        assert.equal(loads, 1, outcome);
    }
});

test('optional graphics installation shares pending work and ignores unrelated modes', async () => {
    let resolve!: (value: unknown) => void;
    const pending = new Promise((done) => {
        resolve = done;
    });
    let loads = 0;
    const installed: unknown[] = [];
    const missing: string[] = [];
    const bank = { platform: 'c64' };
    const ensure = createOptionalGraphicsInstaller({
        loaders: {
            c64: () => {
                loads++;
                return pending;
            },
            cpc: async () => null,
            'sharp-mz800': async () => null,
        },
        renderer: {
            setC64Graphics(data) {
                installed.push(data);
                return true;
            },
            setCpcGraphics: () => false,
            setSharpGraphics: () => false,
        },
        isDisposed: () => false,
        onUnavailable: (mode) => missing.push(mode),
    });
    const first = ensure(['c64', 'c64', 'remastered']);
    const second = ensure(['c64']);
    assert.equal(loads, 1);
    resolve(bank);
    await Promise.all([first, second]);
    await ensure(['c64']);
    assert.deepEqual(installed, [bank]);
    assert.deepEqual(missing, []);
});

test('optional graphics reports rejected artwork once and ignores late cancelled loads', async () => {
    let disposed = false;
    let resolve!: (value: unknown) => void;
    const pending = new Promise((done) => {
        resolve = done;
    });
    let lateInstalls = 0;
    const missing: string[] = [];
    const ensure = createOptionalGraphicsInstaller({
        loaders: { c64: async () => null, cpc: async () => null, 'sharp-mz800': () => pending },
        renderer: {
            setC64Graphics: () => {
                throw new Error('Malformed bank');
            },
            setCpcGraphics: () => false,
            setSharpGraphics: () => {
                lateInstalls++;
                return true;
            },
        },
        isDisposed: () => disposed,
        onUnavailable: (mode) => missing.push(mode),
    });
    await ensure(['c64', 'cpc', 'c64']);
    await ensure(['c64']);
    assert.deepEqual(missing, ['c64', 'cpc']);
    const late = ensure(['sharp-mz800']);
    disposed = true;
    resolve({});
    await late;
    assert.equal(lateInstalls, 0);
    assert.deepEqual(missing, ['c64', 'cpc']);
});
