import assert from 'node:assert/strict';
import type { Browser } from 'playwright';

export async function checkPwa(browser: Browser, name: string) {
    const context = await browser.newContext();
    try {
        await context.route('https://mc.yandex.ru/**', (route) =>
            route.fulfill({ status: 204, body: '' }),
        );
        const page = await context.newPage();
        await page.goto('http://127.0.0.1:8091/?platform=zx-spectrum');
        const href = await page.locator('link[rel="manifest"]').getAttribute('href');
        assert.ok(href);
        const manifestUrl = new URL(href, page.url());
        const response = await context.request.get(manifestUrl.href);
        assert.equal(response.status(), 200);
        assert.match(response.headers()['content-type'] ?? '', /json|manifest/);
        const manifest: {
            start_url: string;
            display: string;
            icons: { src: string; sizes: string }[];
        } = await response.json();
        assert.equal(manifest.display, 'standalone');
        for (const icon of manifest.icons) {
            const dimensions = await page.evaluate(async (url) => {
                const image = new Image();
                image.src = url;
                await image.decode();
                return `${image.naturalWidth}x${image.naturalHeight}`;
            }, new URL(icon.src, manifestUrl).href);
            assert.equal(dimensions, icon.sizes, 'The browser can decode each install icon');
        }
        if (name === 'Chromium') {
            const cdp = await context.newCDPSession(page);
            try {
                const app = await cdp.send('Page.getAppManifest');
                assert.equal(app.url, manifestUrl.href);
                assert.deepEqual(app.errors, [], 'Chromium accepts the PWA manifest');
                const installability = await cdp.send('Page.getInstallabilityErrors');
                assert.deepEqual(installability.installabilityErrors, []);
            } finally {
                await cdp.detach();
            }
        }
        await page.goto(new URL(manifest.start_url, manifestUrl).href);
        await page.locator('#platform-picker').waitFor({ state: 'visible' });
        assert.equal(new URL(page.url()).search, '', 'Installed launch opens the picker');
        assert.equal(
            await page.evaluate(async () =>
                'serviceWorker' in navigator
                    ? (await navigator.serviceWorker.getRegistrations()).length
                    : 0,
            ),
            0,
            'Installation does not register a Service Worker',
        );
    } finally {
        await context.close();
    }
    console.log(`PASS: ${name} PWA manifest, install icons and launch URL.`);
}
