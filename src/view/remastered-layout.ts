import type { GameScreen, GameState, Tile, World } from '../types/game.ts';
import type { Palette, Point, Rectangle } from '../types/graphics.ts';
import { dominantAttribute, spectrumPalette } from './palette.ts';

export type RemasteredPositionedTile = Tile & Point;

export interface RemasteredLayoutItem extends Rectangle {
    block: number;
    instance: number;
    tiles: RemasteredPositionedTile[];
    palette: Palette;
    materials: { palette: Palette; tiles: RemasteredPositionedTile[] }[];
    /** Grid cells, including blank source masks; drawing coordinates remain pixels. */
    backgroundCells: Point[];
    foregroundCells: Point[];
    boundsSource: 'template' | 'visible';
}

interface TemplateCell extends Point {
    tile: Tile;
}

interface Template extends Rectangle {
    cells: TemplateCell[];
}

interface Candidate {
    instance: number;
    block: number;
    tile: Tile;
}

const templatesByWorld = new WeakMap<World, Map<number, Template>>();
const layoutsByWorld = new WeakMap<
    World,
    WeakMap<GameScreen, { key: string; items: RemasteredLayoutItem[] }>
>();
const markerBlocks = new Set([12, 22]);
const signedByte = (value: number) => ((((value + 128) % 256) + 256) % 256) - 128;
const wrappedByte = (value: number) => ((value % 256) + 256) % 256;

function sameVisual(a: Tile, b: Tile) {
    return (
        a.shape === b.shape &&
        a.glyph === b.glyph &&
        a.color === b.color &&
        a.overlay === b.overlay &&
        a.ink === b.ink
    );
}

function bounds(cells: Point[]): Rectangle {
    const x = Math.min(...cells.map((cell) => cell.x));
    const y = Math.min(...cells.map((cell) => cell.y));
    return {
        x: x * 8,
        y: y * 8,
        w: (Math.max(...cells.map((cell) => cell.x)) + 1 - x) * 8,
        h: (Math.max(...cells.map((cell) => cell.y)) + 1 - y) * 8,
    };
}

/** Only observed cells are reused; conflicting block evidence disables its template. */
function templatesFor(world: World) {
    const cached = templatesByWorld.get(world);
    if (cached) return cached;
    const observed = new Map<number, Map<string, TemplateCell>>();
    const conflicts = new Set<number>();
    for (const screen of world.screens) {
        for (let index = 0; index < Math.min(704, screen.tiles.length); index++) {
            const tile = screen.tiles[index];
            if (!tile || markerBlocks.has(tile.block) || tile.instance === undefined) continue;
            const placement = screen.placements?.[tile.instance];
            if (!placement || placement.block !== tile.block) continue;
            const x = signedByte((index % 32) - placement.x);
            const y = signedByte((index >> 5) - placement.y);
            let cells = observed.get(tile.block);
            if (!cells) {
                cells = new Map();
                observed.set(tile.block, cells);
            }
            const key = `${x},${y}`;
            const previous = cells.get(key);
            if (previous && !sameVisual(previous.tile, tile)) conflicts.add(tile.block);
            cells.set(key, { x, y, tile });
        }
    }
    const templates = new Map<number, Template>();
    for (const [block, cells] of observed) {
        const ink = [...cells.values()].filter((cell) => cell.tile.ink);
        if (conflicts.has(block) || !ink.length) continue;
        templates.set(block, { ...bounds(ink), cells: [...cells.values()] });
    }
    templatesByWorld.set(world, templates);
    return templates;
}

/** Painter candidates resolve action records that retain an earlier cell's bitmap. */
function visualCandidates(state: GameState, templates: Map<number, Template>) {
    const candidates = new Map<number, Candidate[]>();
    for (const [instance, placement] of (state.screen.placements || []).entries()) {
        for (const cell of templates.get(placement.block)?.cells || []) {
            const x = wrappedByte(placement.x + cell.x);
            const y = wrappedByte(placement.y + cell.y);
            if (x >= 32 || y >= 22) continue;
            const index = y * 32 + x;
            let owners = candidates.get(index);
            if (!owners) {
                owners = [];
                candidates.set(index, owners);
            }
            owners.push({ instance, block: placement.block, tile: cell.tile });
        }
    }
    return candidates;
}

