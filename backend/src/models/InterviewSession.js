import mongoose from 'mongoose';
import { ALLOWED_DIFFICULTIES, INTERVIEW_STATUSES } from '../utils/constants.js';

const sessionCategoryConfigSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    isCustom: { type: Boolean, default: false },
    enabled: { type: Boolean, default: true },
    questionCount: { type: Number, required: true, min: 0, max: 10 },
  },
  { _id: false }
);

const questionItemSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    order: { type: Number, required: true },
    categoryKey: { type: String, required: true },
    categoryName: { type: String, required: true },
    isCustomCategory: { type: Boolean, default: false },
    difficulty: {
      type: String,
      enum: ALLOWED_DIFFICULTIES,
      default: 'medium',
    },
    prompt: { type: String, required: true },
    intent: { type: String, default: '' },
    expectedTopics: { type: [String], default: [] },
    answerText: { type: String, default: '' },
    answerSource: {
      type: String,
      enum: ['text', 'voice', 'mixed'],
      default: 'text',
    },
    timeSpentSeconds: { type: Number, default: 0, min: 0 },
    answered: { type: Boolean, default: false },
    submittedAt: { type: Date, default: null },
    updatedAt: { type: Date, default: null },
  },
  { _id: false }
);

const interviewSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    resumeAnalysis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ResumeAnalysis',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    targetRole: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    difficulty: {
      type: String,
      enum: ['mixed', ...ALLOWED_DIFFICULTIES],
      default: 'mixed',
    },
    status: {
      type: String,
      enum: INTERVIEW_STATUSES,
      default: 'configured',
      index: true,
    },
    categories: {
      type: [sessionCategoryConfigSchema],
      required: true,
    },
    totalQuestions: {
      type: Number,
      required: true,
      min: 1,
      max: 25,
    },
    answeredCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    currentQuestionIndex: {
      type: Number,
      default: 0,
      min: 0,
    },
    questions: {
      type: [questionItemSchema],
      default: [],
    },
    evaluationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Evaluation',
      default: null,
    },
    overallScore: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    performanceLabel: {
      type: String,
      default: '',
    },
    modelUsed: {
      type: String,
      default: '',
    },
    errorMessage: {
      type: String,
      default: '',
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    lastSavedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

interviewSessionSchema.index({ user: 1, createdAt: -1 });

export const InterviewSession = mongoose.model('InterviewSession', interviewSessionSchema);
