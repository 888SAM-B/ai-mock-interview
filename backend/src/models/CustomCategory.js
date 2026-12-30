import mongoose from 'mongoose';

const customCategorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    key: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      minlength: [2, 'Category name must be at least 2 characters'],
      maxlength: [60, 'Category name must be at most 60 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [240, 'Description must be at most 240 characters'],
      default: '',
    },
    defaultCount: {
      type: Number,
      min: 1,
      max: 10,
      default: 2,
    },
  },
  {
    timestamps: true,
  }
);

customCategorySchema.index({ user: 1, key: 1 }, { unique: true });

export const CustomCategory = mongoose.model('CustomCategory', customCategorySchema);
