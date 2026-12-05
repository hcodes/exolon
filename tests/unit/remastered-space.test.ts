import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createState } from '../../src/model/state.ts';
import { createRemasteredArt } from '../../src/view/remastered-art.ts';
import { getRemasteredLayout } from '../../src/view/remastered-layout.ts';
import type { World } from '../../src/types/game.ts';
import type { Rectangle, RemasteredArtwork } from '../../src/types/graphics.ts';

const world = JSON.parse(
    readFileSync(new URL('../../src/data/world.json', import.meta.url), 'utf8'),
) as World;
const planets = new Set([3, 4, 30, 35, 36, 37]);

test('replacement celestial scenery has no collision bodies in the saved world', () => {
    const collisions = new Set(
        world.screens.flatMap((screen) =>
            screen.tiles
                .filter((tile) => tile && planets.has(tile.block))
                .map((tile) => tile!.collision),
        ),
    );
    assert.deepEqual([...collisions], [0]);
});

for (const fixture of [
    { screen: 5, subject: { x: 176, y: 2, w: 76, h: 61 }, minimum: 0.98 },
    { screen: 8, subject: { x: 150, y: 0, w: 100, h: 60 }, minimum: 0.98 },
    { screen: 9, subject: { x: 110, y: 0, w: 146, h: 112 }, minimum: 0.94 },
    { screen: 10, subject: { x: 104, y: 8, w: 144, h: 104 }, minimum: 0.93 },
    { screen: 11, subject: { x: 175, y: 4, w: 76, h: 54 }, minimum: 0.99 },
    { screen: 12, subject: { x: 150, y: 16, w: 97, h: 32 }, minimum: 0.99 },
    { screen: 13, subject: { x: 40, y: 4, w: 114, h: 38 }, minimum: 1 },
    { screen: 14, subject: { x: 181, y: 7, w: 66, h: 71 }, minimum: 1 },
    { screen: 15, subject: { x: 78, y: 4, w: 106, h: 59 }, minimum: 1 },
    { screen: 16, subject: { x: 32, y: 12, w: 193, h: 71 }, minimum: 1 },
    { screen: 17, subject: { x: 55, y: 15, w: 96, h: 73 }, minimum: 1 },
    { screen: 18, subject: { x: 168, y: 14, w: 56, h: 56 }, minimum: 1 },
    { screen: 19, subject: { x: 42, y: 12, w: 60, h: 60 }, minimum: 1 },
    { screen: 41, subject: { x: 136, y: 8, w: 88, h: 88 }, minimum: 1 },
    { screen: 46, subject: { x: 4, y: 8, w: 88, h: 88 }, minimum: 1 },
    { screen: 22, subject: { x: 128, y: 14, w: 56, h: 56 }, minimum: 1 },
    { screen: 23, subject: { x: 146, y: 10, w: 96, h: 68 }, minimum: 1 },
    { screen: 24, subject: { x: 28, y: 8, w: 64, h: 64 }, minimum: 1 },
    { screen: 25, subject: { x: 166, y: 12, w: 52, h: 52 }, minimum: 1 },
    { screen: 27, subject: { x: 146, y: 12, w: 60, h: 60 }, minimum: 1 },
    { screen: 28, subject: { x: 52, y: 14, w: 56, h: 56 }, minimum: 1 },
    { screen: 29, subject: { x: 174, y: 10, w: 60, h: 60 }, minimum: 1 },
    { screen: 30, subject: { x: 76, y: 19, w: 42, h: 26 }, minimum: 1 },
    { screen: 31, subject: { x: 82, y: 8, w: 120, h: 28 }, minimum: 1 },
    { screen: 32, subject: { x: 152, y: 8, w: 80, h: 64 }, minimum: 1 },
    { screen: 33, subject: { x: 80, y: 6, w: 70, h: 78 }, minimum: 1 },
    { screen: 34, subject: { x: 88, y: 18, w: 120, h: 38 }, minimum: 1 },
    { screen: 35, subject: { x: 150, y: 6, w: 102, h: 50 }, minimum: 1 },
    { screen: 36, subject: { x: 188, y: 30, w: 62, h: 62 }, minimum: 1 },
    { screen: 37, subject: { x: 88, y: 6, w: 150, h: 94 }, minimum: 1 },
    { screen: 38, subject: { x: 28, y: 10, w: 84, h: 78 }, minimum: 1 },
    { screen: 39, subject: { x: 128, y: 6, w: 52, h: 52 }, minimum: 1 },
    { screen: 26, subject: { x: 72, y: 75, w: 96, h: 39 }, minimum: 0.98 },
    { screen: 76, subject: { x: 168, y: 16, w: 70, h: 72 }, minimum: 0.98 },
]) {
    test(`screen ${fixture.screen} keeps its main background subject clear of existing structures`, () => {
        let frame: Rectangle | undefined;
        const context = {
            fillRect() {},
            save() {},
            restore() {},
            beginPath() {},
            rect() {},
            clip() {},
            drawImage(...args: unknown[]) {
                const [x, y, w, h] = args.slice(5).map(Number);
                frame = { x, y, w, h };
            },
        } as unknown as CanvasRenderingContext2D;
        const image = {} as HTMLImageElement;
        const images: RemasteredArtwork = {
            objects: image,
            hero: image,
            enemies: image,
            operations: image,
            space: image,
            spaceExtra: image,
            spacePlanets: image,
            spacePhenomena: image,
        };
        const art = createRemasteredArt({} as Document, images);
        assert.equal(art.drawSpace(context, fixture.screen - 1), true);
        assert.ok(frame);
        const area = {
            x: frame.x + (fixture.subject.x * frame.w) / 256,
            y: frame.y + (fixture.subject.y * frame.h) / 176,
            w: (fixture.subject.w * frame.w) / 256,
            h: (fixture.subject.h * frame.h) / 176,
        };
        const state = createState(world, { screenIndex: fixture.screen - 1 });
        const before = JSON.stringify(state);
        const blockers = getRemasteredLayout(state).filter((item) => !planets.has(item.block));
        let total = 0,
            visible = 0;
        for (let y = Math.ceil(area.y); y < area.y + area.h; y++)
            for (let x = Math.ceil(area.x); x < area.x + area.w; x++) {
                total++;
                if (
                    x >= 0 &&
                    x < 256 &&
                    y >= 0 &&
                    y < 176 &&
                    !blockers.some(
                        (item) =>
                            x >= item.x &&
                            x < item.x + item.w &&
                            y >= item.y &&
                            y < item.y + item.h,
                    )
                )
                    visible++;
            }
        assert.ok(total > 0);
        assert.ok(
            visible / total >= fixture.minimum,
            `Only ${((100 * visible) / total).toFixed(1)}% of screen ${fixture.screen}'s subject is clear`,
        );
        assert.equal(JSON.stringify(state), before);
    });
}
