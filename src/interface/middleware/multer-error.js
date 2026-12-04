const multer = require('multer');

function multerError(error, req, res, next) {
  if (!(error instanceof multer.MulterError)) {
    return next(error);
  }

  if (error.code === 'LIMIT_FILE_SIZE') {
    error.message = 'Ukuran gambar maksimal 5 MB';
    error.statusCode = 400;
  } else if (error.code === 'LIMIT_FILE_COUNT') {
    error.message = 'Maksimal 1 gambar produk';
    error.statusCode = 400;
  } else if (error.code === 'LIMIT_UNEXPECTED_FILE') {
    error.message = 'Field upload gambar tidak valid';
    error.statusCode = 400;
  }

  next(error);
}

module.exports = multerError;