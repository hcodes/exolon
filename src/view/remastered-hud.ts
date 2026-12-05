import type { GameState } from '../types/game.ts';

function panel(c: CanvasRenderingContext2D, x: number, width: number, inset = 0) {
    const left = x + inset,
        top = 176.5 + inset,
        right = x + width - inset,
        bottom = 191.5 - inset,
        bevel = 2 - inset * 0.25;
    c.beginPath();
    c.moveTo(left + bevel, top);
    c.lineTo(right - bevel, top);
    c.lineTo(right, top + bevel);
    c.lineTo(right, bottom - bevel);
    c.lineTo(right - bevel, bottom);
    c.lineTo(left + bevel, bottom);
    c.lineTo(left, bottom - bevel);
    c.lineTo(left, top + bevel);
    c.closePath();
}

/** Dynamic values keep the original HUD band and model semantics. */
export function drawRemasteredHud(c: CanvasRenderingContext2D, state: GameState) {
    c.fillStyle = '#03070b';
    c.fillRect(0, 176, 256, 16);
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    const fields: [string, string | number, number, number, string, string][] = [
        ['AMMO', String(state.ammo).padStart(2, '0'), 0, 43, '#00edff', '#f6fcff'],
        ['GRENADES', String(state.grenades).padStart(2, '0'), 43, 58, '#ffe600', '#ff00e1'],
        ['POINTS', String(state.score).padStart(6, '0'), 101, 62, '#20ff00', '#00edff'],
        ['LIVES', state.lives, 163, 44, '#f6fcff', '#ffe600'],
        ['ZONES', String(state.screenIndex + 1).padStart(3, '0'), 207, 49, '#ff00e1', '#ffe600'],
    ];
    for (const [label, value, x, width, labelColor, valueColor] of fields) {
        const metal = c.createLinearGradient(x, 176, x, 192);
        metal.addColorStop(0, '#b6c1c7');
        metal.addColorStop(0.12, '#495b67');
        metal.addColorStop(0.5, '#15212b');
        metal.addColorStop(0.87, '#33434e');
        metal.addColorStop(1, '#8999a3');
        panel(c, x + 0.2, width - 0.4);
        c.fillStyle = metal;
        c.fill();
        panel(c, x + 0.2, width - 0.4, 1.1);
        c.fillStyle = '#060b11';
        c.fill();
        c.strokeStyle = '#53636c';
        c.lineWidth = 0.2;
        c.stroke();
        for (const edge of [x + 1.5, x + width - 1.5]) {
            for (const y of [178.7, 189.3]) {
                c.fillStyle = '#d1dce0';
                c.fillRect(edge, y, 0.45, 0.45);
            }
        }
        c.fillStyle = labelColor;
        c.font = 'bold 5.4px "Trebuchet MS", Arial, sans-serif';
        c.save();
        c.translate(x + width / 2, 182.3);
        c.scale(1.35, 1);
        c.fillText(label, 0, 0, (width - 8) / 1.35);
        c.restore();
        c.fillStyle = valueColor;
        c.font = 'bold 7.6px ui-monospace,monospace';
        c.fillText(String(value), x + width / 2, 189.6);
        if (x) {
            c.fillStyle = '#052d3a';
            c.fillRect(x - 0.65, 181, 1.3, 6);
            c.fillStyle = '#21eaff';
            c.fillRect(x - 0.25, 181.7, 0.5, 4.6);
        }
    }
}
