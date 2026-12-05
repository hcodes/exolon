import type { RemasteredArt } from './remastered-art.ts';
import type { SolarBody } from './remastered-solar-system.ts';

const TAU = Math.PI * 2;
interface ScoreFlightBody {
    name: SolarBody;
    x: number;
    y: number;
    radius: number;
}
// Equatorial diameters (km): https://nssdc.gsfc.nasa.gov/planetary/factsheet/
const DIAMETERS_KM = {
    moon: 3475,
    mercury: 4879,
    venus: 12104,
    earth: 12756,
    jupiter: 142984,
} as const;
type Planet = Exclude<keyof typeof DIAMETERS_KM, 'jupiter' | 'moon'>;
const STAGES: readonly [Planet, number, number][] = [
    ['mercury', 1000, 34],
    ['venus', 4000, 216],
];

function flightRadius(name: Planet | 'moon') {
    // Compress the diameter range uniformly so the rocky worlds stay readable.
    return 40 * Math.sqrt(DIAMETERS_KM[name] / DIAMETERS_KM.jupiter);
}

/** One journey per score entry; Infinity selects the reduced-motion finale. */
export function getScoreFlightBodies(time: number): ScoreFlightBody[] {
    const elapsed = time === Infinity ? 14000 : Number.isFinite(time) ? Math.max(0, time) : 0;
    const bodies: ScoreFlightBody[] = [];
    const sunY = 60 - elapsed * 0.055;
    const sunRadius = 64;
    if (sunY > -sunRadius * 1.3 - 8)
        bodies.push({ name: 'sun', x: 45, y: sunY, radius: sunRadius });
    for (const [name, start, x] of STAGES) {
        const radius = flightRadius(name);
        const progress = (elapsed - start) / 4000;
        if (progress < 0 || progress > 1) continue;
        bodies.push({ name, x, y: 200 + radius - progress * (208 + radius * 2), radius });
    }
    if (elapsed >= 7000) {
        const progress = Math.min(1, (elapsed - 7000) / 3000);
        const eased = 1 - Math.pow(1 - progress, 3);
        bodies.push({
            name: 'moon',
            x: 25,
            y: 216 - eased * 154,
            radius: (1 - eased) * flightRadius('moon') + eased * 16,
        });
    }
    if (elapsed >= 8000) {
        const progress = Math.min(1, (elapsed - 8000) / 6000);
        const eased = 1 - Math.pow(1 - progress, 3);
        bodies.push({
            name: 'earth',
            x: 128,
            y: 324 - eased * 104,
            radius: (1 - eased) * flightRadius('earth') + eased * 124,
        });
    }
    return bodies;
}

function ellipse(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    rx: number,
    ry: number,
    color: string,
) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fillStyle = color;
    c.fill();
}

const COLORS: Record<SolarBody, readonly [string, string, string]> = {
    moon: ['#fff0a1', '#d8b64e', '#675126'],
    sun: ['#fff5ae', '#ffb42c', '#b73206'],
    mercury: ['#c7bab0', '#81766e', '#302b2b'],
    venus: ['#fff0ba', '#dca755', '#634022'],
    mars: ['#ffc195', '#c15e37', '#4b231f'],
    jupiter: ['#f3e5cf', '#b68c6a', '#43332e'],
    saturn: ['#fff1c0', '#c6b078', '#494232'],
    uranus: ['#c4f8f0', '#70becb', '#234957'],
    neptune: ['#8cb7ff', '#3261c3', '#101d50'],
    earth: ['#77cbf5', '#186bb5', '#061c3d'],
};

function rings(c: CanvasRenderingContext2D, front: boolean) {
    c.save();
    c.rotate(-0.35);
    const colors = ['#726b54', '#b8a883', '#e0cda0', '#645945'];
    for (let index = 0; index < colors.length; index++) {
        c.beginPath();
        c.ellipse(
            0,
            0,
            1.48 + index * 0.095,
            0.4 + index * 0.04,
            0,
            front ? 0 : Math.PI,
            front ? Math.PI : TAU,
        );
        c.strokeStyle = colors[index];
        c.lineWidth = 0.075;
        c.stroke();
    }
    c.restore();
}

