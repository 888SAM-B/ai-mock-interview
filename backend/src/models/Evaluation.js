import mongoose from 'mongoose';

const criteriaScoresSchema = new mongoose.Schema(
  {
    technicalCorrectness: { type: Number, required: true, min: 0, max: 10 },
    relevance: { type: Number, required: true, min: 0, max: 10 },
    depthOfUnderstanding: { type: Number, required: true, min: 0, max: 10 },
    problemSolving: { type: Number, required: true, min: 0, max: 10 },
    communicationClarity: { type: Number, required: true, min: 0, max: 10 },
  },
  { _id: false }
);

const questionEvaluationSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    order: { type: Number, required: true },
    categoryKey: { type: String, required: true },
    categoryName: { type: String, required: true },
    isCustomCategory: { type: Boolean, default: false },
    difficulty: { type: String, default: 'medium' },
    prompt: { type: String, required: true },
    answerText: { type: String, default: '' },
    wasAnswered: { type: Boolean, default: false },
    criteriaScores: { type: criteriaScoresSchema, required: true },
    score: { type: Number, required: true, min: 0, max: 100 },
    positiveAspects: { type: [String], default: [] },
    missingConcepts: { type: [String], default: [] },
    incorrectConcepts: { type: [String], default: [] },
    constructiveFeedback: { type: String, default: '' },
    improvementSuggestions: { type: [String], default: [] },
    strongerAnswerGuidance: { type: String, default: '' },
  },
  { _id: false }
);

const categoryPerformanceSchema = new mongoose.Schema(
  {
    categoryKey: { type: String, required: true },
    categoryName: { type: String, required: true },
    isCustomCategory: { type: Boolean, default: false },
    questionCount: { type: Number, required: true },
    answeredCount: { type: Number, required: true },
    averageScore: { type: Number, required: true, min: 0, max: 100 },
    rating: { type: String, required: true },
    criteriaAverages: { type: criteriaScoresSchema, required: true },
  },
  { _id: false }
);

const evaluationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    interviewSession: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InterviewSession',
      required: true,
      unique: true,
      index: true,
    },
    resumeAnalysis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ResumeAnalysis',
      required: true,
    },
    questionEvaluations: {
      type: [questionEvaluationSchema],
      default: [],
    },
    categoryPerformance: {
      type: [categoryPerformanceSchema],
      default: [],
    },
    overallScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    overallCriteriaAverages: {
      type: criteriaScoresSchema,
      required: true,
    },
    performanceLabel: {
      type: String,
      required: true,
    },
    summary: {
      type: String,
      default: '',
    },
    strengths: {
      type: [String],
      default: [],
    },
    weaknesses: {
      type: [String],
      default: [],
    },
    improvementAreas: {
      type: [String],
      default: [],
    },
    recommendations: {
      type: [String],
      default: [],
    },
    scoringMethod: {
      type: String,
      default: 'deterministic_weighted_criteria_v1',
    },
    modelUsed: {
      type: String,
      default: '',
    },
    evaluatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

evaluationSchema.index({ user: 1, evaluatedAt: -1 });

export const Evaluation = mongoose.model('Evaluation', evaluationSchema);
