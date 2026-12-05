import test from 'node:test';
import assert from 'node:assert/strict';
import { createRemasteredEnemies } from '../../src/view/remastered-enemies.ts';

function fixture() {
    const atlas = {} as HTMLImageElement;
    const surfaces: { width: number; height: number }[] = [];
    const paints: { operation: string; args: unknown[]; color?: string }[] = [];
    const document = {
        createElement(tag: string) {
            assert.equal(tag, 'canvas');
            const canvas = {
                width: 0,
                height: 0,
                getContext() {
                    return {
                        fillStyle: '',
                        globalCompositeOperation: 'source-over',
                        fillRect(this: { fillStyle: string }, ...args: unknown[]) {
                            paints.push({ operation: 'fill', args, color: this.fillStyle });
                        },
                        drawImage(...args: unknown[]) {
                            paints.push({ operation: 'image', args });
                        },
                    };
                },
            };
            surfaces.push(canvas);
            return canvas;
        },
    } as unknown as Document;
    const draws: { args: unknown[]; alpha: number }[] = [];
    const context = {
        globalAlpha: 0.8,
        save() {},
        restore() {},
        scale() {},
        beginPath() {},
        arc() {},
        clip() {},
        createRadialGradient() {
            return { addColorStop() {} };
        },
        fillRect() {},
        moveTo() {},
        lineTo() {},
        stroke() {},
        fill() {},
        drawImage(this: { globalAlpha: number }, ...args: unknown[]) {
            draws.push({ args, alpha: this.globalAlpha });
        },
    } as unknown as CanvasRenderingContext2D;
    return {
        art: createRemasteredEnemies(document, atlas),
        context,
        draws,
        surfaces,
        paints,
        atlas,
    };
}

test('the six airborne families use distinct shared cells at their original 16px bounds', () => {
    const { art, context, draws, paints, atlas } = fixture();
    for (const sprite of [1, 16, 20, 24, 37, 41]) {
        assert.equal(art.drawFlying(context, sprite, 69, 1, 1), true);
        assert.deepEqual(draws.at(-1)!.args.slice(1), [-8, -8, 16, 16]);
    }
    assert.deepEqual(
        paints
            .filter((paint) => paint.operation === 'image')
            .map((paint) => paint.args.slice(0, 5)),
        [0, 0, 64, 64, 128, 128, 192, 192, 256, 256, 320, 320].map((x) => [atlas, x, 0, 64, 64]),
    );
    assert.equal(art.drawFlying(context, 99, 69, 1, 1), false);
    assert.equal(draws.length, 6);
});

test('sphere animation interpolates source diameters 16, 14, 12, 14 without rotation', () => {
    const { art, context, draws } = fixture();
    for (const [phase, fraction, diameter] of [
        [1, 1, 16],
        [2, 1, 14],
        [3, 1, 12],
        [4, 1, 14],
        [1, 0, 14],
        [1, 0.5, 15],
    ]) {
        art.drawFlying(context, 16, 67, phase, fraction);
        assert.deepEqual(draws.at(-1)!.args.slice(1), [
            -diameter / 2,
            -diameter / 2,
            diameter,
            diameter,
        ]);
    }
});

test('mechanical silhouettes keep source orientation and static bounds through every phase', () => {
    const { art, context, draws } = fixture();
    for (const sprite of [1, 20, 24, 37, 41])
        for (const phase of [0, 1, 2, 3, 4]) {
            art.drawFlying(context, sprite, 69, phase, 0.5);
            assert.deepEqual(draws.at(-1)!.args.slice(1), [-8, -8, 16, 16]);
        }
});

test('source ink and brightness share tint canvases across frames and release them on reset', () => {
    const { art, context, surfaces, draws, paints } = fixture();
    art.drawFlying(context, 1, 69, 1, 1);
    art.drawFlying(context, 1, 69 | 128 | (2 << 3), 2, 0.5);
    assert.equal(surfaces.length, 1, 'Paper and flash cannot allocate another ink tint');
    assert.equal(draws[0].args[0], draws[1].args[0]);
    assert.equal(paints.length, 3, 'Tint is built once, rather than on every frame');
    art.drawFlying(context, 1, 5, 1, 1);
    art.drawFlying(context, 1, 66, 1, 1);
    assert.equal(surfaces.length, 3, 'Brightness and ink choose separate cached tints');
    assert.deepEqual(
        paints.filter((paint) => paint.operation === 'fill').map((paint) => paint.color),
        ['#43e7ed', '#28c5d5', '#ff394b'],
        'Source ink uses saturated base colors rather than pale metal highlights',
    );
    art.reset();
    assert.ok(surfaces.every((surface) => surface.width === 0 && surface.height === 0));
    art.drawFlying(context, 1, 69, 1, 1);
    assert.equal(surfaces.length, 4);
    assert.notEqual(draws[0].args[0], draws.at(-1)!.args[0]);
});

test('pursuer and projectiles retain their own cells, centering and opacity', () => {
    const { art, context, paints, draws, atlas } = fixture();
    art.drawPursuer(context);
    assert.deepEqual(draws.at(-1)!.args.slice(1), [-8, -8, 16, 16]);
    art.drawRocket(context, false, 0);
    assert.deepEqual(draws.at(-1)!.args.slice(1), [-4, -4, 8, 8]);
    art.drawRocket(context, true, 0.25);
    assert.deepEqual(
        draws.slice(-2).map((draw) => draw.args.slice(1)),
        [
            [-8, -8, 16, 16],
            [-8, -8, 16, 16],
        ],
    );
    assert.ok(Math.abs(draws.at(-2)!.alpha - 0.6) < 1e-9);
    assert.ok(Math.abs(draws.at(-1)!.alpha - 0.2) < 1e-9);
    assert.equal(context.globalAlpha, 0.8);
    assert.deepEqual(
        paints.filter((paint) => paint.operation === 'fill').map((paint) => paint.color),
        ['#e0efeb', '#e0efeb', '#e0efeb', '#e0efeb'],
        'Pursuer, regular launcher bolt and both homing frames preserve bright white source ink',
    );
    assert.deepEqual(
        paints
            .filter((paint) => paint.operation === 'image')
            .map((paint) => paint.args.slice(0, 5)),
        [384, 384, 448, 448, 512, 512, 576, 576].map((x) => [atlas, x, 0, 64, 64]),
    );
});
