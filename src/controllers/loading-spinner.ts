/** Capture one mounted spinner so late cleanup cannot hide a replacement app's spinner. */
export function createLoadingSpinner(element: HTMLElement | null) {
    let disposed = false;
    return {
        setBusy(busy: boolean) {
            if (!disposed && element) element.hidden = !busy;
        },
        destroy() {
            if (element) element.hidden = true;
            disposed = true;
        },
    };
}
