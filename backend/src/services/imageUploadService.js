import sharp from 'sharp';
import cloudinary, { assertCloudinaryConfigured } from '../config/cloudinary.js';

export const MAX_IMAGE_BYTES = 200 * 1024;

const DIMENSIONS = [1600, 1400, 1200, 1000, 900, 800, 700, 600, 500, 420, 360, 300, 240, 180, 144, 120];
const QUALITIES = [82, 76, 70, 64, 58, 52, 46, 40, 34, 30, 26, 22, 20];

const encodeWebp = async (inputBuffer, width, quality) => {
  return sharp(inputBuffer)
    .rotate()
    .resize({
      width,
      withoutEnlargement: true,
      fit: 'inside'
    })
    .webp({
      quality,
      effort: 6,
      smartSubsample: true
    })
    .toBuffer();
};

/**
 * Convert an uploaded image to WebP and keep the final payload <= 200 KB.
 * The original image is never stored locally after Multer receives it.
 */
export const compressImageTo200KB = async (inputBuffer) => {
  if (!Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    throw new Error('Invalid or empty image');
  }

  // A common fast path.
  for (const width of DIMENSIONS) {
    for (const quality of QUALITIES) {
      const buffer = await encodeWebp(inputBuffer, width, quality);
      if (buffer.length <= MAX_IMAGE_BYTES) {
        return buffer;
      }
    }
  }

  throw new Error('Image could not be compressed below 200 KB');
};

const uploadBuffer = (buffer, options) => new Promise((resolve, reject) => {
  const stream = cloudinary.uploader.upload_stream(
    {
      resource_type: 'image',
      format: 'webp',
      ...options
    },
    (error, result) => {
      if (error) return reject(error);
      return resolve(result);
    }
  );

  stream.end(buffer);
});

export const uploadImageToCloudinary = async (inputBuffer, folder) => {
  assertCloudinaryConfigured();

  const compressedBuffer = await compressImageTo200KB(inputBuffer);

  let result;
  try {
    result = await uploadBuffer(compressedBuffer, {
      folder,
      resource_type: 'image',
      overwrite: false
    });
  } catch (error) {
    const message = error?.message || 'Cloudinary upload failed';
    console.error(`[Cloudinary] Upload failed for ${folder}: ${message}`);
    throw new Error(`Cloudinary upload failed: ${message}`);
  }

  // Safety check: never accept an unexpectedly large upload.
  if (result.bytes > MAX_IMAGE_BYTES) {
    await cloudinary.uploader.destroy(result.public_id, { resource_type: 'image' });
    throw new Error('Cloudinary image exceeded the 200 KB limit');
  }

  console.log(`[Cloudinary] Uploaded ${folder}/${result.public_id} (${result.bytes} bytes)`);

  return {
    url: result.secure_url,
    public_id: result.public_id,
    bytes: result.bytes,
    width: result.width,
    height: result.height,
    format: result.format
  };
};
