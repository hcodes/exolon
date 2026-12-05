import type { createRenderer } from '../view/renderer.ts';
import type { loadGameResources } from '../services/resources.ts';
import type {
    NativeGraphics,
    CpcGraphics,
    SharpGraphics,
    RemasteredArtwork,
} from '../types/graphics.ts';
import { OPTIONAL_GRAPHICS } from '../constants/graphics.ts';

type Loaders = Awaited<ReturnType<typeof loadGameResources>>['optional'];
type OptionalMode = keyof Loaders;
interface OptionalGraphicsOptions {
    renderer: Pick<
        ReturnType<typeof createRenderer>,
        'setC64Graphics' | 'setCpcGraphics' | 'setSharpGraphics'
    >;
    loaders: Loaders;
    isDisposed(): boolean;
    onUnavailable(mode: OptionalMode): void;
    artwork?: {
        load(): Promise<RemasteredArtwork | null>;
        enhance?(
            data: RemasteredArtwork,
            onUpdate: (data: RemasteredArtwork) => void,
        ): Promise<RemasteredArtwork | null>;
        install(data: RemasteredArtwork): void;
    };
}

export function createOptionalGraphicsInstaller({
    renderer,
    loaders,
    isDisposed,
    onUnavailable,
    artwork,
}: OptionalGraphicsOptions) {
    const installations = new Map<string, Promise<void>>();
    async function enhanceArtwork(data: RemasteredArtwork) {
        let streamed = false;
        function onUpdate(update: RemasteredArtwork) {
            streamed = true;
            if (!isDisposed()) artwork!.install(update);
        }
        try {
            const enhanced = await artwork!.enhance!(data, onUpdate);
            if (!streamed && !isDisposed() && enhanced) artwork!.install(enhanced);
        } catch {
            // Optional scenery cannot revoke readiness or report a launch error.
        }
    }
    async function installArtwork() {
        try {
            const data = await artwork!.load();
            if (isDisposed()) return;
            if (!data) throw new Error('Incomplete Remastered atlas set.');
            artwork!.install(data);
            if (artwork!.enhance) void enhanceArtwork(data);
        } catch {
            if (!isDisposed())
                throw new Error('Could not load Remastered artwork. Reload to try again.');
        }
    }
    async function installBank(key: OptionalMode) {
        const data = await loaders[key]();
        if (isDisposed()) return;
        let installed = false;
        try {
            installed =
                key === 'c64'
                    ? renderer.setC64Graphics(data as NativeGraphics | undefined)
                    : key === 'cpc'
                      ? renderer.setCpcGraphics(data as CpcGraphics | undefined)
                      : renderer.setSharpGraphics(data as SharpGraphics | undefined);
        } catch {
            // Malformed optional data keeps the available fallback artwork.
        }
        if (!installed) onUnavailable(key);
    }
    function loadMode(mode: string) {
        if (mode === 'remastered' && artwork) {
            let loading = installations.get(mode);
            if (!loading) {
                loading = installArtwork();
                installations.set(mode, loading);
            }
            // Remastered has one sprite set. Keep the current view until it is
            // complete, and report failures instead of substituting another style.
            return loading;
        }
        const entry = OPTIONAL_GRAPHICS.find(([value]) => value === mode);
        if (!entry) return;
        const [key] = entry;
        let loading = installations.get(key);
        if (!loading) {
            loading = installBank(key);
            installations.set(key, loading);
        }
        return loading;
    }
    async function ensureGraphics(modes: readonly string[]) {
        await Promise.all(modes.map(loadMode));
    }
    return ensureGraphics;
}
