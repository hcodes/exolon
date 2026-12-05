import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkRemasteredTeleportAudio(browser: Browser, name: string) {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await serveReferenceModules(page);
    await page.route('**/teleport-audio-check', (route) =>
        route.fulfill({
            contentType: 'text/html',
            body: '<button id="start">Check teleport audio</button><output id="result"></output>',
        }),
    );
    try {
        await page.goto('http://127.0.0.1:8091/teleport-audio-check');
        await page.evaluate(async () => {
            const [{ createAudio }, { createState, step }] = await Promise.all([
                import(new URL('./view/audio.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/audio.ts')
                >,
                import(new URL('./model/state.js', document.baseURI).href) as Promise<
                    typeof import('../../src/model/state.ts')
                >,
            ]);
            async function checkTeleportAudio() {
                const output = document.getElementById('result')!;
                const context = new AudioContext();
                const sources: { source: AudioBufferSourceNode; stopped: boolean }[] = [];
                const createSource = context.createBufferSource.bind(context);
                context.createBufferSource = function createObservedSource() {
                    const source = createSource();
                    const record = { source, stopped: false };
                    const stop = source.stop.bind(source);
                    source.stop = function stopObservedSource(when?: number) {
                        record.stopped = true;
                        stop(when);
                    };
                    sources.push(record);
                    return source;
                };
                const audio = createAudio({ graphicsMode: 'remastered', context });
                try {
                    await audio.unlock();
                    let state = createState({
                        id: 0,
                        tiles: Array.from({ length: 768 }, (_, i) =>
                            i >= 576 ? { collision: 1, block: 33 } : null,
                        ),
                        objects: [
                            { id: 0, type: 6, x: 5, y: 13, instance: 0 },
                            { id: 1, type: 6, x: 20, y: 13, instance: 1 },
                        ],
                    });
                    let result = step(state, { jump: true });
                    const events = result.events.map((event) => event.type);
                    audio.handle(result.events);
                    const first = sources.at(-1)!;
                    for (let i = 0; i < 10; i++) {
                        state = result.state;
                        result = step(state, { jump: true });
                        audio.handle(result.events);
                    }
                    audio.handle([{ type: 'teleport-arrive' }]);
                    const once = sources.length === 1;
                    state = step(result.state, {}).state;
                    audio.handle(step(state, { jump: true }).events);
                    const repeated =
                        sources.length === 2 && sources[1].source.buffer === first.source.buffer;
                    audio.stop();
                    const paused = sources.every((record) => record.stopped);
                    audio.setGraphicsMode('retro');
                    audio.handle([{ type: 'teleport' }]);
                    const original = sources.at(-1)!.source.buffer!;
                    audio.setGraphicsMode('remastered');
                    audio.handle([{ type: 'teleport' }]);
                    const buffer = first.source.buffer!,
                        samples = buffer.getChannelData(0);
                    output.textContent = JSON.stringify({
                        running: context.state === 'running',
                        events,
                        once,
                        repeated,
                        paused,
                        stereo: buffer.numberOfChannels === 2,
                        duration: buffer.duration,
                        peak: samples.reduce(
                            (value, sample) => Math.max(value, Math.abs(sample)),
                            0,
                        ),
                        quietEnd: Math.abs(samples.at(-1)!) < 0.0001,
                        original: original.numberOfChannels === 1 && original.duration === 1.48,
                        cached: sources.at(-1)!.source.buffer === buffer,
                    });
                } catch (error) {
                    output.textContent = JSON.stringify({ error: String(error) });
                } finally {
                    audio.destroy();
                }
            }
            document
                .getElementById('start')!
                .addEventListener('click', checkTeleportAudio, { once: true });
        });
        await page.locator('#start').click();
        await page.waitForFunction(() => document.getElementById('result')!.textContent !== '');
        const result: Record<string, unknown> = JSON.parse(
            (await page.locator('#result').textContent()) || '{}',
        );
        assert.equal(result.error, undefined);
        assert.deepEqual(result.events, ['teleport', 'teleport-arrive']);
        for (const key of [
            'running',
            'once',
            'repeated',
            'paused',
            'stereo',
            'quietEnd',
            'original',
            'cached',
        ])
            assert.equal(result[key], true, `${name}: ${key}`);
        assert.ok(Number(result.duration) >= 1.48 && Number(result.duration) <= 1.54);
        assert.ok(Number(result.peak) > 0.1 && Number(result.peak) < 0.95);
        assert.deepEqual(errors, []);
        console.log(
            `PASS: ${name} Remastered teleport, single departure, held input, re-entry, pause and original bank.`,
        );
    } finally {
        await page.close();
    }
}
