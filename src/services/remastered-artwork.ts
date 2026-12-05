import type { RemasteredArtwork } from '../types/graphics.ts';
import { versionAssetUrl } from './asset-url.ts';

function load(document: Document, name: string, width: number, height: number, folder = 'art') {
    return new Promise<HTMLImageElement | null>((resolve) => {
        const image = document.createElement('img');
        function complete() {
            image.onload = image.onerror = null;
            resolve(image.naturalWidth === width && image.naturalHeight === height ? image : null);
        }
        image.onload = image.onerror = complete;
        image.src = versionAssetUrl(`./assets/images/remastered/${folder}/${name}`);
    });
}

/** Restore lossless transparency around optional JPEG bodies once, before publication. */
async function loadSolarArtwork(document: Document, name: string) {
    const [color, mask] = await Promise.all([
        load(document, `${name}.jpg`, 1254, 1254),
        load(document, `${name}-alpha.png`, 1254, 1254),
    ]);
    if (!color || !mask) return null;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1254;
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.drawImage(color, 0, 0);
    context.globalCompositeOperation = 'destination-in';
    context.drawImage(mask, 0, 0);
    context.globalCompositeOperation = 'source-over';
    return canvas;
}

/** One complete sprite set; a missing atlas cannot become another visual style. */
export async function loadRemasteredArtwork(document: Document): Promise<RemasteredArtwork | null> {
    const [objects, hero, enemies, operations, title] = await Promise.all([
        load(document, 'objects.png', 1536, 1536),
        load(document, 'hero.png', 1536, 2048),
        load(document, 'enemies.png', 640, 64),
        load(document, 'operations.png', 768, 512),
        load(document, 'banner.jpg', 640, 480, 'previews'),
    ]);
    return objects && hero && enemies && operations
        ? { objects, hero, enemies, operations, title: title ?? undefined }
        : null;
}

/** Optional scenery is independent of required sprite readiness. */
export async function loadRemasteredSpaceArtwork(
    document: Document,
    sprites: RemasteredArtwork,
    onUpdate?: (data: RemasteredArtwork) => void,
): Promise<RemasteredArtwork | null> {
    let latest = sprites;
    let loaded = false;
    async function page(
        key: 'space' | 'spaceExtra' | 'spacePlanets' | 'spacePhenomena' | 'solarSystem' | 'moon',
        name: string,
        height: number,
        width = 1536,
    ) {
        const image =
            key === 'solarSystem' || key === 'moon'
                ? await loadSolarArtwork(document, name)
                : await load(document, name, width, height);
        if (!image) return;
        latest = { ...latest, [key]: image };
        loaded = true;
        onUpdate?.(latest);
    }
    await Promise.all([
        page('space', 'space.jpg', 3168),
        page('spaceExtra', 'space-extra.jpg', 2640),
        page('spacePlanets', 'space-planets.jpg', 2640),
        page('spacePhenomena', 'space-phenomena.jpg', 3168),
        page('solarSystem', 'solar-system', 1254, 1254),
        page('moon', 'moon', 1254, 1254),
    ]);
    return loaded ? latest : null;
}
