import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { Graphics } from '../../src/types/graphics.ts';
import type { World } from '../../src/types/game.ts';
import { serveReferenceModules } from './reference-mode.ts';
import { checkRemasteredObjectProportions } from './remastered-object-proportions.ts';

export async function checkRemasteredObjects(browser: Browser, name: string): Promise<void> {
    await checkRemasteredObjectProportions(browser, name);
    const page = await browser.newPage();
    await serveReferenceModules(page);
    try {
        await page.route('https://mc.yandex.ru/**', (route) =>
            route.fulfill({ status: 204, body: '' }),
        );
        await page.goto('http://127.0.0.1:8091/');
        const result = await page.evaluate(async () => {
            const [
                scene,
                { createState },
                { getRemasteredLayout },
                { createRemasteredArt },
                { loadRemasteredArtwork },
                { createRemasteredObjects, OBJECT_CELLS },
                world,
                graphics,
            ] = await Promise.all([
                import(new URL('./view/remastered-scene.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-scene.ts')
                >,
                import(new URL('./model/state.js', document.baseURI).href) as Promise<
                    typeof import('../../src/model/state.ts')
                >,
                import(new URL('./view/remastered-layout.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-layout.ts')
                >,
                import(new URL('./view/remastered-art.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-art.ts')
                >,
                import(
                    new URL('./services/remastered-artwork.js', document.baseURI).href
                ) as Promise<typeof import('../../src/services/remastered-artwork.ts')>,
                import(new URL('./view/remastered-objects.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-objects.ts')
                >,
                fetch('./data/world.json').then((r) => r.json() as Promise<World>),
                fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                    (r) => r.json() as Promise<Graphics>,
                ),
            ]);
            function require(condition: boolean, message: string) {
                if (!condition) throw Error(message);
            }
            const images = await loadRemasteredArtwork(document);
            if (!images) throw Error('Required unified object atlas did not decode');
            require(images.objects.naturalWidth === 1536 &&
                images.objects.naturalHeight ===
                    1536, 'Static objects must share the 1536x1536 atlas');
            const objects = createRemasteredObjects(document, images.objects);
            const sample = document.createElement('canvas');
            sample.width = sample.height = 128;
            const samplePaint = sample.getContext('2d')!;
            let families = 0;
            for (const family of Object.keys(OBJECT_CELLS) as (keyof typeof OBJECT_CELLS)[]) {
                samplePaint.clearRect(0, 0, 128, 128);
                objects.draw(samplePaint, family, { x: 0, y: 0, w: 128, h: 128 });
                const pixels = samplePaint.getImageData(0, 0, 128, 128).data;
                const colors = new Set<number>();
                let visible = 0;
                for (let offset = 0; offset < pixels.length; offset += 4) {
                    if (pixels[offset + 3] < 128) continue;
                    visible++;
                    colors.add(
                        (pixels[offset] << 16) | (pixels[offset + 1] << 8) | pixels[offset + 2],
                    );
                }
                require(visible > 32 &&
                    colors.size >
                        24, `Saved family ${family} is empty or lost its painted texture (${visible} pixels, ${colors.size} colors)`);
                families++;
            }
            const art = createRemasteredArt(document, images);
            // Keep actual object textures and palette variants. Isolate scenery
            // from the separately tested sky, flames and active mechanism layers.
            art.hasSpace = () => false;
            art.drawSpace = (context) => {
                context.fillStyle = '#020408';
                context.fillRect(0, 0, 256, 176);
                return true;
            };
            art.drawShipEngines = () => {};
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 192;
            const context = canvas.getContext('2d')!;
            context.createLinearGradient = () => {
                throw Error('Textured static object fell back to a procedural deck or prop');
            };
            let inkCells = 0;
            let actorCells = 0;
            let screens = 0;
            for (let screenIndex = 0; screenIndex < 125; screenIndex++) {
                const state = createState(world, { screenIndex });
                state.objects = [];
                const before = JSON.stringify(state);
                const items = getRemasteredLayout(state);
                const occupied = new Map<number, number>();
                for (const item of items) {
                    const original = state.screen.placements?.[item.instance];
                    require(Boolean(
                        original && original.block === item.block,
                    ), `Screen ${screenIndex + 1} object ${item.instance} lost its source placement`);
                    for (const tile of item.tiles) {
                        const index = tile.y * 32 + tile.x;
                        const source = state.screen.tiles[index];
                        require(Boolean(
                            source?.ink &&
                            source.shape === tile.shape &&
                            source.glyph === tile.glyph,
                        ), `Screen ${screenIndex + 1} moved original bitmap cell ${index}`);
                        inkCells++;
                    }
                    for (const cell of item.backgroundCells) {
                        const index = cell.y * 32 + cell.x;
                        const source = state.screen.tiles[index];
                        require(Boolean(source) &&
                            !occupied.has(
                                index,
                            ), `Screen ${screenIndex + 1} invented or duplicated ownership of ${index}`);
                        if (source && ![12, 22].includes(source.block))
                            require(source.instance === item.instance &&
                                source.block ===
                                    item.block, `Screen ${screenIndex + 1} changed final source owner at ${index}`);
                        occupied.set(index, item.instance);
                    }
                    for (const cell of item.foregroundCells)
                        require(state.screen.tiles[cell.y * 32 + cell.x]?.overlay ===
                            0, 'An object claimed a background cell as foreground');
                }
                for (const [index, tile] of state.screen.tiles.slice(0, 704).entries())
                    if (tile?.ink)
                        require(occupied.has(
                            index,
                        ), `Screen ${screenIndex + 1} lost source ink ${index}`);
                scene.drawRemasteredScene(context, state, graphics, 0, undefined, art);
                context.fillStyle = '#00ffff';
                context.fillRect(0, 0, 256, 192);
                scene.drawRemasteredForeground(context, state, 0, undefined, art);
                const pixels = context.getImageData(0, 0, 256, 192).data;
                for (let cell = 0; cell < 704; cell++) {
                    if (state.screen.tiles[cell]?.overlay === 0) continue;
                    const offset = (((cell >> 5) * 8 + 4) * 256 + (cell % 32) * 8 + 4) * 4;
                    require(pixels[offset] === 0 &&
                        pixels[offset + 1] === 255 &&
                        pixels[offset + 2] ===
                            255, `Screen ${screenIndex + 1} textured foreground covered an actor outside source cell ${cell}`);
                    actorCells++;
                }
                for (let offset = 176 * 256 * 4; offset < pixels.length; offset += 4)
                    require(pixels[offset] === 0 &&
                        pixels[offset + 1] === 255 &&
                        pixels[offset + 2] === 255, 'Static objects leaked into the HUD');
                require(JSON.stringify(state) ===
                    before, `Static atlas rendering mutated screen ${screenIndex + 1}`);
                screens++;
            }
            art.reset();
            objects.reset();
            return { families, screens, inkCells, actorCells };
        });
        assert.equal(result.families, 35);
        assert.equal(result.screens, 125);
        assert.ok(result.inkCells > 10000);
        assert.ok(result.actorCells > 10000);
        console.log(
            `PASS: ${name} unified objects: ${result.families} textured families, ${result.screens} original layouts, ${result.inkCells} ink cells and ${result.actorCells} actor-mask samples.`,
        );
    } finally {
        await page.close();
    }
}
