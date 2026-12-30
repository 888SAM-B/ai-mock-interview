import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOAD_DIR = path.resolve(__dirname, '../../uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, _file, cb) => {
    const uniqueName = `${crypto.randomUUID()}.pdf`;
    cb(null, uniqueName);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isPdfMime = file.mimetype === 'application/pdf';
  if (ext !== '.pdf' || !isPdfMime) {
    return cb(new ApiError(400, 'Only PDF resume files (.pdf) are allowed.'));
  }
  cb(null, true);
};

export const uploadResumePdf = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: env.maxResumeSizeMb * 1024 * 1024,
    files: 1,
  },
}).single('resume');
