import { CustomCategory } from '../models/CustomCategory.js';
import { DEFAULT_INTERVIEW_CATEGORIES } from '../utils/constants.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertValidObjectId, slugifyCategoryKey } from '../utils/validators.js';

const RESERVED_KEYS = new Set(DEFAULT_INTERVIEW_CATEGORIES.map((c) => c.key));

export const listCategories = asyncHandler(async (req, res) => {
  const customCategories = await CustomCategory.find({ user: req.user._id })
    .sort({ createdAt: 1 })
    .lean();

  res.json({
    success: true,
    data: {
      defaults: DEFAULT_INTERVIEW_CATEGORIES,
      custom: customCategories.map((c) => ({
        _id: c._id,
        key: c.key,
        name: c.name,
        description: c.description,
        defaultCount: c.defaultCount,
        isCustom: true,
        isDefault: false,
        defaultEnabled: true,
      })),
    },
  });
});

export const createCustomCategory = asyncHandler(async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const description = String(req.body?.description || '').trim().slice(0, 240);
  const rawCount = Number(req.body?.defaultCount ?? 2);
  const defaultCount = Number.isInteger(rawCount)
    ? Math.min(10, Math.max(1, rawCount))
    : 2;

  if (name.length < 2 || name.length > 60) {
    throw new ApiError(400, 'Category name must be between 2 and 60 characters.');
  }

  const key = `custom_${slugifyCategoryKey(name)}`;
  if (!key || key === 'custom_') {
    throw new ApiError(400, 'Category name must contain letters or numbers.');
  }
  if (RESERVED_KEYS.has(slugifyCategoryKey(name))) {
    throw new ApiError(409, `"${name}" matches a built-in category. Choose a distinct name.`);
  }

  const existing = await CustomCategory.findOne({ user: req.user._id, key });
  if (existing) {
    throw new ApiError(409, `You already have a custom category named "${name}".`);
  }

  const category = await CustomCategory.create({
    user: req.user._id,
    key,
    name,
    description,
    defaultCount,
  });

  res.status(201).json({
    success: true,
    message: 'Custom category created.',
    data: {
      _id: category._id,
      key: category.key,
      name: category.name,
      description: category.description,
      defaultCount: category.defaultCount,
      isCustom: true,
      isDefault: false,
      defaultEnabled: true,
    },
  });
});

export const updateCustomCategory = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'custom category ID');

  const category = await CustomCategory.findOne({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!category) {
    throw new ApiError(404, 'Custom category not found.');
  }

  if (req.body?.name !== undefined) {
    const name = String(req.body.name || '').trim();
    if (name.length < 2 || name.length > 60) {
      throw new ApiError(400, 'Category name must be between 2 and 60 characters.');
    }
    const newKey = `custom_${slugifyCategoryKey(name)}`;
    if (RESERVED_KEYS.has(slugifyCategoryKey(name))) {
      throw new ApiError(409, `"${name}" matches a built-in category. Choose a distinct name.`);
    }
    if (newKey !== category.key) {
      const clash = await CustomCategory.findOne({
        user: req.user._id,
        key: newKey,
        _id: { $ne: category._id },
      });
      if (clash) {
        throw new ApiError(409, `You already have another category named "${name}".`);
      }
      category.key = newKey;
    }
    category.name = name;
  }

  if (req.body?.description !== undefined) {
    category.description = String(req.body.description || '').trim().slice(0, 240);
  }

  if (req.body?.defaultCount !== undefined) {
    const rawCount = Number(req.body.defaultCount);
    if (!Number.isInteger(rawCount) || rawCount < 1 || rawCount > 10) {
      throw new ApiError(400, 'Default question count must be an integer between 1 and 10.');
    }
    category.defaultCount = rawCount;
  }

  await category.save();

  res.json({
    success: true,
    message: 'Custom category updated.',
    data: {
      _id: category._id,
      key: category.key,
      name: category.name,
      description: category.description,
      defaultCount: category.defaultCount,
      isCustom: true,
      isDefault: false,
      defaultEnabled: true,
    },
  });
});

export const deleteCustomCategory = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'custom category ID');

  const deleted = await CustomCategory.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!deleted) {
    throw new ApiError(404, 'Custom category not found.');
  }

  res.json({
    success: true,
    message: 'Custom category deleted.',
  });
});
