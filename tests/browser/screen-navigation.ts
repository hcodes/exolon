import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import { installVrSupport } from './vr-support.ts';

export async function checkScreenNavigation(browser: Browser, name: string) {
    for (const platform of ['zx-spectrum', 'amiga', 'atari-st', 'vr']) {
        for (const legacy of platform === 'vr' ? [false] : [false, true]) {
            const page = await browser.newPage({
                viewport: { width: 1100, height: 900 },
                hasTouch: true,
            });
            const errors: string[] = [];
            page.on('pageerror', (error) => errors.push(error.message));
            await page.route('https://mc.yandex.ru/**', (route) =>
                route.fulfill({ status: 204, body: '' }),
            );
            if (platform === 'vr') await installVrSupport(page);
            await page.addInitScript(() => {
                for (const key of [
                    'exolon-cheats',
                    'exolon-amiga-cheats',
                    'exolon-atari-st-cheats',
                    'exolon-vr-cheats',
                ])
                    localStorage.setItem(key, JSON.stringify({ levelSelection: true }));
            });
            page.setDefaultTimeout(15000);
            try {
                if (platform === 'vr') {
                    await page.goto('http://127.0.0.1:8091/');
                    if (
                        !(await page.evaluate(() =>
                            Boolean(document.createElement('canvas').getContext('webgl2')),
                        ))
                    ) {
                        console.log(`SKIP: ${name} VR screen navigation: WebGL 2 unavailable.`);
                        continue;
                    }
                }
                await page.goto(
                    `http://127.0.0.1:8091/?platform=${platform}&level=41${legacy ? '&legacy=1' : ''}`,
                );
                await page.locator('#new-game:not([disabled])').waitFor({ state: 'attached' });
                const vr = platform === 'vr';
                const prefix = vr ? 'vr-' : '';
                const navigation = page.locator(vr ? '#vr-screen-navigation' : '#cheat-navigation');
                const number = page.locator(vr ? '#vr-screen-number' : '#cheat-screen');
                await navigation.waitFor();
                const previous = page.locator(`#${prefix}previous-screen`);
                const next = page.locator(`#${prefix}next-screen`);
                const previousTen = page.locator(`#${prefix}previous-ten-screens`);
                const nextTen = page.locator(`#${prefix}next-ten-screens`);
                assert.equal(await previous.textContent(), '‹');
                assert.equal(await next.textContent(), '›');
                assert.equal(await previousTen.textContent(), '«');
                assert.equal(await nextTen.textContent(), '»');
                assert.equal(await previousTen.getAttribute('aria-label'), 'Previous 10 screens');
                assert.equal(await nextTen.getAttribute('aria-label'), 'Next 10 screens');
                for (const [button, expected] of [
                    [nextTen, 51],
                    [next, 52],
                    [previousTen, 42],
                    [previous, 41],
                ] as const) {
                    await button.focus();
                    await page.keyboard.press('Enter');
                    assert.match(
                        (await number.textContent()) || '',
                        new RegExp(`0${expected} / 125$`),
                    );
                }
                for (const [width, height] of [
                    [320, 900],
                    [900, 320],
                ]) {
                    await page.setViewportSize({ width, height });
                    const fits = await navigation.evaluate((element) => {
                        const row = element.getBoundingClientRect();
                        const home = document.getElementById('home')!.getBoundingClientRect();
                        const fullscreen = document
                            .getElementById('fullscreen')!
                            .getBoundingClientRect();
                        function overlaps(other: DOMRect) {
                            return (
                                row.left < other.right &&
                                row.right > other.left &&
                                row.top < other.bottom &&
                                row.bottom > other.top
                            );
                        }
                        return (
                            row.left >= 0 &&
                            row.right <= innerWidth &&
                            !overlaps(home) &&
                            !overlaps(fullscreen)
                        );
                    });
                    assert.equal(
                        fits,
                        true,
                        'All four buttons fit beside the number without covering Home or Fullscreen',
                    );
                    await nextTen.tap();
                    assert.match((await number.textContent()) || '', /051 \/ 125$/);
                    await previousTen.tap();
                    assert.match((await number.textContent()) || '', /041 \/ 125$/);
                }
                for (let step = 0; step < 4; step++) {
                    await previousTen.focus();
                    await page.keyboard.press('Enter');
                }
                assert.match((await number.textContent()) || '', /001 \/ 125$/);
                if (platform === 'zx-spectrum') {
                    assert.equal(await previous.isDisabled(), true);
                    assert.equal(await previousTen.isDisabled(), true);
                    for (let step = 0; step < 13; step++) {
                        await nextTen.focus();
                        await page.keyboard.press('Enter');
                    }
                    assert.match((await number.textContent()) || '', /125 \/ 125$/);
                    assert.equal(await next.isDisabled(), true);
                    assert.equal(await nextTen.isDisabled(), true);
                } else if (!vr) {
                    await previousTen.focus();
                    await page.keyboard.press('Enter');
                    assert.match((await number.textContent()) || '', /116 \/ 125$/);
                    await nextTen.focus();
                    await page.keyboard.press('Enter');
                    assert.match((await number.textContent()) || '', /001 \/ 125$/);
                }
                assert.deepEqual(errors, []);
                console.log(
                    `PASS: ${name} ${platform}${legacy ? ' legacy' : ''} single/ten-screen keyboard and touch navigation, compact layout and boundaries.`,
                );
            } finally {
                await page.close();
            }
        }
    }
}
