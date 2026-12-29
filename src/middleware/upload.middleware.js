'use strict';

const path = require('path');
const multer = require('multer');

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.txt', '.csv', '.png', '.jpg', '.jpeg']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/csv',
  'image/png',
  'image/jpeg',
]);

/**
 * Checks leading file signature (magic bytes) so renamed executables cannot spoof
 * allowed medical report types.
 */
function hasValidFileSignature(buffer, ext) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return false;

  if (ext === '.pdf') {
    return buffer.slice(0, 5).toString('ascii') === '%PDF-';
  }
  if (ext === '.png') {
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    return buffer.length >= 8 && buffer.slice(0, 8).equals(sig);
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  // Plain text / CSV: ensure no NUL bytes (basic binary guard)
  if (ext === '.txt' || ext === '.csv') {
    return !buffer.slice(0, 2048).includes(0x00);
  }
  return false;
}

const storage = multer.memoryStorage();

const uploader = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = String(file.mimetype || '').toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(mime)) {
      const err = new Error(
        'Unsupported file type. Allowed formats: PDF, TXT, CSV, PNG, JPG, JPEG.'
      );
      err.statusCode = 400;
      return cb(err);
    }

    return cb(null, true);
  },
});

function handleReportUpload(req, res, next) {
  uploader.single('report')(req, res, (err) => {
    if (!err) {
      if (req.file) {
        const ext = path.extname(req.file.originalname || '').toLowerCase();
        if (!hasValidFileSignature(req.file.buffer, ext)) {
          return res.status(400).json({
            ok: false,
            error: 'File content does not match the selected file type.',
          });
        }
      }
      return next();
    }

    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        ok: false,
        error: 'File is too large. Maximum allowed size is 5 MB.',
      });
    }

    return res.status(err.statusCode || 400).json({
      ok: false,
      error: err.message || 'Invalid file upload.',
    });
  });
}

module.exports = {
  handleReportUpload,
  hasValidFileSignature,
  MAX_FILE_SIZE_BYTES,
};
