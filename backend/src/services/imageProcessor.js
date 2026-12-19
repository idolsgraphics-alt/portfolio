import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';
import { ApiError } from '../utils/ApiError.js';

export const ALLOWED_INPUT_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const MAX_INPUT_PIXELS = 25_000_000;
const MAX_DIMENSION = 8000;

/**
 * Verifies magic bytes, protects against decompression bombs, strips metadata,
 * and normalizes uploaded images to WebP.
 */
export async function sanitizeAndOptimizeImage(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw ApiError.badRequest('Choose an image to upload.');
  }

  const detected = await fileTypeFromBuffer(buffer);
  if (!detected || !ALLOWED_INPUT_MIMES.has(detected.mime)) {
    throw ApiError.badRequest('Only JPG, PNG, WEBP, and GIF images are supported.');
  }

  try {
    const pipeline = sharp(buffer, {
      limitInputPixels: MAX_INPUT_PIXELS,
      animated: detected.mime === 'image/gif' || detected.mime === 'image/webp',
      failOn: 'error',
    });

    const metadata = await pipeline.metadata();
    const width = metadata.width || 0;
    const height = metadata.height || 0;

    if (width < 1 || height < 1 || width > MAX_DIMENSION || height > MAX_DIMENSION) {
      throw ApiError.badRequest(`Image dimensions must be between 1x1 and ${MAX_DIMENSION}x${MAX_DIMENSION} pixels.`);
    }

    // Re-encode without .withMetadata() to strip EXIF/IPTC/XMP metadata
    const sanitizedBuffer = await pipeline
      .rotate()
      .webp({ quality: 86, effort: 4 })
      .toBuffer();

    return {
      buffer: sanitizedBuffer,
      mimeType: 'image/webp',
      ext: 'webp',
      width,
      height,
    };
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    throw ApiError.badRequest('The uploaded file is corrupted or exceeds safe image dimension limits.');
  }
}
