import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createState } from '../../src/model/state.ts';
import { getRemasteredLayout } from '../../src/view/remastered-layout.ts';
import type { GameScreen, World } from '../../src/types/game.ts';

const world = JSON.parse(
    readFileSync(new URL('../../src/data/world.json', import.meta.url), 'utf8'),
) as World;

test('Remastered layout preserves placement order and final object ownership at overlaps', () => {
    for (const screenIndex of [12, 44, 77, 119]) {
        const state = createState(world, { screenIndex });
        const items = getRemasteredLayout(state);
        const ids = items.map((item) => item.instance);
        assert.deepEqual(
            ids,
            [...ids].sort((a, b) => a - b),
        );
        const occupied = new Map<number, number>();
        for (const item of items)
            for (const cell of item.backgroundCells) {
                const index = cell.y * 32 + cell.x;
                assert.equal(
                    occupied.has(index),
                    false,
                    `screen ${screenIndex + 1}, cell ${index}`,
                );
                occupied.set(index, item.instance);
                const original = state.screen.tiles[index]!;
                if (![12, 22].includes(original.block))
                    assert.equal(item.instance, original.instance);
            }
        const laterSupply = state.screen.placements!.findIndex(
            (p) => p.block === 19 || p.block === 20,
        );
        if ([12, 44, 119].includes(screenIndex))
            assert.ok(items.find((item) => item.instance === laterSupply)!.backgroundCells.length);
    }
});

test('Remastered wrapped platforms keep the complete witnessed template bounds', () => {
    const items = getRemasteredLayout(createState(world, { screenIndex: 6 }));
    const platform = items.find((item) => item.instance === 0)!;
    assert.deepEqual(
        { x: platform.x, y: platform.y, w: platform.w, h: platform.h },
        { x: -72, y: 160, w: 256, h: 16 },
    );
    assert.equal(platform.boundsSource, 'template');
    assert.ok(platform.backgroundCells.every((cell) => cell.x >= 0 && cell.x < 32));
});

test('Remastered pump markers retain their inherited floor while mine glyphs remain independent', () => {
    const pumpState = createState(world, { screenIndex: 2 });
    const floor = getRemasteredLayout(pumpState).find((item) => item.instance === 1)!;
    assert.ok(floor.backgroundCells.some((cell) => cell.x === 27 && cell.y === 18));
    assert.ok(floor.tiles.some((tile) => tile.x === 27 && tile.y === 18 && tile.block === 33));
    assert.equal(
        getRemasteredLayout(pumpState).some((item) => item.block === 22),
        false,
    );
    const mineState = createState(world, { screenIndex: 7 });
    const mines = getRemasteredLayout(mineState).filter((item) => item.block === 12);
    assert.equal(mines.length, 3);
    assert.ok(mines.every((item) => item.tiles.length === 2));
});

test('Remastered foreground cells include blank masks but never another object or background cell', () => {
    const state = createState(world, { screenIndex: 12 });
    for (const item of getRemasteredLayout(state))
        for (const cell of item.foregroundCells) {
            const tile = state.screen.tiles[cell.y * 32 + cell.x]!;
            assert.equal(tile.overlay, 0);
            assert.equal(tile.instance, item.instance);
        }
    const screen: GameScreen = { tiles: Array.from({ length: 768 }, () => null) };
    screen.tiles[0] = { block: 24, instance: 0, ink: true, overlay: 0, collision: 1 };
    screen.tiles[1] = { block: 24, instance: 0, ink: false, overlay: 0, collision: 1 };
    screen.tiles[2] = { block: 24, instance: 0, ink: true, overlay: 255, collision: 1 };
    const item = getRemasteredLayout(createState(screen))[0];
    assert.deepEqual(item.foregroundCells, [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
    ]);
    assert.equal(item.tiles.length, 2);
    assert.equal(item.boundsSource, 'visible');
});

test('Remastered layout excludes destroyed and collected objects without moving surviving bounds', () => {
    const state = createState(world, { screenIndex: 12 });
    const before = getRemasteredLayout(state);
    const supply = state.objects.find((item) => item.type === 7 || item.type === 8)!;
    supply.active = false;
    state.destroyed = [0];
    const after = getRemasteredLayout(state);
    assert.ok(after.every((item) => item.instance !== 0 && item.instance !== supply.instance));
    for (const item of after) {
        const original = before.find((entry) => entry.instance === item.instance)!;
        assert.deepEqual(
            [item.x, item.y, item.w, item.h],
            [original.x, original.y, original.w, original.h],
        );
    }
});

test('Remastered template conflicts fall back to visible evidence', () => {
    const first: GameScreen = { placements: [{ x: 0, y: 0, block: 24 }], tiles: [] };
    const second: GameScreen = { placements: [{ x: 0, y: 0, block: 24 }], tiles: [] };
    first.tiles[0] = { block: 24, instance: 0, ink: true, collision: 1, shape: 1 };
    second.tiles[0] = { block: 24, instance: 0, ink: true, collision: 1, shape: 2 };
    const synthetic: World = { screens: [first, second] };
    assert.equal(getRemasteredLayout(createState(synthetic))[0].boundsSource, 'visible');
});

test('Remastered layout shares geometry until destruction, collection, screen or world changes', () => {
    const state = createState(world, { screenIndex: 12 });
    const initial = getRemasteredLayout(state);
    assert.equal(getRemasteredLayout(state), initial);
    const lamp = state.objects.find((object) => object.type === 4);
    if (lamp) lamp.phase++;
    assert.equal(getRemasteredLayout(state), initial);
    state.destroyed = [0];
    const destroyed = getRemasteredLayout(state);
    assert.notEqual(destroyed, initial);
    assert.equal(getRemasteredLayout(state), destroyed);
    assert.ok(destroyed.every((item) => item.instance !== 0));
    const supply = state.objects.find((object) => object.type === 7 || object.type === 8)!;
    supply.active = false;
    const collected = getRemasteredLayout(state);
    assert.notEqual(collected, destroyed);
    assert.equal(getRemasteredLayout(state), collected);
    assert.ok(collected.every((item) => item.instance !== supply.instance));
    supply.active = true;
    assert.ok(getRemasteredLayout(state).some((item) => item.instance === supply.instance));
    const otherWorld: World = { ...world, screens: [...world.screens] };
    const other = getRemasteredLayout({ ...state, world: otherWorld });
    assert.notEqual(other, getRemasteredLayout(state));
    assert.notEqual(getRemasteredLayout(createState(world, { screenIndex: 13 })), initial);
});

test('Remastered layout covers every final ink cell once across all125 maps without model mutation', () => {
    for (let screenIndex = 0; screenIndex < 125; screenIndex++) {
        const state = createState(world, { screenIndex });
        const snapshot = JSON.stringify(state);
        const items = getRemasteredLayout(state);
        const cells = items.flatMap((item) => item.tiles.map((tile) => tile.y * 32 + tile.x));
        const expected = state.screen.tiles.flatMap((tile, index) =>
            tile?.ink && index < 704 ? [index] : [],
        );
        assert.equal(
            new Set(cells).size,
            cells.length,
            `screen ${screenIndex + 1}: duplicate cell`,
        );
        assert.deepEqual(
            cells.sort((a, b) => a - b),
            expected,
        );
        assert.equal(JSON.stringify(state), snapshot);
    }
});
