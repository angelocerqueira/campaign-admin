import multer from 'multer';
import { env } from '../env.js';
import { fileTooLarge, invalidMime } from '../lib/errors.js';

export const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      return cb(invalidMime(file.mimetype));
    }
    cb(null, true);
  },
}).single('file');

export const handleMulterError = (err: unknown) => {
  if (err && typeof err === 'object' && 'code' in err) {
    const code = (err as { code: string }).code;
    if (code === 'LIMIT_FILE_SIZE') {
      return fileTooLarge(Math.floor(env.MAX_UPLOAD_BYTES / (1024 * 1024)));
    }
  }
  return err;
};
