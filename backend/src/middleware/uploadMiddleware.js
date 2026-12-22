import multer from 'multer';

const storage = multer.memoryStorage();

const imageMimeTypes = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp'
]);

const imageFilter = (req, file, cb) => {
  if (imageMimeTypes.has(file.mimetype)) return cb(null, true);
  return cb(new Error('Only JPEG, JPG, PNG, GIF, and WEBP images are allowed'));
};

const documentFilter = (req, file, cb) => {
  if (imageMimeTypes.has(file.mimetype) || file.mimetype === 'application/pdf') return cb(null, true);
  return cb(new Error('Only images and PDF documents are allowed'));
};

export const upload = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 10 * 1024 * 1024, files: 10 }
});

const documentUpload = multer({
  storage,
  fileFilter: documentFilter,
  limits: { fileSize: 15 * 1024 * 1024, files: 10 }
});

export const uploadMultiple = upload.array('images', 10);
export const uploadSingle = upload.single('image');

export const uploadAdminUserFiles = documentUpload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'aadhaarPhoto', maxCount: 1 },
  { name: 'panPhoto', maxCount: 1 },
  { name: 'licencePhoto', maxCount: 1 }
]);

export const uploadDeliveryDocuments = documentUpload.array('documents', 8);
