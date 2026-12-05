import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import { openSettings, closeSettings } from './navigation.ts';

export async function checkRemasteredStartup(browser: Browser, name: string) {
    for (const scenario of [
        'direct',
        'legacy',
        'switch',
        'split',
        'cancelled',
        'cancelled-error',
    ] as const) {
        const page = await browser.newPage();
        await page.route('https://mc.yandex.ru/**', (route) =>
            route.fulfill({ status: 204, body: '' }),
        );
        let release = () => {};
        const gate = new Promise<void>((resolve) => {
            release = resolve;
        });
        await page.route('**/remastered/art/hero.png*', async (route) => {
            await gate;
            if (scenario === 'cancelled-error') await route.fulfill({ status: 503, body: '' });
            else await route.continue();
        });
        try {
            const requested = page.waitForRequest((request) =>
                request.url().includes('/remastered/art/hero.png'),
            );
            const cancelled = scenario === 'cancelled' || scenario === 'cancelled-error';
            const switching = scenario === 'switch' || scenario === 'split' || cancelled;
            await page.goto(
                'http://127.0.0.1:8091/?platform=' +
                    (switching ? 'zx-spectrum' : 'remastered') +
                    (scenario === 'legacy' ? '&legacy=1' : ''),
            );
            if (switching) {
                await page.locator('#new-game:not([disabled])').waitFor({ state: 'attached' });
                await openSettings(page);
                await page
                    .locator('#graphics-mode')
                    .selectOption(scenario === 'split' ? 'split' : 'remastered');
            }
            await requested;
            // Give the renderer two paint opportunities with the final atlas held.
            await page.evaluate(
                () =>
                    new Promise((resolve) =>
                        requestAnimationFrame(() => requestAnimationFrame(resolve)),
                    ),
            );
            if (switching) {
                assert.equal(
                    await page.locator('#game').getAttribute('data-graphics'),
                    'retro',
                    `${name} ${scenario}: current graphics must remain until the atlas is ready`,
                );
            } else {
                assert.equal(
                    await page.locator('#new-game').isDisabled(),
                    true,
                    `${name} ${scenario}: startup must wait for the selected artwork`,
                );
                assert.equal(
                    await page.locator('#game').evaluate((canvas: HTMLCanvasElement) => {
                        const data = canvas
                            .getContext('2d')!
                            .getImageData(0, 0, canvas.width, canvas.height).data;
                        return data.some((value, index) => index % 4 !== 3 && value > 32);
                    }),
                    false,
                    'No procedural title frame may flash before the saved artwork',
                );
            }
            if (cancelled) {
                await page.locator('#graphics-mode').selectOption('retro');
                const completed = page.waitForResponse((response) =>
                    response.url().includes('/remastered/art/hero.png'),
                );
                release();
                await (await completed).finished();
                await page.evaluate(
                    () =>
                        new Promise((resolve) =>
                            requestAnimationFrame(() => requestAnimationFrame(resolve)),
                        ),
                );
                assert.equal(
                    await page.locator('#game').getAttribute('data-graphics'),
                    'retro',
                    'Late success or failure must not replace a newer selection',
                );
                assert.equal(
                    await page.locator('#notifications').isVisible(),
                    false,
                    'A stale failure must not display a current error',
                );
                continue;
            }
            release();
            await page.locator('#new-game:not([disabled])').waitFor({ state: 'attached' });
            await page.waitForFunction(
                (mode) => document.getElementById('game')?.dataset.graphics === mode,
                scenario === 'split' ? 'split' : 'remastered',
            );
            if (switching) await closeSettings(page);
            await page.locator('#game').focus();
            await page.keyboard.press('Enter');
            await page.waitForFunction(() => document.getElementById('restart')?.hidden === false);
        } finally {
            release();
            await page.close();
        }
    }
    for (const missing of ['hero', 'objects', 'operations']) {
        for (const selection of ['direct', 'switch', 'split'] as const) {
            const page = await browser.newPage();
            const errors: string[] = [];
            page.on('pageerror', (error) => errors.push(error.message));
            await page.route('https://mc.yandex.ru/**', (route) =>
                route.fulfill({ status: 204, body: '' }),
            );
            await page.route(`**/remastered/art/${missing}.png*`, (route) =>
                route.fulfill({ status: 503, body: '' }),
            );
            try {
                await page.goto(
                    'http://127.0.0.1:8091/?platform=' +
                        (selection === 'direct' ? 'remastered' : 'zx-spectrum'),
                );
                if (selection === 'direct') {
                    await page
                        .locator('#overlay-copy')
                        .filter({ hasText: 'Could not load Remastered artwork' })
                        .waitFor({ state: 'attached' });
                    assert.equal(await page.locator('#new-game').isDisabled(), true);
                    assert.equal(
                        await page.locator('#game').evaluate((canvas: HTMLCanvasElement) => {
                            const data = canvas
                                .getContext('2d')!
                                .getImageData(0, 0, canvas.width, canvas.height).data;
                            return data.some((value, index) => index % 4 !== 3 && value > 32);
                        }),
                        false,
                        'A failed atlas must not draw procedural sprites',
                    );
                } else {
                    await page.locator('#new-game:not([disabled])').waitFor({ state: 'attached' });
                    await openSettings(page);
                    await page
                        .locator('#graphics-mode')
                        .selectOption(selection === 'split' ? 'split' : 'remastered');
                    await page
                        .locator('#notifications')
                        .filter({ hasText: 'Could not load Remastered artwork' })
                        .waitFor();
                    assert.equal(
                        await page.locator('#game').getAttribute('data-graphics'),
                        'retro',
                    );
                    assert.equal(await page.locator('#graphics-mode').inputValue(), 'retro');
                    assert.equal(
                        await page.locator('#graphics-mode').getAttribute('aria-busy'),
                        null,
                    );
                    await closeSettings(page);
                    await page.locator('#game').focus();
                    await page.keyboard.press('Enter');
                    await page.waitForFunction(
                        () => document.getElementById('restart')?.hidden === false,
                    );
                }
                assert.deepEqual(errors, [], `${selection}, missing ${missing}`);
            } finally {
                await page.close();
            }
        }
    }
    console.log(
        `PASS: ${name} Remastered starts with one artwork style in direct/legacy launches and mode/Split switches; missing atlases report errors and stale results stay cancelled.`,
    );
}
