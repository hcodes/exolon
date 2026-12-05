import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { GameState, World } from '../../src/types/game.ts';
import type { Graphics, Rectangle } from '../../src/types/graphics.ts';
import type { RemasteredArt } from '../../src/view/remastered-art.ts';
import { serveReferenceModules } from './reference-mode.ts';

// Opaque replacement sprites expose ownership errors that transparent atlas holes
// can conceal. Removing either source-cell clip must fail these fixed fixtures.
export async function checkRemasteredLayout(browser: Browser, name: string): Promise<void> {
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
                { getRemasteredLayout },
                { createState },
                { createRemasteredArt },
                world,
                graphics,
            ] = await Promise.all([
                import(new URL('./view/remastered-scene.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-scene.ts')
                >,
                import(new URL('./view/remastered-layout.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-layout.ts')
                >,
                import(new URL('./model/state.js', document.baseURI).href) as Promise<
                    typeof import('../../src/model/state.ts')
                >,
                import(new URL('./view/remastered-art.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-art.ts')
                >,
                fetch('./data/world.json').then((response) => response.json() as Promise<World>),
                fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                    (response) => response.json() as Promise<Graphics>,
                ),
            ]);
            function require(condition: boolean, message: string) {
                if (!condition) throw Error(message);
            }
            const image = document.createElement('img');
            const art: RemasteredArt = {
                ...createRemasteredArt(document, {
                    objects: image,
                    hero: image,
                    enemies: image,
                    operations: image,
                }),
                has: (sprite) => sprite === 'crystals' || sprite === 'greenCrystals',
                drawFixture: () => false,
                drawObject(context, block, area) {
                    return this.draw(
                        context,
                        block === 11 ? 'gantry' : block >= 58 ? 'greenCrystals' : 'crystals',
                        area,
                    );
                },
                drawTurretBody(context, area) {
                    context.fillStyle = '#ad3dd3';
                    context.fillRect(area.x, area.y, area.w, area.h);
                },
                drawTurretBarrel: () => {},
                drawPortalLamp: () => {},
                drawHero: () => {},
                draw(context, sprite, area) {
                    context.fillStyle =
                        sprite === 'gantry'
                            ? '#13d547'
                            : sprite === 'whiteCrate'
                              ? '#ed499d'
                              : sprite === 'yellowCrate'
                                ? '#efab25'
                                : sprite === 'portal'
                                  ? '#1f67e3'
                                  : sprite === 'greenCrystals'
                                    ? '#2ad4a5'
                                    : '#ad3dd3';
                    context.fillRect(area.x, area.y, area.w, area.h);
                    return true;
                },
                repeat(context, sprite, area) {
                    return this.draw(context, sprite, area);
                },
            };
            const canvas = document.createElement('canvas');
            canvas.width = 1024;
            canvas.height = 704;
            const context = canvas.getContext('2d')!;
            context.scale(4, 4);
            function pixel(cell: number) {
                const x = (cell % 32) * 8 + 4;
                const y = (cell >> 5) * 8 + 4;
                return [...context.getImageData(x * 4, y * 4, 1, 1).data].slice(0, 3);
            }
            function matches(actual: number[], expected: number[]) {
                return actual.every((channel, index) => Math.abs(channel - expected[index]) <= 2);
            }
            function render(state: GameState, foreground: boolean) {
                context.clearRect(0, 0, 256, 176);
                if (foreground) {
                    context.fillStyle = '#00ffff';
                    context.fillRect(0, 0, 256, 176);
                    scene.drawRemasteredForeground(context, state, 0, undefined, art);
                } else scene.drawRemasteredScene(context, state, graphics, 0, undefined, art);
            }
            for (const fixture of [
                { screen: 1, block: 10, color: [173, 61, 211] },
                { screen: 101, block: 61, color: [42, 212, 165] },
            ]) {
                const state = createState(world, { screenIndex: fixture.screen - 1 });
                state.objects = [];
                render(state, false);
                for (const row of [19, 20, 21]) {
                    const cell = row * 32 + 20;
                    require(state.screen.tiles[cell]?.block ===
                        fixture.block, 'Independent three-row crystal fixture changed');
                    require(matches(
                        pixel(cell),
                        fixture.color,
                    ), `Screen ${fixture.screen} lost shared crystal art on source row ${row}`);
                }
            }
            let fixtureSamples = 0;
            let foregroundSamples = 0;
            for (const fixture of [
                { screen: 13, cell: 517, instance: 12, block: 19, color: [237, 73, 157] },
                { screen: 45, cell: 558, instance: 3, block: 20, color: [239, 171, 37] },
                { screen: 120, cell: 558, instance: 3, block: 20, color: [239, 171, 37] },
                { screen: 78, cell: 390, instance: 2, block: 17, color: [31, 103, 227] },
            ]) {
                const state = createState(world, { screenIndex: fixture.screen - 1 });
                state.objects = [];
                const source = state.screen.tiles[fixture.cell];
                require(source?.instance === fixture.instance &&
                    source.block ===
                        fixture.block, `Independent source fixture changed on screen ${fixture.screen}`);
                for (const foreground of [false, true]) {
                    render(state, foreground);
                    const actual = pixel(fixture.cell);
                    require(matches(
                        actual,
                        fixture.color,
                    ), `Screen ${fixture.screen} ${foreground ? 'foreground' : 'scene'} cell ${fixture.cell}: expected owner ${fixture.instance}/${fixture.block} RGB ${fixture.color}, got ${actual}`);
                    fixtureSamples++;
                }
            }
            for (const screen of [13, 45, 78, 120]) {
                const state = createState(world, { screenIndex: screen - 1 });
                state.objects = [];
                render(state, true);
                for (let cell = 0; cell < 704; cell++) {
                    if (state.screen.tiles[cell]?.overlay === 0) continue;
                    require(matches(
                        pixel(cell),
                        [0, 255, 255],
                    ), `Screen ${screen}: foreground covered actor in unowned cell ${cell}`);
                    foregroundSamples++;
                }
            }
            // An action inherits floor pixels without becoming a new scenery object.
            const action = createState(world, { screenIndex: 2 });
            action.objects = [];
            require(action.screen.tiles[603]?.block === 22 &&
                action.screen.tiles[603]?.instance === 7, 'Inherited floor marker fixture changed');
            const inherited = getRemasteredLayout(action).find((item) =>
                item.backgroundCells.some((cell) => cell.x === 27 && cell.y === 18),
            );
            require(inherited?.instance === 1 &&
                inherited.block === 33, 'Action marker took ownership of the original floor');
            render(action, false);
            require(matches(
                pixel(603),
                [173, 61, 211],
            ), 'Action marker left a hole in the shared floor sprite');
            fixtureSamples++;
            // The lower portal has no source cell at its dark central opening.
            const portal = createState(world, { screenIndex: 77 });
            portal.objects = [];
            require(portal.screen.tiles[484] === null, 'Portal opening fixture changed');
            render(portal, true);
            require(matches(pixel(484), [0, 255, 255]), 'Portal opening repainted an actor');
            fixtureSamples++;

            const fixedBounds: {
                screen: number;
                instance: number;
                block: number;
                area: Rectangle;
            }[] = [
                { screen: 13, instance: 0, block: 11, area: { x: 0, y: 64, w: 88, h: 80 } },
                { screen: 45, instance: 4, block: 11, area: { x: 80, y: 72, w: 88, h: 80 } },
                { screen: 120, instance: 4, block: 11, area: { x: 80, y: 72, w: 88, h: 80 } },
                { screen: 78, instance: 4, block: 28, area: { x: 48, y: 80, w: 24, h: 24 } },
                { screen: 78, instance: 2, block: 17, area: { x: 24, y: 96, w: 32, h: 48 } },
            ];
            for (const fixture of fixedBounds) {
                const state = createState(world, { screenIndex: fixture.screen - 1 });
                const item = getRemasteredLayout(state).find(
                    (item) => item.instance === fixture.instance,
                );
                require(Boolean(
                    item &&
                    item.block === fixture.block &&
                    item.x === fixture.area.x &&
                    item.y === fixture.area.y &&
                    item.w === fixture.area.w &&
                    item.h === fixture.area.h,
                ), `Screen ${fixture.screen} object ${fixture.instance} moved from original placement`);
            }
            let objects = 0;
            let cells = 0;
            for (let screenIndex = 0; screenIndex < 125; screenIndex++) {
                const state = createState(world, { screenIndex });
                const before = JSON.stringify(state);
                const items = getRemasteredLayout(state);
                const owned = new Set<number>();
                for (const item of items) {
                    const placement = state.screen.placements?.[item.instance];
                    require(Boolean(
                        placement && placement.block === item.block,
                    ), `Screen ${screenIndex + 1}: unmapped placement ${item.instance}/${item.block}`);
                    require(item.w > 0 &&
                        item.h > 0 &&
                        item.w % 8 === 0 &&
                        item.h % 8 === 0, 'Object bounds lost source cell units');
                    for (const tile of item.tiles) {
                        const index = tile.y * 32 + tile.x;
                        const source = state.screen.tiles[index];
                        require(Boolean(
                            source?.ink &&
                            source.shape === tile.shape &&
                            source.glyph === tile.glyph,
                        ), `Screen ${screenIndex + 1}: object moved a source ink cell ${index}`);
                    }
                    for (const cell of item.backgroundCells) {
                        const index = cell.y * 32 + cell.x;
                        const source = state.screen.tiles[index];
                        require(Boolean(source) &&
                            !owned.has(
                                index,
                            ), `Screen ${screenIndex + 1}: duplicate or invented ownership ${index}`);
                        if (source && ![12, 22].includes(source.block))
                            require(source.instance === item.instance &&
                                source.block ===
                                    item.block, `Screen ${screenIndex + 1}: overwritten owner at cell ${index}`);
                        owned.add(index);
                        cells++;
                    }
                    for (const cell of item.foregroundCells) {
                        const index = cell.y * 32 + cell.x;
                        require(state.screen.tiles[index]?.overlay === 0 &&
                            owned.has(
                                index,
                            ), `Screen ${screenIndex + 1}: non-foreground cell ${index} hides actors`);
                    }
                    objects++;
                }
                for (const [index, tile] of state.screen.tiles.slice(0, 704).entries())
                    if (tile?.ink)
                        require(owned.has(
                            index,
                        ), `Screen ${screenIndex + 1}: lost ink cell ${index}`);
                scene.drawRemasteredScene(context, state, graphics, 0, undefined, art);
                scene.drawRemasteredForeground(context, state, 0, undefined, art);
                require(JSON.stringify(state) ===
                    before, `Rendering mutated screen ${screenIndex + 1}`);
            }
            art.reset();
            return { screens: 125, objects, cells, fixtureSamples, foregroundSamples };
        });
        assert.equal(result.screens, 125);
        assert.equal(result.fixtureSamples, 10);
        assert.ok(result.foregroundSamples > 1000);
        assert.ok(result.objects > 1000);
        console.log(
            `PASS: ${name} Remastered source layout: ${result.screens} screens, ${result.objects} shared-sprite objects, ${result.cells} owned cells, ${result.fixtureSamples} opaque overlap/opening samples.`,
        );
    } finally {
        await page.close();
    }
}
