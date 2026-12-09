import multer from 'multer';
import path from 'path';

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
    files: 6,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_MIME.includes(file.mimetype) || !['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
      return cb(new Error('Only JPG, PNG, and WEBP image files are permitted.'));
    }
    cb(null, true);
  },
});
