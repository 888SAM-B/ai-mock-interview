import mongoose from 'mongoose';
import { ApiError } from './ApiError.js';
import {
  ALLOWED_DIFFICULTIES,
  MAX_QUESTIONS_PER_CATEGORY,
  MAX_TOTAL_QUESTIONS,
  MIN_TOTAL_QUESTIONS,
} from './constants.js';

export const assertValidObjectId = (id, label = 'resource ID') => {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label}.`);
  }
};

export const slugifyCategoryKey = (name = '') => {
  return String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
};

export const validateEmail = (email) => {
  const cleaned = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
    throw new ApiError(400, 'Please enter a valid email address.');
  }
  return cleaned;
};

export const validatePassword = (password) => {
  const raw = String(password || '');
  if (raw.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters long.');
  }
  if (!/[A-Za-z]/.test(raw) || !/\d/.test(raw)) {
    throw new ApiError(400, 'Password must include at least one letter and one number.');
  }
  return raw;
};

export const validateInterviewConfig = (categoriesInput, difficultyInput) => {
  if (!Array.isArray(categoriesInput) || categoriesInput.length === 0) {
    throw new ApiError(400, 'At least one interview category must be provided.');
  }

  const normalizedDifficulty = ['mixed', ...ALLOWED_DIFFICULTIES].includes(difficultyInput)
    ? difficultyInput
    : 'mixed';

  const seenKeys = new Set();
  const normalizedCategories = [];
  let totalQuestions = 0;

  for (const raw of categoriesInput) {
    const key = slugifyCategoryKey(raw?.key || raw?.name);
    const name = String(raw?.name || '').trim();
    const description = String(raw?.description || '').trim().slice(0, 240);
    const enabled = Boolean(raw?.enabled);
    const isCustom = Boolean(raw?.isCustom);
    const rawCount = Number(raw?.questionCount ?? 0);
    const questionCount = Number.isInteger(rawCount) ? rawCount : Math.floor(rawCount);

    if (!key || !name || name.length < 2) {
      throw new ApiError(400, 'Each category must have a valid name (at least 2 characters).');
    }
    if (seenKeys.has(key)) {
      throw new ApiError(400, `Duplicate category detected: "${name}".`);
    }
    seenKeys.add(key);

    if (enabled) {
      if (questionCount < 1 || questionCount > MAX_QUESTIONS_PER_CATEGORY) {
        throw new ApiError(
          400,
          `Category "${name}" must have between 1 and ${MAX_QUESTIONS_PER_CATEGORY} questions when enabled.`
        );
      }
      totalQuestions += questionCount;
    }

    normalizedCategories.push({
      key,
      name,
      description,
      isCustom,
      enabled,
      questionCount: enabled ? questionCount : 0,
    });
  }

  const enabledCategories = normalizedCategories.filter((c) => c.enabled);
  if (enabledCategories.length === 0) {
    throw new ApiError(400, 'Enable at least one category to start an interview.');
  }
  if (totalQuestions < MIN_TOTAL_QUESTIONS || totalQuestions > MAX_TOTAL_QUESTIONS) {
    throw new ApiError(
      400,
      `Total question count must be between ${MIN_TOTAL_QUESTIONS} and ${MAX_TOTAL_QUESTIONS}.`
    );
  }

  return {
    categories: normalizedCategories,
    enabledCategories,
    totalQuestions,
    difficulty: normalizedDifficulty,
  };
};
