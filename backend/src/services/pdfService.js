import fs from 'fs/promises';
import { createRequire } from 'module';
import { ApiError } from '../utils/ApiError.js';

const require = createRequire(import.meta.url);
// Import lib directly to bypass pdf-parse/index.js debug self-test in Node ESM
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

export const safeUnlink = async (filePath) => {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.warn(`Failed to delete temp file ${filePath}:`, err.message);
    }
  }
};

export const extractTextFromPdfFile = async (filePath) => {
  let buffer;
  try {
    buffer = await fs.readFile(filePath);
  } catch {
    throw new ApiError(400, 'Unable to read uploaded resume file.');
  }

  // Validate PDF magic header bytes (%PDF-)
  const header = buffer.subarray(0, 5).toString('ascii');
  if (header !== '%PDF-') {
    throw new ApiError(400, 'Uploaded file is not a valid PDF document.');
  }

  let parsed;
  try {
    parsed = await pdfParse(buffer);
  } catch (err) {
    console.error('pdf-parse error:', err.message);
    throw new ApiError(
      400,
      'Could not extract text from this PDF. It may be corrupted or password-protected.'
    );
  }

  const cleanedText = String(parsed?.text || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (cleanedText.length < 50) {
    throw new ApiError(
      400,
      'Very little readable text was found in this PDF. Please upload a text-based PDF resume (not a scanned image).'
    );
  }

  return {
    text: cleanedText,
    pageCount: Number(parsed?.numpages) || 1,
  };
};
