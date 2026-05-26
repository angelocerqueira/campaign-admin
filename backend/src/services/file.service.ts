import { promises as fs } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { invalidMime } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

const UPLOAD_DIR = path.resolve('uploads');
const PDF_MAGIC = Buffer.from([0x25, 0x50, 0x44, 0x46]); // %PDF

export const ensureUploadDir = async () => {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
};

export const validatePdf = (buffer: Buffer, mimetype: string) => {
  if (mimetype !== 'application/pdf') throw invalidMime(mimetype);
  if (buffer.length < 4 || !buffer.subarray(0, 4).equals(PDF_MAGIC)) {
    throw invalidMime('content-mismatch');
  }
};

export const savePdf = async (buffer: Buffer): Promise<string> => {
  await ensureUploadDir();
  const filename = `${crypto.randomUUID()}.pdf`;
  const fullPath = path.join(UPLOAD_DIR, filename);
  await fs.writeFile(fullPath, buffer);
  return `/files/${filename}`;
};

export const deletePdfByUrl = async (url: string | null): Promise<void> => {
  if (!url) return;
  if (!url.startsWith('/files/')) return;
  const filename = url.replace('/files/', '');
  const fullPath = path.join(UPLOAD_DIR, filename);
  try {
    await fs.unlink(fullPath);
  } catch (e) {
    logger.warn({ err: e, fullPath }, 'failed to delete previous file (may not exist)');
  }
};
