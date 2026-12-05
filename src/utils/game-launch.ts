import type { PlatformMode } from '../constants/platforms.ts';
import { PLATFORM_CHOICES } from '../constants/platforms.ts';
import { GRAPHICS_MODES } from '../constants/graphics.ts';
import type { GraphicsMode } from '../types/ui.ts';

export type GameIdentity = 'classic' | 'amiga' | 'atari-st' | 'vr';
export type LaunchPlatform = GraphicsMode | Exclude<GameIdentity, 'classic'>;
export function launchPlatformQuery(mode: string): string {
    return mode === 'cpc' ? 'amstrad-cpc' : mode;
}
export function readLaunchPlatform(search: string): LaunchPlatform | undefined {
    const requested = (new URLSearchParams(search).get('platform') || '').trim().toLowerCase();
    if (requested === 'amstrad-cpc') return 'cpc';
    if (requested === 'cpc') return undefined;
    const value = requested === 'zx-spectrum' ? 'retro' : requested;
    if (value === 'amiga' || value === 'atari-st' || value === 'vr') return value;
    return GRAPHICS_MODES.includes(value as GraphicsMode) ? (value as GraphicsMode) : undefined;
}
export function readGameIdentity(search: string): GameIdentity {
    const value = readLaunchPlatform(search);
    return value === 'amiga' || value === 'atari-st' || value === 'vr' ? value : 'classic';
}
// Game identity is separate from the current game's Graphics/Split choices.
export const LAUNCH_CHOICES: readonly {
    mode: PlatformMode | Exclude<GameIdentity, 'classic'>;
    query: string;
    name: string;
    image: string;
}[] = [
    ...PLATFORM_CHOICES.slice(0, -1),
    {
        mode: 'amiga',
        query: 'amiga',
        name: 'Amiga 500',
        image: './assets/images/amiga/loading.png',
    } as const,
    {
        mode: 'atari-st',
        query: 'atari-st',
        name: 'Atari ST',
        image: './assets/images/atari-st/loading.png',
    } as const,
    PLATFORM_CHOICES[PLATFORM_CHOICES.length - 1],
    {
        mode: 'split',
        query: 'split',
        name: 'Split',
        image: PLATFORM_CHOICES[0].image,
    } as const,
] as const;
