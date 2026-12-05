import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import { serveReferenceModules } from './reference-mode.ts';

export async function checkRemasteredRocketAudio(browser: Browser, name: string) {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await serveReferenceModules(page);
    await page.route('**/rocket-audio-check', (route) =>
        route.fulfill({
            contentType: 'text/html',
            body: '<button id="start">Check rocket audio</button><output id="result"></output>',
        }),
    );
    try {
        await page.goto('http://127.0.0.1:8091/rocket-audio-check');
        await page.evaluate(async () => {
            const [{ createAudio }, { createState, step }] = await Promise.all([
                import(new URL('./view/audio.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/audio.ts')
                >,
                import(new URL('./model/state.js', document.baseURI).href) as Promise<
                    typeof import('../../src/model/state.ts')
                >,
            ]);
            async function checkRocketAudio() {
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
                    audio.handle([{ type: 'explosion' }]);
                    const ordinary = sources.at(-1)!.source.buffer!;
                    audio.handle([{ type: 'grenade' }]);
                    const launch = sources.at(-1)!;
                    const state = createState({ id: 0, tiles: Array(768).fill(null), objects: [] });
                    state.grenade = { x: 124, y: 80, dx: 1, phase: 1 };
                    const ended = step(state, {});
                    audio.handle(ended.events);
                    const arrival = sources.at(-1)!;
                    const samples = arrival.source.buffer!.getChannelData(0);
                    const peak = samples.reduce(
                        (value, sample) => Math.max(value, Math.abs(sample)),
                        0,
                    );
                    audio.stop();
                    audio.handle([{ type: 'grenade' }]);
                    const nextLaunch = sources.at(-1)!;
                    audio.setGraphicsMode('retro');
                    audio.handle([{ type: 'explosion' }]);
                    const original = sources.at(-1)!.source.buffer;
                    audio.handle(ended.events);
                    output.textContent = JSON.stringify({
                        running: context.state === 'running',
                        ended: ended.state.grenade === null,
                        cutLaunch: launch.stopped,
                        distinct:
                            arrival.source.buffer !== ordinary &&
                            arrival.source.buffer !== launch.source.buffer,
                        stereo: arrival.source.buffer!.numberOfChannels === 2,
                        peak,
                        quietEnd: Math.abs(samples.at(-1)!) < 0.0001,
                        paused: arrival.stopped,
                        switched: nextLaunch.stopped,
                        original: sources.at(-1)!.source.buffer === original,
                        count: sources.length,
                    });
                } catch (error) {
                    output.textContent = JSON.stringify({ error: String(error) });
                } finally {
                    audio.destroy();
                }
            }
            document
                .getElementById('start')!
                .addEventListener('click', checkRocketAudio, { once: true });
        });
        await page.locator('#start').click();
        await page.waitForFunction(() => document.getElementById('result')!.textContent !== '');
        const result: Record<string, boolean | number | string> = JSON.parse(
            (await page.locator('#result').textContent()) || '{}',
        );
        assert.equal(result.error, undefined);
        for (const key of [
            'running',
            'ended',
            'cutLaunch',
            'distinct',
            'stereo',
            'quietEnd',
            'paused',
            'switched',
            'original',
        ])
            assert.equal(result[key], true, `${name}: ${key}`);
        assert.ok(Number(result.peak) > 0.1 && Number(result.peak) < 0.95);
        assert.equal(result.count, 6, 'One source per effect, with no duplicate impact');
        assert.deepEqual(errors, []);
        console.log(
            `PASS: ${name} native Remastered rocket launch/arrival audio, early impact, pause, bank switch and original explosion.`,
        );
    } finally {
        await page.close();
    }
}
