import './index.css';

export function LoadingSpinner({ id, active = true }: { id: string; active?: boolean }) {
    return (
        <span id={id} class="loading-spinner" role="status" aria-label="Loading" hidden={!active} />
    );
}
