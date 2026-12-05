import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { GameState, World } from '../../src/types/game.ts';
import type { Graphics, Rectangle } from '../../src/types/graphics.ts';
import type { RemasteredArt } from '../../src/view/remastered-art.ts';
import { serveReferenceModules } from './reference-mode.ts';

/** Opaque operations reveal source clipping; atlas transparency cannot hide leaks. */
export async function checkRemasteredOperationsScene(
    browser: Browser,
    name: string,
): Promise<void> {
    const page = await browser.newPage();
    await serveReferenceModules(page);
    try {
        await page.route('https://mc.yandex.ru/**', (route) =>
            route.fulfill({ status: 204, body: '' }),
        );
        await page.goto('http://127.0.0.1:8091/');
        const result = await page.evaluate(async () => {
            const [
                { drawRemasteredScene },
                { createState },
                { createRemasteredArt },
                world,
                graphics,
            ] = await Promise.all([
                import(new URL('./view/remastered-scene.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-scene.ts')
                >,
                import(new URL('./model/state.js', document.baseURI).href) as Promise<
                    typeof import('../../src/model/state.ts')
                >,
                import(new URL('./view/remastered-art.js', document.baseURI).href) as Promise<
                    typeof import('../../src/view/remastered-art.ts')
                >,
                fetch('./data/world.json').then((r) => r.json() as Promise<World>),
                fetch('./assets/graphics/zx-spectrum/graphics.json').then(
                    (r) => r.json() as Promise<Graphics>,
                ),
            ]);
            function require(condition: boolean, message: string) {
                if (!condition) throw Error(message);
            }
            const calls: { name: string; area: Rectangle; alpha: number; color?: number }[] = [];
            const image = document.createElement('img');
            const art: RemasteredArt = {
                ...createRemasteredArt(document, {
                    objects: image,
                    hero: image,
                    enemies: image,
                    operations: image,
                }),
                has: () => false,
                draw: () => false,
                repeat: () => false,
                drawFixture: () => false,
                drawObject: () => true,
                drawShipEngines: () => {},
                drawPortalLamp(_context, area, marker) {
                    calls.push({
                        name: 'portalLamp',
                        area: { ...marker, w: area.w, h: area.h },
                        alpha: 1,
                    });
                },
                drawTurretBody: () => {},
                drawTurretBarrel: () => {},
                drawOperation(context, operation, area, color) {
                    const matrix = context.getTransform();
                    const left = matrix.a * area.x + matrix.c * area.y + matrix.e;
                    const top = matrix.b * area.x + matrix.d * area.y + matrix.f;
                    const right =
                        matrix.a * (area.x + area.w) + matrix.c * (area.y + area.h) + matrix.e;
                    const bottom =
                        matrix.b * (area.x + area.w) + matrix.d * (area.y + area.h) + matrix.f;
                    calls.push({
                        name: operation,
                        area: {
                            x: Math.min(left, right),
                            y: Math.min(top, bottom),
                            w: Math.abs(right - left),
                            h: Math.abs(bottom - top),
                        },
                        alpha: context.globalAlpha,
                        color,
                    });
                    context.fillStyle = '#df23ad';
                    context.fillRect(area.x, area.y, area.w, area.h);
                },
            };
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 176;
            const context = canvas.getContext('2d')!;
            function render(state: GameState, textured = true) {
                calls.length = 0;
                drawRemasteredScene(
                    context,
                    state,
                    graphics,
                    0,
                    undefined,
                    textured ? art : undefined,
                );
                return context.getImageData(0, 0, 256, 176).data.slice();
            }
            function source(screen: number, type: number, id?: number) {
                const state = createState(world, { screenIndex: screen - 1 });
                const object = state.objects.find(
                    (object) => object.type === type && (id === undefined || object.id === id),
                );
                if (!object) throw Error(`Source operation fixture ${screen}/${type} disappeared`);
                state.objects = [{ ...object, active: true }];
                return state;
            }
            let frames = 0;
            const upperGun = source(24, 3, 506);
            require(upperGun.objects[0].block === 44, 'Upper gun source fixture changed');
            const fixedGun = render({ ...upperGun, objects: [] });
            for (const phase of [1, 8]) {
                const state = { ...upperGun, objects: [{ ...upperGun.objects[0], phase }] };
                const before = JSON.stringify(state);
                const pixels = render(state);
                const barrel = calls.find((call) => call.name === 'barrel');
                const recoil = phase === 1 ? 0 : 7;
                require(Boolean(
                    barrel &&
                    barrel.area.x === 208 + recoil &&
                    barrel.area.y === 120 &&
                    barrel.area.w === 16 &&
                    barrel.area.h === 8,
                ), 'Upper gun barrel lost its original 16x8 recoil bounds');
                let changed = 0;
                for (let pixel = 0; pixel < 256 * 176; pixel++) {
                    const offset = pixel * 4;
                    if (
                        [0, 1, 2].every(
                            (channel) => pixels[offset + channel] === fixedGun[offset + channel],
                        )
                    )
                        continue;
                    const x = pixel % 256;
                    const y = Math.floor(pixel / 256);
                    require(x >= 208 &&
                        x < 224 &&
                        y >= 120 &&
                        y <
                            128, `Recoil repainted fixed gun body or escaped original clip at ${x},${y}`);
                    changed++;
                }
                require(changed > 0, 'Textured upper gun barrel disappeared');
                require(JSON.stringify(state) === before, 'Recoil rendering mutated model');
                frames++;
            }
            const pump = source(3, 10);
            const lowered = pump.objects[0];
            const baseline = render({ ...pump, objects: [] });
            for (const yOffset of [0, -1, -2, -3, -4]) {
                const state = { ...pump, objects: [{ ...lowered, yOffset }] };
                const before = JSON.stringify(state);
                const pixels = render(state);
                const call = calls.find((call) => call.name === 'pump');
                require(Boolean(
                    call &&
                    call.area.x === 216 &&
                    call.area.y === (18 + yOffset) * 8 &&
                    call.area.w === 24 &&
                    call.area.h === 32,
                ), 'Pump atlas moved or changed original 24x32 size');
                let changed = 0;
                for (let pixel = 0; pixel < 256 * 176; pixel++) {
                    const offset = pixel * 4;
                    if (
                        [0, 1, 2].every(
                            (channel) => pixels[offset + channel] === baseline[offset + channel],
                        )
                    )
                        continue;
                    const x = pixel % 256;
                    const y = Math.floor(pixel / 256);
                    const tile = state.screen.tiles[(y >> 3) * 32 + (x >> 3)];
                    require(!tile ||
                        tile.overlay !== 0, `Pump covered original foreground cell at ${x},${y}`);
                    changed++;
                }
                require(yOffset !== 0 || changed === 0, 'Fully lowered pump became visible');
                require(yOffset !== -4 || changed > 0, 'Raised pump disappeared');
                require(JSON.stringify(state) === before, 'Operations rendering mutated model');
                frames++;
            }
            const beam = source(36, 17);
            for (const hits of [0, 12, 25]) {
                render({ ...beam, objects: [{ ...beam.objects[0], length: 6, hits }] });
                const call = calls.find((call) => call.name === 'beam');
                require(Boolean(
                    call &&
                    call.area.x === 160 &&
                    call.area.y === 24 &&
                    call.area.w === 8 &&
                    call.area.h === 48 &&
                    Math.abs(call.alpha - (1 - hits / 25)) < 0.00001,
                ), 'Beam source bounds or 25-hit fade changed');
                frames++;
            }
            const lamp = source(1, 4);
            for (let tick = 0; tick < 8; tick++) {
                render({ ...lamp, tick });
                const call = calls.find((call) => call.name === 'lamp');
                require(Boolean(
                    call &&
                    call.color === (tick | 64) &&
                    call.area.x === 0 &&
                    call.area.y === 64 &&
                    call.area.w === 8 &&
                    call.area.h === 8,
                ), 'Lamp lost source ink cycle or 8x8 cell');
                frames++;
            }
            for (const fixture of [
                { screen: 1, id: 356, name: 'lampCeiling', x: 32, y: 88 },
                { screen: 3, id: 246, name: 'portalLamp', x: 176, y: 56 },
                { screen: 25, id: 521, name: 'lampWide', x: 72, y: 128 },
            ]) {
                render(source(fixture.screen, 4, fixture.id));
                const call = calls.find((call) => call.name === fixture.name);
                require(Boolean(
                    call &&
                    call.area.x === fixture.x &&
                    call.area.y === fixture.y &&
                    call.area.w === (fixture.name === 'portalLamp' ? 32 : 8) &&
                    call.area.h === (fixture.name === 'portalLamp' ? 48 : 8),
                ), `Source lamp variant ${fixture.name} moved`);
                frames++;
            }
            const mine = source(8, 5);
            for (const active of [true, false]) {
                render({ ...mine, objects: [{ ...mine.objects[0], active }] });
                const call = calls.find((call) => call.name === 'mine');
                if (!active) {
                    require(!call, 'Spent mine body must disappear beneath its separate flame');
                    frames++;
                    continue;
                }
                require(Boolean(
                    call &&
                    call.area.x === 80 &&
                    call.area.y === 152 &&
                    call.area.w === 16 &&
                    call.area.h === 8 &&
                    call.color === undefined,
                ), 'Mine base must occupy its original glyph row, not the cell above it');
                frames++;
            }
            for (const textured of [true, false]) {
                const baseline = render({ ...mine, objects: [] }, textured);
                const spent = render(
                    {
                        ...mine,
                        objects: [{ ...mine.objects[0], active: false }],
                    },
                    textured,
                );
                require(spent.every(
                    (value, index) => value === baseline[index],
                ), `Spent mine body remains in ${textured ? 'textured' : 'procedural'} scenery`);
            }
            let minePlacements = 0;
            for (let screenIndex = 0; screenIndex < 125; screenIndex++) {
                const state = createState(world, { screenIndex });
                const mines = state.objects.filter((object) => object.type === 5);
                if (!mines.length) continue;
                const baseline = render({ ...state, objects: [] });
                const actual = render({ ...state, objects: mines });
                const sourceCells = state.screen.tiles.flatMap((tile, index) =>
                    tile?.block === 12 ? [{ x: (index % 32) * 8, y: (index >> 5) * 8 }] : [],
                );
                let changed = 0;
                for (let pixel = 0; pixel < 256 * 176; pixel++) {
                    const offset = pixel * 4;
                    if (
                        ![0, 1, 2].some(
                            (channel) => actual[offset + channel] !== baseline[offset + channel],
                        )
                    )
                        continue;
                    const x = pixel % 256,
                        y = Math.floor(pixel / 256);
                    require(sourceCells.some(
                        (cell) => x >= cell.x && x < cell.x + 8 && y >= cell.y && y < cell.y + 8,
                    ), `Mine escaped original glyph cells on screen ${screenIndex + 1}: ${x},${y}`);
                    changed++;
                }
                require(changed ===
                    mines.length * 128, `Mine body disappeared on screen ${screenIndex + 1}`);
                const spent = render({
                    ...state,
                    objects: mines.map((object) => ({ ...object, active: false })),
                });
                require(spent.every(
                    (value, index) => value === baseline[index],
                ), `Spent mine body remains on screen ${screenIndex + 1}`);
                minePlacements += mines.length;
            }
            require(minePlacements === 53, 'Original 53 mine placements must all be checked');
            const arc = source(25, 15);
            render(arc);
            const voltage = calls.find((call) => call.name === 'arc');
            require(Boolean(
                voltage &&
                voltage.area.x === 112 &&
                voltage.area.y === 32 &&
                voltage.area.w === 32 &&
                voltage.area.h === 16,
            ), 'Voltage changed source 32x16 bounds');
            frames++;
            const exhaust = source(7, 2);
            render(exhaust);
            const flame = calls.find((call) => call.name === 'exhaust');
            require(Boolean(
                flame &&
                flame.color === undefined &&
                flame.area.x === 80 &&
                flame.area.y === 104 &&
                flame.area.w === 8 &&
                flame.area.h === 16,
            ), 'Exhaust changed original two-tile flame placement');
            frames++;
            return { frames, minePlacements };
        });
        assert.equal(result.frames, 25);
        console.log(
            `PASS: ${name} Remastered operations: ${result.frames} pump-mask, source-bound, lamp-cycle and beam-fade frames, ${result.minePlacements} original mine placements.`,
        );
    } finally {
        await page.close();
    }
}
