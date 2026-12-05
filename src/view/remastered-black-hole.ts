const TAU = Math.PI * 2;

/** Tilt the gravity well toward the viewer, with its throat behind the near rim. */
function wellPoint(radius: number, angle: number) {
    const depth = 60 / (1 + (radius / 26) ** 2);
    const perspective = 160 / (160 + depth);
    return {
        x: 128 + Math.cos(angle) * radius * perspective,
        y: 57 + (Math.sin(angle) * radius * 0.4 - (60 - depth) * 0.12) * perspective,
    };
}

/** Animated vector paths only: no images, textures, filters or separate clock. */
export function drawRemasteredBlackHole(c: CanvasRenderingContext2D, time: number) {
    const elapsed = Number.isFinite(time) ? Math.max(0, time) : 0;
    c.save();
    c.translate(0, 6);
    c.beginPath();
    c.rect(12, 2, 232, 96);
    c.clip();

    const wire = c.createRadialGradient(128, 57, 2, 128, 50, 112);
    wire.addColorStop(0, '#bbfcff');
    wire.addColorStop(0.35, '#87d6e0cc');
    wire.addColorStop(0.72, '#69adbb99');
    wire.addColorStop(1, '#528d9a00');
    c.strokeStyle = wire;
    c.lineWidth = 0.24;
    // Meridians keep the funnel's shape while gently twisting toward its neck.
    const twist = Math.sin(elapsed / 9000) * 0.12;
    for (let spoke = 0; spoke < 28; spoke++) {
        c.beginPath();
        for (let step = 0; step <= 24; step++) {
            const part = step / 24;
            const radius = 0.8 + part * part * 111.2;
            const angle = (spoke * TAU) / 28 + twist * (1 - part) ** 2;
            const point = wellPoint(radius, angle);
            if (step === 0) c.moveTo(point.x, point.y);
            else c.lineTo(point.x, point.y);
        }
        c.stroke();
    }
    // The transverse contours travel continuously inward. Their faded ends
    // conceal the replacement contour at the outer edge of each flow cycle.
    const flow = (elapsed % 4200) / 4200;
    for (let ring = 0; ring < 15; ring++) {
        const part = (ring + 1 - flow) / 15;
        const radius = 0.8 + part ** 1.5 * 111.2;
        c.globalAlpha = Math.min(1, part * 12, (1 - part) * 12);
        c.beginPath();
        for (let step = 0; step <= 64; step++) {
            const point = wellPoint(radius, (step * TAU) / 64);
            if (step === 0) c.moveTo(point.x, point.y);
            else c.lineTo(point.x, point.y);
        }
        c.closePath();
        c.stroke();
    }
    c.restore();
}
