import assert from 'node:assert/strict';
import test from 'node:test';
import { createRemasteredHeroMotion } from '../../src/view/remastered-hero-motion.ts';
import { modelState } from '../helpers/unit-model.ts';
import type { StateDetails } from '../helpers/unit-model.ts';
import type { HeroPose } from '../../src/types/graphics.ts';

function state(tick: number, player: StateDetails['player'] = {}) {
    return modelState({ tick, player: { jump: -1, falling: false, duck: false, ...player } });
}

function observe(
    motion: ReturnType<typeof createRemasteredHeroMotion>,
    tick: number,
    player: StateDetails['player'] = {},
    continuous = true,
) {
    motion.observe(state(tick, player), 0, false, continuous);
    return motion.sample(1);
}

function checkLengths(pose: HeroPose) {
    for (const { hip, knee, ankle } of pose.legs) {
        assert.ok(Math.abs(Math.hypot(knee.x - hip.x, knee.y - hip.y) - 6.7) < 1e-6);
        assert.ok(Math.abs(Math.hypot(ankle.x - knee.x, ankle.y - knee.y) - 6.8) < 1e-6);
    }
}

test('crouching and standing pass through intermediate poses with grounded boots', () => {
    const motion = createRemasteredHeroMotion();
    observe(motion, 0, {}, false);
    motion.observe(state(1, { duck: true }), 0, false, true);
    assert.equal(motion.sample(0).body.y, 0);
    let previousY = 0;
    for (let tick = 1; tick <= 3; tick++) {
        if (tick > 1) observe(motion, tick, { duck: true });
        for (const fraction of [0.25, 0.5, 0.75, 1]) {
            const pose = motion.sample(fraction);
            assert.ok(pose.body.y > previousY && pose.body.y <= 5);
            for (const leg of pose.legs) assert.ok(Math.abs(leg.ankle.y - 14.2) < 1e-6);
            checkLengths(pose);
            previousY = pose.body.y;
        }
    }
    assert.equal(previousY, 5);
    const standing = observe(motion, 4);
    assert.ok(standing.body.y > 0 && standing.body.y < 5);
    observe(motion, 5);
    assert.equal(observe(motion, 6).body.y, 0);
});

test('quick crouch reversals start at the current pose and repeated drawing stays frozen', () => {
    const motion = createRemasteredHeroMotion();
    observe(motion, 0, {}, false);
    const down = observe(motion, 1, { duck: true });
    motion.observe(state(2), 0, false, true);
    assert.deepEqual(motion.sample(0).body, down.body);
    const up = motion.sample(0.5);
    assert.ok(up.body.y > 0 && up.body.y < down.body.y);
    assert.deepEqual(motion.sample(0.5), up);
    checkLengths(up);
});

test('jump launch, apex, descent and landing have distinct continuous poses', () => {
    const motion = createRemasteredHeroMotion();
    const idle = observe(motion, 0, {}, false);
    motion.observe(state(1, { jump: 1 }), 0, false, true);
    assert.deepEqual(motion.sample(0).body, idle.body);
    const launch = motion.sample(0.5);
    assert.ok(launch.legs[0].ankle.y < idle.legs[0].ankle.y);
    for (let tick = 2; tick <= 9; tick++) observe(motion, tick, { jump: tick });
    const apex = motion.sample(1);
    for (let tick = 10; tick <= 20; tick++) observe(motion, tick, { jump: tick });
    const descent = motion.sample(1);
    assert.ok(descent.legs[0].ankle.y > apex.legs[0].ankle.y + 1);
    motion.observe(state(21), 0, false, true);
    assert.deepEqual(motion.sample(0).body, descent.body);
    observe(motion, 22);
    const landing = observe(motion, 23);
    assert.ok(landing.body.y > 0.2 && landing.body.y < 3);
    observe(motion, 24);
    assert.equal(observe(motion, 25).body.y, 0);
    for (const pose of [launch, apex, descent, landing]) checkLengths(pose);
});

test('discontinuities and death discard old posture transitions', () => {
    const motion = createRemasteredHeroMotion();
    observe(motion, 0, {}, false);
    observe(motion, 1, { duck: true });
    observe(motion, 2, {}, false);
    assert.equal(motion.sample(0).body.y, 0);
    motion.observe(modelState({ tick: 3, death: 10 }), 0, false, true);
    assert.equal(motion.sample(0).kind, 'death');
    motion.reset();
    observe(motion, 0, { duck: true }, false);
    assert.equal(motion.sample(0).body.y, 5);
});

test('stopping a walk during standing recovery cannot snap the body or boots', () => {
    const motion = createRemasteredHeroMotion();
    observe(motion, 0, { duck: true }, false);
    motion.observe(state(1), 0.0625, true, true);
    const rising = motion.sample(1);
    motion.observe(state(2), 0.0625, false, true);
    const stopped = motion.sample(0);
    assert.deepEqual(stopped.body, rising.body);
    assert.deepEqual(stopped.legs, rising.legs);
    assert.ok(motion.sample(1).body.y < rising.body.y);
});
