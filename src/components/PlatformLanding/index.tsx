import { useLayoutEffect } from 'preact/hooks';
import { createLanding } from '../../controllers/landing.ts';
import { FullscreenButton } from '../FullscreenButton/index.tsx';
import { PlatformPicker } from '../PlatformPicker/index.tsx';
import type { LaunchPlatform } from '../../utils/game-launch.ts';

export function PlatformLanding({
    preferred,
    launchMode,
    onChoose,
    onMount,
}: {
    preferred: string;
    launchMode?: LaunchPlatform;
    onChoose: (mode: string) => void;
    onMount?: () => void | (() => void);
}) {
    useLayoutEffect(() => {
        const disposeLayout = onMount?.();
        const dispose = createLanding({ document, window, preferred, launchMode, onChoose });
        return () => {
            dispose();
            if (typeof disposeLayout === 'function') disposeLayout();
        };
    }, [preferred, launchMode, onChoose, onMount]);
    return (
        <main class="game-app game-app_selecting">
            <FullscreenButton />
            <PlatformPicker />
        </main>
    );
}
