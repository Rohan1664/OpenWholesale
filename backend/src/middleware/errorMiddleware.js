import multer from 'multer';

export const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`)
  res.status(404)
  next(error)
}

export const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500
  let message = err.message || 'Server Error'

  if (err instanceof multer.MulterError) {
    statusCode = 400
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Image file is too large. Maximum original upload size is 10 MB; it will be compressed to 200 KB before Cloudinary upload.'
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'Too many images selected. Maximum 10 images are allowed.'
    }
  }

  if (statusCode >= 500) {
    console.error(`${req.method} ${req.originalUrl} -> ${statusCode}: ${message}`)
    if (process.env.NODE_ENV === 'development' && err.stack) {
      console.error(err.stack)
    }
  } else {
    console.warn(`${req.method} ${req.originalUrl} -> ${statusCode}: ${message}`)
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' ? { stack: err.stack } : {})
  })
}