/** Pure scenery layout: original placement order, stable witnessed bounds and final masks. */
export function getRemasteredLayout(state: GameState): RemasteredLayoutItem[] {
    const destroyed = new Set(state.destroyed);
    const collected = new Set(
        state.objects
            .filter((object) => !object.active && [7, 8].includes(object.type))
            .map((object) => object.instance),
    );
    const key = `${[...destroyed].sort((a, b) => a - b).join(',')}:${[...collected]
        .map((instance) => (instance === undefined ? 'undefined' : String(instance)))
        .sort()
        .join(',')}`;
    let layouts = layoutsByWorld.get(state.world);
    if (!layouts) {
        layouts = new WeakMap();
        layoutsByWorld.set(state.world, layouts);
    }
    const cached = layouts.get(state.screen);
    if (cached?.key === key) return cached.items;
    const templates = templatesFor(state.world);
    const candidates = visualCandidates(state, templates);
    const groups = new Map<number, { block: number; cells: RemasteredPositionedTile[] }>();
    for (let index = 0; index < Math.min(704, state.screen.tiles.length); index++) {
        const source = state.screen.tiles[index];
        if (!source || destroyed.has(source.instance!) || collected.has(source.instance)) continue;
        let instance = source.instance ?? -(index + 1);
        let block = source.block;
        if (markerBlocks.has(block) && source.instance !== undefined) {
            // Mines emit their own glyphs; only exact retained visual evidence is inherited.
            const earlier = candidates.get(index) || [];
            for (let cursor = earlier.length - 1; cursor >= 0; cursor--) {
                const candidate = earlier[cursor];
                if (candidate.instance >= source.instance) continue;
                if (sameVisual(candidate.tile, source)) {
                    instance = candidate.instance;
                    block = candidate.block;
                    break;
                }
            }
        }
        if (destroyed.has(instance) || collected.has(instance)) continue;
        let group = groups.get(instance);
        if (!group) {
            group = { block, cells: [] };
            groups.set(instance, group);
        }
        group.cells.push({ ...source, block, instance, x: index % 32, y: index >> 5 });
    }
    const items: RemasteredLayoutItem[] = [];
    for (const [instance, group] of groups) {
        const tiles = group.cells.filter((cell) => cell.ink);
        if (!tiles.length) continue;
        const materials = new Map<number, RemasteredPositionedTile[]>();
        for (const tile of tiles) {
            const attribute = (tile.color || 0) & 71;
            let cells = materials.get(attribute);
            if (!cells) {
                cells = [];
                materials.set(attribute, cells);
            }
            cells.push(tile);
        }
        const template = templates.get(group.block);
        const placement = state.screen.placements?.[instance];
        const stable = template && placement?.block === group.block;
        const area = stable
            ? {
                  x: signedByte(placement.x) * 8 + template.x,
                  y: signedByte(placement.y) * 8 + template.y,
                  w: template.w,
                  h: template.h,
              }
            : bounds(tiles);
        items.push({
            ...area,
            block: group.block,
            instance,
            tiles,
            palette: spectrumPalette(dominantAttribute(tiles)),
            materials: [...materials].map(([attribute, cells]) => ({
                palette: spectrumPalette(attribute),
                tiles: cells,
            })),
            backgroundCells: group.cells.map(({ x, y }) => ({ x, y })),
            foregroundCells: group.cells
                .filter((cell) => cell.overlay === 0)
                .map(({ x, y }) => ({ x, y })),
            boundsSource: stable ? 'template' : 'visible',
        });
    }
    items.sort((a, b) => a.instance - b.instance);
    layouts.set(state.screen, { key, items });
    return items;
}
