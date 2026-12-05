import { useLayoutEffect, useRef } from 'preact/hooks';
import { createGameViewportFrame } from '../../controllers/game-viewport-frame.ts';
import './index.css';

export function GameViewportFrame() {
    const element = useRef<HTMLSpanElement>(null);
    useLayoutEffect(() => {
        if (element.current) return createGameViewportFrame(element.current);
    }, []);
    return <span ref={element} class="game-viewport-frame" aria-hidden="true" hidden />;
}
