import { SCREEN_COUNT } from '../constants/game.ts';

// Atlas order is stable; screen assignments follow clear windows in the saved maps.
const SCREENS: readonly number[] = [
    1, 10, 51, 9, 101, 2, 3, 4, 12, 6, 7, 5, 8, 11, 26, 76, 13, 14, 15, 16, 17, 18, 19, 41, 46, 22,
    23, 24, 25, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39,
];

export function getRemasteredSpaceIndex(screenIndex: number) {
    if (!Number.isInteger(screenIndex) || screenIndex < 0 || screenIndex >= SCREEN_COUNT) return -1;
    return SCREENS.indexOf(screenIndex + 1);
}

// Bounds follow the saved painted planets, keeping live stars behind their silhouettes.
const RESERVATIONS = [
    [105, 3, 249, 113],
    [101, 0, 256, 120],
    [0, 0, 218, 104],
    [109, 0, 256, 119],
    [132, 2, 249, 111],
    [66, 20, 233, 82],
    null,
    null,
    null,
    null,
    [175, 0, 245, 64],
    null,
    null,
    [174, 5, 252, 55],
    null,
    [164, 12, 239, 92],
    null,
    null,
    null,
    [32, 12, 225, 83],
    [55, 15, 151, 88],
    [168, 14, 224, 70],
    [42, 12, 102, 72],
    [136, 8, 224, 96],
    [4, 8, 92, 96],
    [128, 14, 184, 70],
    [146, 10, 242, 78],
    [28, 8, 92, 72],
    [166, 12, 218, 64],
    [146, 12, 206, 72],
    [52, 14, 108, 70],
    [174, 10, 234, 70],
    null,
    null,
    null,
    [80, 6, 150, 84],
    null,
    null,
    [188, 30, 250, 92],
    null,
    null,
    [128, 6, 180, 58],
];
const DUST = [
    { x: 73, y: 35, color: '79, 113, 195' },
    { x: 24, y: 28, color: '190, 108, 60' },
    { x: 224, y: 39, color: '69, 139, 157' },
    { x: 54, y: 44, color: '54, 156, 168' },
    { x: 232, y: 14, color: '150, 92, 168' },
    { x: 164, y: 61, color: '161, 85, 35' },
    { x: 147, y: 47, color: '90, 108, 155' },
    { x: 169, y: 45, color: '153, 127, 93' },
    { x: 229, y: 31, color: '102, 159, 178' },
    { x: 139, y: 46, color: '145, 64, 82' },
    { x: 235, y: 25, color: '143, 151, 166' },
    { x: 213, y: 30, color: '163, 134, 79' },
    { x: 199, y: 33, color: '128, 88, 140' },
    { x: 214, y: 28, color: '130, 97, 159' },
    { x: 120, y: 94, color: '62, 145, 167' },
    { x: 180, y: 22, color: '79, 153, 174' },
    { x: 103, y: 26, color: '96, 125, 173' },
    { x: 214, y: 38, color: '65, 151, 159' },
    { x: 128, y: 24, color: '106, 133, 170' },
    { x: 130, y: 43, color: '159, 108, 65' },
    { x: 106, y: 36, color: '174, 64, 31' },
    { x: 196, y: 40, color: '77, 145, 174' },
    { x: 72, y: 38, color: '163, 119, 71' },
    { x: 180, y: 46, color: '133, 91, 163' },
    { x: 48, y: 46, color: '62, 145, 119' },
    { x: 156, y: 40, color: '163, 88, 43' },
    { x: 194, y: 40, color: '77, 116, 168' },
    { x: 60, y: 38, color: '64, 125, 169' },
    { x: 192, y: 38, color: '151, 145, 121' },
    { x: 176, y: 40, color: '164, 105, 80' },
    { x: 80, y: 40, color: '138, 88, 162' },
    { x: 204, y: 38, color: '172, 119, 63' },
    { x: 96, y: 32, color: '88, 146, 191' },
    { x: 142, y: 22, color: '115, 141, 183' },
    { x: 192, y: 40, color: '102, 117, 197' },
    { x: 115, y: 43, color: '153, 146, 73' },
    { x: 148, y: 35, color: '126, 118, 111' },
    { x: 205, y: 31, color: '193, 115, 48' },
    { x: 219, y: 61, color: '138, 135, 115' },
    { x: 163, y: 53, color: '114, 132, 133' },
    { x: 74, y: 49, color: '138, 136, 153' },
    { x: 154, y: 24, color: '70, 151, 153' },
];

export function getRemasteredSpaceReservation(screenIndex: number): number[] | null {
    const area = RESERVATIONS[getRemasteredSpaceIndex(screenIndex)];
    if (!area) return null;
    return area;
}

/** Two broad, faint dust lights drift with the renderer's paused visual clock. */
export function drawRemasteredSpaceEffects(
    c: CanvasRenderingContext2D,
    screenIndex: number,
    time: number,
) {
    const panel = getRemasteredSpaceIndex(screenIndex);
    const dust = DUST[panel];
    if (!dust) return;
    c.save();
    for (let index = 0; index < 2; index++) {
        const phase = time / 8500 + panel * 1.7 + index * 2.4;
        const x = dust.x + index * 12 + Math.sin(phase) * 2;
        const y = dust.y + index * 8 + Math.cos(phase * 0.7) * 1.5;
        const light = c.createRadialGradient(x, y, 0, x, y, 23);
        light.addColorStop(0, `rgba(${dust.color}, ${0.035 + (Math.sin(phase) + 1) * 0.025})`);
        light.addColorStop(1, `rgba(${dust.color}, 0)`);
        c.fillStyle = light;
        c.fillRect(x - 23, y - 23, 46, 46);
    }
    if (screenIndex === 31) {
        c.translate(192, 40);
        c.scale(1.1, 1);
        c.strokeStyle = 'rgba(130, 180, 255, 0.13)';
        c.lineWidth = 0.6;
        for (let index = 0; index < 3; index++) {
            const phase = time / 6000 + index * 2.1;
            c.beginPath();
            c.arc(0, 0, 24 + index * 2, phase, phase + 0.4);
            c.stroke();
        }
    }
    if (screenIndex === 34) {
        const phase = (((time / 2600) % 1) + 1) % 1;
        c.translate(205, 31);
        c.scale(2, 1);
        c.strokeStyle = `rgba(255, 177, 88, ${0.12 * (1 - phase)})`;
        c.lineWidth = 0.5;
        c.beginPath();
        c.arc(0, 0, 8 + phase * 14, 0, Math.PI * 2);
        c.stroke();
    }
    c.restore();
}
