import assert from 'node:assert/strict';
import test from 'node:test';
import { getScoreFlightBodies } from '../../src/view/remastered-score-flight.ts';

test('SCORE visits Mercury, Venus and the Moon before Earth', () => {
    const seen = new Set<string>();
    for (let time = 0; time <= 90000; time += 100) {
        for (const body of getScoreFlightBodies(time)) seen.add(body.name);
    }
    assert.deepEqual([...seen], ['sun', 'mercury', 'venus', 'moon', 'earth']);
    assert.deepEqual(
        getScoreFlightBodies(0).map((body) => body.name),
        ['sun'],
    );
    assert.equal(
        getScoreFlightBodies(7999).some((body) => body.name === 'earth'),
        false,
    );
});

test('planets rise smoothly and Earth stops across the lower half', () => {
    const before = getScoreFlightBodies(5000).find((body) => body.name === 'venus')!;
    const after = getScoreFlightBodies(5001).find((body) => body.name === 'venus')!;
    assert.ok(after.y < before.y && before.y - after.y < 0.2);
    const arriving = getScoreFlightBodies(11000).find((body) => body.name === 'earth')!;
    const final = getScoreFlightBodies(14000);
    assert.deepEqual(
        final.map((body) => body.name),
        ['moon', 'earth'],
    );
    const earth = final.find((body) => body.name === 'earth')!;
    assert.equal(earth.radius * 2, 248);
    assert.equal(earth.x, 128);
    assert.equal(earth.y - earth.radius, 96);
    assert.ok(arriving.y > earth.y);
    assert.deepEqual(getScoreFlightBodies(35800), final);
    assert.deepEqual(getScoreFlightBodies(90000), final);
    assert.deepEqual(getScoreFlightBodies(Infinity), final);
});

test('flight poses repeat exactly and normalize invalid clocks', () => {
    assert.deepEqual(getScoreFlightBodies(12345), getScoreFlightBodies(12345));
    for (const time of [NaN, -Infinity, -1])
        assert.deepEqual(getScoreFlightBodies(time), getScoreFlightBodies(0));
});

test('saved solar cells preserve the Earth disc placement and transparent outer atmosphere', async () => {
    const { drawSolarSystemBody } = await import('../../src/view/remastered-solar-system.ts');
    const calls: unknown[][] = [];
    const c = {
        drawImage(...args: unknown[]) {
            calls.push(args);
        },
    } as unknown as CanvasRenderingContext2D;
    const image = {} as HTMLImageElement;
    assert.equal(
        drawSolarSystemBody(c, undefined, 'earth', { x: 4, y: 96, w: 248, h: 248 }),
        false,
    );
    assert.equal(calls.length, 0);
    assert.equal(drawSolarSystemBody(c, image, 'earth', { x: 4, y: 96, w: 248, h: 248 }), true);
    const [, sx, sy, sw, sh, dx, dy, dw, dh] = calls[0] as [
        HTMLImageElement,
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number,
    ];
    assert.deepEqual([sx, sy, sw, sh], [836, 836, 418, 418]);
    assert.ok(
        dx < 4 && dy < 96 && dw > 248 && dh > 248,
        'The entire cell includes the surrounding transparent atmosphere',
    );
    assert.ok(Math.abs(dx + (201 / 418) * dw - 128) < 0.0001);
    assert.ok(Math.abs(dy + (208 / 418) * dh - 220) < 0.0001);
});

test('flight globe sizes follow the real diameter order before the Earth close-up', () => {
    const radii = new Map<string, number>();
    for (let time = 0; time <= 8000; time += 100)
        for (const body of getScoreFlightBodies(time))
            if (!radii.has(body.name)) radii.set(body.name, body.radius);
    const ascending = ['moon', 'mercury', 'venus', 'earth', 'sun'];
    for (let index = 1; index < ascending.length; index++) {
        const smaller = ascending[index - 1];
        const larger = ascending[index];
        assert.ok(
            radii.get(smaller)! < radii.get(larger)!,
            `${smaller} must have a smaller globe than ${larger}`,
        );
    }
});

test('Earth grows continuously during the final approach and settles at the approved size', () => {
    let previousRadius = 0;
    for (let time = 8000; time <= 14000; time += 100) {
        const earth = getScoreFlightBodies(time).find((body) => body.name === 'earth')!;
        assert.ok(
            earth.radius > previousRadius,
            'Approaching Earth must grow rather than start as a giant',
        );
        previousRadius = earth.radius;
    }
    assert.equal(previousRadius, 124);
    assert.deepEqual(getScoreFlightBodies(14001), getScoreFlightBodies(14000));
});

test('the Moon arrives before Earth and remains above its horizon in the finale', () => {
    assert.equal(
        getScoreFlightBodies(6999).some((body) => body.name === 'moon'),
        false,
    );
    const first = getScoreFlightBodies(7000).find((body) => body.name === 'moon');
    assert.ok(first);
    assert.equal(
        getScoreFlightBodies(7000).some((body) => body.name === 'earth'),
        false,
    );
    const settled = getScoreFlightBodies(10000).find((body) => body.name === 'moon')!;
    assert.ok(settled.y < first.y);
    assert.ok(settled.radius > first.radius);
    assert.ok(settled.x - settled.radius >= 4 && settled.x + settled.radius <= 43);
    assert.ok(settled.y - settled.radius >= 30 && settled.y + settled.radius < 96);
    for (const time of [14000, 35800, 90000, Infinity]) {
        const bodies = getScoreFlightBodies(time);
        assert.deepEqual(
            bodies.find((body) => body.name === 'moon'),
            settled,
        );
        const earth = bodies.find((body) => body.name === 'earth')!;
        assert.ok(
            Math.hypot(earth.x - settled.x, earth.y - settled.y) > earth.radius + settled.radius,
        );
    }
});

test('Moon artwork draws from its own optional image rather than a solar atlas cell', async () => {
    const { drawSolarSystemBody } = await import('../../src/view/remastered-solar-system.ts');
    const moon = {} as HTMLImageElement;
    const calls: unknown[][] = [];
    const context = {
        drawImage(...args: unknown[]) {
            calls.push(args);
        },
    } as unknown as CanvasRenderingContext2D;
    const area = { x: 9, y: 46, w: 32, h: 32 };
    assert.equal(drawSolarSystemBody(context, undefined, 'moon', area), false);
    assert.equal(calls.length, 0);
    assert.equal(drawSolarSystemBody(context, undefined, 'moon', area, moon), true);
    assert.equal(calls[0][0], moon);
    assert.deepEqual(calls[0].slice(1, 5), [0, 0, 1254, 1254]);
});
