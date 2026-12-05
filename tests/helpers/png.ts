import { createHash } from 'node:crypto';
import { decodePng } from '../../tools/graphics/png.mjs';

export function pngFingerprint(bytes: Buffer): {
    width: number;
    height: number;
    rgbaSha256: string;
} {
    const { width, height, rgba } = decodePng(bytes);
    return {
        width,
        height,
        rgbaSha256: createHash('sha256').update(rgba).digest('hex'),
    };
}
