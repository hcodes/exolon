import { createEventScope } from '../lib/events.ts';

/** Follow the contained image, including the letterboxing inside a canvas element. */
export function createGameViewportFrame(frame: HTMLElement) {
    const parentElement = frame.parentElement;
    const canvasElement = parentElement?.querySelector<HTMLCanvasElement>('.game-viewport__canvas');
    const browserView = frame.ownerDocument.defaultView;
    if (!parentElement || !canvasElement || !browserView) return () => {};
    const parent = parentElement,
        canvas = canvasElement,
        view = browserView;
    const events = createEventScope(view);
    let active = true;
    let pending: number | null = null;
    let lastLayout = '';
    function refresh() {
        pending = null;
        if (!active) return;
        const box = canvas.getBoundingClientRect();
        if (!box.width || !box.height || !canvas.width || !canvas.height) {
            frame.hidden = true;
            lastLayout = '';
            return;
        }
        const width = Math.min(box.width, (box.height * canvas.width) / canvas.height);
        const height = (width * canvas.height) / canvas.width;
        const container = parent.getBoundingClientRect();
        const left = box.left - container.left - parent.clientLeft + (box.width - width) / 2;
        const top = box.top - container.top - parent.clientTop + (box.height - height) / 2;
        frame.hidden = false;
        const layout = `${left}:${top}:${width}:${height}`;
        if (layout === lastLayout) return;
        lastLayout = layout;
        frame.style.left = `${left}px`;
        frame.style.top = `${top}px`;
        frame.style.width = `${width}px`;
        frame.style.height = `${height}px`;
    }
    function scheduleRefresh() {
        if (!active || pending !== null) return;
        pending = view.requestAnimationFrame(refresh);
    }
    for (const type of ['resize', 'orientationchange'] as const)
        events.on(view, type, scheduleRefresh);
    for (const type of ['fullscreenchange', 'webkitfullscreenchange'])
        events.on(frame.ownerDocument, type, scheduleRefresh);
    const resize =
        typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(scheduleRefresh) : null;
    resize?.observe(parent);
    resize?.observe(canvas);
    const mutations =
        typeof view.MutationObserver === 'function'
            ? new view.MutationObserver(scheduleRefresh)
            : null;
    mutations?.observe(canvas, { attributes: true, attributeFilter: ['width', 'height', 'style'] });
    mutations?.observe(parent, { attributes: true, attributeFilter: ['style', 'class'] });
    const shell = frame.closest('.game-app');
    if (shell) mutations?.observe(shell, { attributes: true, attributeFilter: ['class'] });
    // Safari 9 and older TV engines have no ResizeObserver. Match legacy layout polling.
    const timer = resize ? null : view.setInterval(scheduleRefresh, 250);
    refresh();
    scheduleRefresh();
    function destroy() {
        active = false;
        events.destroy();
        resize?.disconnect();
        mutations?.disconnect();
        if (timer !== null) view.clearInterval(timer);
        if (pending !== null) view.cancelAnimationFrame(pending);
        pending = null;
    }
    return destroy;
}
