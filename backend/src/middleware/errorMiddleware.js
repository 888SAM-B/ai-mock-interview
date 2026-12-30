import multer from 'multer';
import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';

export const notFoundHandler = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'An unexpected server error occurred.';
  let details = err.details || null;
  let code = err.code || null;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = `Resume file exceeds the ${env.maxResumeSizeMb} MB limit.`;
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Unexpected upload field. Please upload the PDF under the "resume" field.';
    } else {
      message = err.message;
    }
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid identifier format for "${err.path}".`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    const fieldErrors = Object.values(err.errors).map((e) => e.message);
    message = fieldErrors[0] || 'Validation failed.';
    details = fieldErrors;
  } else if (err.code === 11000) {
    statusCode = 409;
    const dupField = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `A record with that ${dupField} already exists.`;
  }

  if (statusCode >= 500 && !err.isOperational && !env.isProd) {
    console.error('[ERROR]', err);
  } else if (statusCode >= 500) {
    console.error('[ERROR]', message);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(code ? { code } : {}),
    ...(details ? { details } : {}),
    ...(!env.isProd && statusCode >= 500 ? { stack: err.stack } : {}),
  });
};
