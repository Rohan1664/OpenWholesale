import path from 'path';
import cloudinary, { assertCloudinaryConfigured } from '../config/cloudinary.js';
import { uploadImageToCloudinary } from './imageUploadService.js';

const uploadRawBuffer = (buffer, options = {}) => new Promise((resolve, reject) => {
  const stream = cloudinary.uploader.upload_stream(
    { resource_type: 'raw', overwrite: false, ...options },
    (error, result) => error ? reject(error) : resolve(result)
  );
  stream.end(buffer);
});

export const uploadDocumentToCloudinary = async (file, folder) => {
  if (!file?.buffer?.length) throw new Error('Document file is empty');
  if (file.mimetype?.startsWith('image/')) {
    const result = await uploadImageToCloudinary(file.buffer, folder);
    return {
      url: result.url,
      public_id: result.public_id,
      resourceType: 'image',
      mimeType: file.mimetype,
      originalName: file.originalname || 'image'
    };
  }

  if (file.mimetype !== 'application/pdf') throw new Error('Only images and PDF documents are allowed');
  assertCloudinaryConfigured();
  const ext = path.extname(file.originalname || '').toLowerCase() || '.pdf';
  const safeBase = path.basename(file.originalname || 'document', ext).replace(/[^a-z0-9_-]+/gi, '-').slice(0, 60) || 'document';
  const result = await uploadRawBuffer(file.buffer, {
    folder,
    public_id: `${safeBase}-${Date.now()}${ext}`
  });
  return {
    url: result.secure_url,
    public_id: result.public_id,
    resourceType: 'raw',
    mimeType: file.mimetype,
    originalName: file.originalname || `document${ext}`
  };
};

export const destroyStoredDocument = async (document) => {
  if (!document?.public_id) return;
  await cloudinary.uploader.destroy(document.public_id, {
    resource_type: document.resourceType === 'raw' ? 'raw' : 'image'
  });
};
