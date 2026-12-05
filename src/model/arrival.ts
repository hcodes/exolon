// Separate presentation time keeps the original model and enemy timing untouched.
export const ARRIVAL_DURATION = 2800;

export function createArrivalSequence() {
    let elapsed: number | null = null;
    return {
        get elapsed() {
            return elapsed;
        },
        start(screenIndex: number, enabled: boolean) {
            elapsed = screenIndex === 0 && enabled ? 0 : null;
        },
        advance(interval: number) {
            if (elapsed === null) return false;
            elapsed += interval;
            if (elapsed + 1e-7 >= ARRIVAL_DURATION) elapsed = null;
            return true;
        },
        cancel() {
            elapsed = null;
        },
    };
}
