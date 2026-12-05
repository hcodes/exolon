import assert from 'node:assert/strict';
import test from 'node:test';
import { createArrivalSequence } from '../../src/model/arrival.ts';
import { getRemasteredArrival, getRemasteredShipHover } from '../../src/view/remastered-arrival.ts';
import { modelState } from '../helpers/unit-model.ts';

test('arrival holds gameplay only for a fresh first-screen launch', () => {
    const arrival = createArrivalSequence();
    arrival.start(0, true);
    assert.equal(arrival.elapsed, 0);
    assert.equal(arrival.advance(1000), true);
    assert.equal(arrival.elapsed, 1000);
    assert.equal(arrival.advance(2000), true);
    assert.equal(arrival.elapsed, null);
    assert.equal(arrival.advance(47), false);
    arrival.start(1, true);
    assert.equal(arrival.advance(47), false);
    arrival.start(0, false);
    assert.equal(arrival.advance(47), false);
});

test('arrival retains progress while sampled and cancels cleanly on title or mode changes', () => {
    const arrival = createArrivalSequence();
    arrival.start(0, true);
    arrival.advance(500);
    assert.equal(arrival.elapsed, 500);
    assert.equal(arrival.elapsed, 500);
    arrival.cancel();
    assert.equal(arrival.elapsed, null);
    arrival.start(0, true);
    assert.equal(arrival.elapsed, 0);
});

test('the arrived ship starts a small smooth hover and carries the beam source with it', () => {
    const state = modelState();
    const ship = { x: 0, y: 0, w: 88, h: 64 };
    const parked = getRemasteredArrival(state, ship, 1200)!;
    const lifted = getRemasteredArrival(state, ship, 2200)!;
    assert.ok(Math.abs(parked.shipOffsetY) < 1e-6);
    assert.ok(lifted.shipOffsetY < -1 && lifted.shipOffsetY >= -3);
    assert.equal(lifted.sourceY, 64 + lifted.shipOffsetY);
    const next = getRemasteredArrival(state, ship, 2201)!;
    assert.ok(Math.abs(next.shipOffsetY - lifted.shipOffsetY) < 0.01);
});

test('hover continues upward and downward after arrival without a phase jump', () => {
    const state = modelState();
    const last = getRemasteredArrival(state, { x: 0, y: 0, w: 88, h: 64 }, 2799)!;
    assert.ok(Math.abs(last.shipOffsetY - getRemasteredShipHover(0)) < 0.01);
    const positions = Array.from({ length: 81 }, (_, index) => getRemasteredShipHover(index * 100));
    assert.ok(positions.every((y) => y >= -3 && y <= 0));
    assert.ok(positions.some((y, index) => index > 0 && y < positions[index - 1] - 0.01));
    assert.ok(positions.some((y, index) => index > 0 && y > positions[index - 1] + 0.01));
    for (const time of [0, 500, 1000, 2000]) {
        assert.ok(
            Math.abs(getRemasteredShipHover(time) - getRemasteredShipHover(time + 4000)) < 1e-6,
        );
    }
});
