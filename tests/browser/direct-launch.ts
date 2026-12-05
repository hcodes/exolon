import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import { openHome } from './navigation.ts';
import { installVrSupport } from './vr-support.ts';

const origin = 'http://127.0.0.1:8091/';

export async function checkDirectLaunch(browser: Browser, name: string) {
    for (const legacy of [false, true]) {
        for (const [platform, mode, width] of [
            ['zx-spectrum', 'retro', '256'],
            ['retro', 'retro', '256'],
            ['c64', 'c64', '256'],
            ['amstrad-cpc', 'cpc', '256'],
            ['sharp-mz800', 'sharp-mz800', '320'],
            ['remastered', 'remastered', '1024'],
            ['gameboy', 'gameboy', '256'],
            ['gameboy-color', 'gameboy-color', '256'],
            ['split', 'split', '1024'],
            ['amiga', 'amiga', '320'],
            ['atari-st', 'atari-st', '320'],
        ]) {
            const page = await browser.newPage();
            page.setDefaultTimeout(15000);
            const errors: string[] = [];
            page.on('pageerror', (error) => errors.push(error.message));
            await page.route('https://mc.yandex.ru/**', (route) =>
                route.fulfill({ status: 204, body: '' }),
            );
            try {
                await page.goto(
                    `${origin}?platform=${platform}&level=41&test=keep${legacy ? '&legacy=1' : ''}#game`,
                );
                // No input gesture: a direct link must reach the title by itself.
                await page.locator('#new-game:not([disabled])').waitFor({ state: 'attached' });
                assert.equal(await page.locator('#platform-picker').isVisible(), false);
                assert.equal(await page.locator('#graphics-mode').inputValue(), mode);
                assert.equal(await page.locator('#game').getAttribute('width'), width);
                const native = platform === 'amiga' || platform === 'atari-st';
                assert.equal(
                    await page.locator(native ? '#cheat-screen' : '#sector').textContent(),
                    native ? 'SCREEN 041 / 125' : '041 / 125',
                );
                assert.equal(await page.locator('#settings-panel').isVisible(), false);
                const address = new URL(page.url());
                assert.equal(
                    address.searchParams.get('platform'),
                    mode === 'cpc' ? 'amstrad-cpc' : mode,
                );
                assert.equal(address.searchParams.get('test'), 'keep');
                assert.equal(address.hash, '#game');
                await openHome(page);
                await page.locator('#platforms').press('Enter');
                await page.locator('[data-platform="retro"][aria-disabled="false"]').waitFor();
                assert.equal(await page.locator('#platform-picker').isVisible(), true);
                await page.locator('[data-platform="retro"]').press('Enter');
                await page.locator('#new-game:not([disabled])').waitFor({ state: 'attached' });
                assert.equal(await page.locator('#graphics-mode').inputValue(), 'retro');
                assert.deepEqual(errors, []);
            } finally {
                await page.close();
            }
        }
        for (const query of [
            '',
            'platform=',
            'platform=unknown',
            'platform=cpc',
            'game=amiga&graphics=c64',
        ]) {
            const page = await browser.newPage();
            try {
                await page.route('https://mc.yandex.ru/**', (route) =>
                    route.fulfill({ status: 204, body: '' }),
                );
                await page.goto(origin + '?' + query + (legacy ? '&legacy=1' : ''));
                await page.locator('[data-platform="retro"][aria-disabled="false"]').waitFor();
                assert.equal(await page.locator('#platform-picker').isVisible(), true);
                assert.equal(await page.locator('#game').count(), 0);
            } finally {
                await page.close();
            }
        }
    }
    for (const supported of [true, false]) {
        const page = await browser.newPage();
        await installVrSupport(page, supported ? 'supported' : 'pending');
        const requests: string[] = [];
        page.on('request', (request) => requests.push(request.url()));
        await page.route('https://mc.yandex.ru/**', (route) =>
            route.fulfill({ status: 204, body: '' }),
        );
        try {
            await page.goto(origin + '?platform=vr&level=41');
            const webgl = await page.evaluate(() =>
                Boolean(document.createElement('canvas').getContext('webgl2')),
            );
            if (supported && webgl) {
                await page.locator('#game[data-game="vr"][data-ready="true"]').waitFor();
                assert.equal(await page.locator('#platform-picker').count(), 0);
                assert.equal(await page.locator('#vr-screen-number').textContent(), '041 / 125');
            } else if (!supported) {
                await page.waitForFunction(() => window.__vrCapability.resolvers.length > 0);
                assert.equal(
                    requests.some((url) => /\/runtime\/vr\.js/.test(url)),
                    false,
                );
                await page.locator('[data-platform="retro"]').press('Enter');
                await page.locator('#new-game:not([disabled])').waitFor({ state: 'attached' });
                await page.evaluate(() => window.__vrCapability.resolvers[0](true));
                await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
                assert.equal(await page.locator('#graphics-mode').inputValue(), 'retro');
                assert.equal(
                    requests.some((url) => /\/runtime\/vr\.js/.test(url)),
                    false,
                );
            }
        } finally {
            await page.close();
        }
    }
    console.log(
        `PASS: ${name} direct platform URLs, level, picker return, removed parameters and guarded VR launch in modern/legacy.`,
    );
}
