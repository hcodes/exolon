import { decodeEffect } from './decode.ts';
import { renderAy } from './synthesize.ts';

/** Preserve Exolon's AY pulse sequence with restrained stereo and softer edges. */
export function renderRemasteredTeleport(sampleRate: number): [Float32Array, Float32Array] {
    const original = renderAy(decodeEffect('teleport'), sampleRate);
    const length = original.length + Math.ceil(0.04 * sampleRate),
        dry = new Float32Array(length),
        left = new Float32Array(length),
        right = new Float32Array(length);
    const smoothing = 1 - Math.exp((-2 * Math.PI * Math.min(6000, sampleRate * 0.4)) / sampleRate);
    let filtered = 0;
    for (let i = 0; i < original.length; i++) {
        filtered += smoothing * (original[i] - filtered);
        const attack = Math.min(1, i / (0.0015 * sampleRate)),
            release = Math.min(1, (original.length - 1 - i) / (0.004 * sampleRate));
        dry[i] = filtered * attack * release;
    }
    // Keep the 20 ms driver steps legible: reflections end inside one step.
    const leftDelay = Math.round(0.007 * sampleRate),
        rightDelay = Math.round(0.011 * sampleRate);
    let peak = 0;
    for (let i = 0; i < length; i++) {
        left[i] = dry[i] + (dry[i - leftDelay] || 0) * 0.09;
        right[i] = dry[i] + (dry[i - rightDelay] || 0) * 0.09;
        peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
    }
    const gain = peak > 0 ? 0.78 / peak : 0;
    for (let i = 0; i < length; i++) {
        left[i] *= gain;
        right[i] *= gain;
    }
    return [left, right];
}
