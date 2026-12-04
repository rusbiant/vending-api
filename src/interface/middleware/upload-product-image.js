const multer = require('multer');

const uploadProductImage = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024, // Maksimal 5 MB
    files: 1,
  },

  fileFilter: (req, file, callback) => {
    const allowedMimeTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!allowedMimeTypes.includes(file.mimetype)) {
      const error = new Error(
        'Format gambar harus JPEG, PNG, atau WebP'
      );

      error.statusCode = 400;

      return callback(error);
    }

    callback(null, true);
  },
});

module.exports = uploadProductImage;