function continents(c: CanvasRenderingContext2D) {
    // Orthographic-looking land silhouettes, with Africa/Europe in the visible northern cap.
    const land: readonly (readonly [number, number][])[] = [
        [
            [-0.64, -0.72],
            [-0.43, -0.87],
            [-0.18, -0.91],
            [-0.06, -0.8],
            [0.08, -0.77],
            [0.15, -0.64],
            [0.04, -0.55],
            [-0.11, -0.58],
            [-0.2, -0.44],
            [-0.39, -0.49],
            [-0.44, -0.62],
        ],
        [
            [-0.19, -0.46],
            [0.03, -0.51],
            [0.22, -0.36],
            [0.26, -0.18],
            [0.15, -0.09],
            [0.05, 0.2],
            [-0.08, 0.32],
            [-0.17, 0.1],
            [-0.28, -0.13],
            [-0.32, -0.32],
        ],
        [
            [0.06, -0.79],
            [0.3, -0.88],
            [0.57, -0.78],
            [0.82, -0.55],
            [0.89, -0.34],
            [0.7, -0.24],
            [0.51, -0.36],
            [0.39, -0.19],
            [0.25, -0.29],
            [0.3, -0.49],
            [0.12, -0.56],
        ],
        [
            [-0.93, -0.26],
            [-0.8, -0.37],
            [-0.66, -0.19],
            [-0.59, 0.02],
            [-0.45, 0.17],
            [-0.54, 0.46],
            [-0.68, 0.64],
            [-0.75, 0.32],
            [-0.86, 0.11],
        ],
        [
            [0.59, 0.38],
            [0.79, 0.34],
            [0.91, 0.52],
            [0.76, 0.69],
            [0.58, 0.58],
        ],
    ];
    c.fillStyle = '#669d71';
    for (const points of land) {
        c.beginPath();
        points.forEach(([x, y], index) => (index ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.closePath();
        c.fill();
    }
    ellipse(c, -0.08, -0.3, 0.18, 0.13, '#bdad72');
    ellipse(c, -0.02, -0.96, 0.35, 0.065, '#d3eff5');
    // Separate broken cloud ribbons leave oceans and continents visible.
    c.strokeStyle = '#edfaff';
    c.lineWidth = 0.026;
    c.globalAlpha = 0.65;
    for (let index = 0; index < 8; index++) {
        c.beginPath();
        c.ellipse(((index % 3) - 1) * 0.32, -0.78 + index * 0.2, 0.38, 0.065, -0.23, 0.15, 2.6);
        c.stroke();
    }
    c.globalAlpha = 1;
}

function surface(c: CanvasRenderingContext2D, name: SolarBody) {
    const colors = COLORS[name];
    const base = c.createRadialGradient(-0.35, -0.4, 0.03, -0.25, -0.3, 1.45);
    base.addColorStop(0, colors[0]);
    base.addColorStop(0.4, colors[1]);
    base.addColorStop(1, colors[2]);
    c.fillStyle = base;
    c.fillRect(-1, -1, 2, 2);
    if (name === 'earth') continents(c);
    else if (name === 'moon' || name === 'mercury' || name === 'mars' || name === 'sun') {
        if (name === 'moon') {
            ellipse(c, -0.34, -0.3, 0.36, 0.25, '#79682b');
            ellipse(c, 0.3, -0.16, 0.3, 0.3, '#8c7530');
            ellipse(c, 0.52, 0.18, 0.16, 0.23, '#79682b');
        }
        for (let index = 0; index < 28; index++) {
            const angle = index * 2.399;
            const distance = Math.sqrt((index + 0.5) / 28) * 0.9;
            const x = Math.cos(angle) * distance;
            const y = Math.sin(angle) * distance;
            ellipse(
                c,
                x,
                y,
                0.035 + (index % 4) * 0.02,
                0.025 + (index % 3) * 0.015,
                name === 'sun' ? '#ffd95c70' : '#241b234a',
            );
            if (name === 'mercury' || name === 'moon')
                ellipse(
                    c,
                    x - 0.015,
                    y - 0.02,
                    0.028,
                    0.012,
                    name === 'moon' ? '#fff0b87a' : '#ebd9c64a',
                );
        }
        if (name === 'mars') ellipse(c, 0.02, -0.93, 0.25, 0.08, '#f0e6d6');
    } else {
        c.save();
        c.rotate(name === 'uranus' ? 1.2 : -0.12);
        c.globalAlpha = name === 'jupiter' ? 0.62 : 0.27;
        for (let index = 0; index < 13; index++) {
            const y = -0.92 + index * 0.15;
            ellipse(
                c,
                -0.06,
                y,
                1.1,
                0.025 + (index % 3) * 0.015,
                index % 2 ? colors[0] : colors[2],
            );
        }
        if (name === 'jupiter') {
            c.globalAlpha = 0.85;
            ellipse(c, 0.35, 0.32, 0.23, 0.11, '#ac553b');
            ellipse(c, 0.32, 0.3, 0.15, 0.065, '#d68d68');
        }
        if (name === 'neptune') ellipse(c, -0.3, 0.2, 0.2, 0.075, '#132b68');
        c.restore();
    }
    // A common terminator gives every surface a spherical limb.
    if (name !== 'sun') {
        const shade = c.createLinearGradient(-1, -0.6, 1, 0.4);
        shade.addColorStop(0, '#00081900');
        shade.addColorStop(0.5, '#00081908');
        shade.addColorStop(1, '#000819cb');
        c.fillStyle = shade;
        c.fillRect(-1, -1, 2, 2);
    }
}

export function drawRemasteredScoreFlight(
    c: CanvasRenderingContext2D,
    time: number,
    art?: RemasteredArt,
) {
    for (const body of getScoreFlightBodies(time)) {
        c.save();
        c.translate(body.x, body.y);
        c.scale(body.radius, body.radius);
        if (art?.drawSolarBody(c, body.name, { x: -1, y: -1, w: 2, h: 2 })) {
            c.restore();
            continue;
        }
        if (body.name !== 'moon') {
            const halo = c.createRadialGradient(
                0,
                0,
                0.97,
                0,
                0,
                body.name === 'sun' ? 1.3 : 1.065,
            );
            halo.addColorStop(0, body.name === 'sun' ? '#ffb126b0' : '#6ccaff60');
            halo.addColorStop(1, '#60aaff00');
            c.fillStyle = halo;
            c.fillRect(-1.35, -1.35, 2.7, 2.7);
        }
        if (body.name === 'saturn') rings(c, false);
        c.save();
        c.beginPath();
        c.arc(0, 0, 1, 0, TAU);
        c.clip();
        surface(c, body.name);
        c.restore();
        if (body.name === 'saturn') rings(c, true);
        c.restore();
    }
}
