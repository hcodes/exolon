import type { Rectangle } from '../types/graphics.ts';
import type { RemasteredLayoutItem } from './remastered-layout.ts';

const supports = new Set([24, 25, 27, 34, 53]);
const panels = new Set([6, 7, 10, 14, 23, 33, 38, 52, 54, 55, 58, 59, 60, 61]);
const connections = new WeakMap<RemasteredLayoutItem[], (Rectangle & { color: string })[]>();

/** Opaque collars bridge painted edge padding only at surviving source-cell contacts. */
export function drawRemasteredJunctions(
    c: CanvasRenderingContext2D,
    items: RemasteredLayoutItem[],
) {
    let joints = connections.get(items);
    if (!joints) {
        joints = [];
        const panelCells = new Set<number>();
        for (const item of items)
            if (panels.has(item.block))
                for (const cell of item.foregroundCells) panelCells.add(cell.y * 32 + cell.x);
        for (const item of items) {
            if (!supports.has(item.block)) continue;
            for (const cell of item.foregroundCells) {
                const x = cell.x * 8,
                    y = cell.y * 8;
                for (const [dx, dy] of [
                    [0, -1],
                    [0, 1],
                    [-1, 0],
                    [1, 0],
                ]) {
                    const nx = cell.x + dx,
                        ny = cell.y + dy;
                    if (nx < 0 || nx >= 32 || ny < 0 || ny >= 22 || !panelCells.has(ny * 32 + nx))
                        continue;
                    // Interior mask edges and openings are never structural joints.
                    if (
                        (dx === -1 && x !== item.x) ||
                        (dx === 1 && x + 8 !== item.x + item.w) ||
                        (dy === -1 && y !== item.y) ||
                        (dy === 1 && y + 8 !== item.y + item.h)
                    )
                        continue;
                    const left = Math.max(x, item.x + 1);
                    const top = Math.max(y, item.y + 1);
                    joints.push({
                        x: dx ? x + (dx > 0 ? 8 : 0) - 2 : left,
                        y: dy ? y + (dy > 0 ? 8 : 0) - 2 : top,
                        w: dx ? 4 : Math.min(x + 8, item.x + item.w - 1) - left,
                        h: dy ? 4 : Math.min(y + 8, item.y + item.h - 1) - top,
                        color: item.palette.shade,
                    });
                }
            }
        }
        connections.set(items, joints);
    }
    for (const joint of joints) {
        c.fillStyle = joint.color;
        c.fillRect(joint.x, joint.y, joint.w, joint.h);
    }
}
