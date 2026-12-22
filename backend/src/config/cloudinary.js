import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';

dotenv.config();

const required = [
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET'
];

// Cloudinary supports CLOUDINARY_URL in the form:
// cloudinary://API_KEY:API_SECRET@CLOUD_NAME
const cloudinaryUrl = process.env.CLOUDINARY_URL;
let configuredByUrl = false;

if (cloudinaryUrl) {
  try {
    const parsed = new URL(cloudinaryUrl);
    const cloudName = parsed.hostname;
    const apiKey = decodeURIComponent(parsed.username);
    const apiSecret = decodeURIComponent(parsed.password);

    if (cloudName && apiKey && apiSecret) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
      configuredByUrl = true;
    }
  } catch (error) {
    console.warn(`[Cloudinary] Invalid CLOUDINARY_URL: ${error.message}`);
  }
}

if (!configuredByUrl && process.env.CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

const explicitlyConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (!configuredByUrl && !explicitlyConfigured) {
  console.warn('[Cloudinary] Not configured. Set CLOUDINARY_URL or the three explicit Cloudinary environment variables.');
}

export const assertCloudinaryConfigured = () => {
  const hasUrl = Boolean(process.env.CLOUDINARY_URL);
  const hasExplicit = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );

  if (!hasUrl && !hasExplicit) {
    throw new Error('Cloudinary is not configured. Add CLOUDINARY_URL or CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to backend/.env');
  }
};

export const getCloudinaryConfigStatus = () => ({
  configured: Boolean(process.env.CLOUDINARY_URL || (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)),
  cloudName: process.env.CLOUDINARY_CLOUD_NAME || null,
  usingUrl: Boolean(process.env.CLOUDINARY_URL)
});

export default cloudinary;
