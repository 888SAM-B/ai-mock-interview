import mongoose from 'mongoose';

const resumeAnalysisResultSchema = new mongoose.Schema(
  {
    matchScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    summary: {
      type: String,
      required: true,
    },
    matchedSkills: {
      type: [String],
      default: [],
    },
    skillGaps: {
      type: [String],
      default: [],
    },
    strengths: {
      type: [String],
      default: [],
    },
    recommendations: {
      type: [String],
      default: [],
    },
    experienceAlignment: {
      type: String,
      default: '',
    },
    atsFeedback: {
      type: [String],
      default: [],
    },
    suggestedFocusAreas: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const resumeAnalysisSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    companyName: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    originalFileName: {
      type: String,
      required: true,
    },
    storedFileName: {
      type: String,
      required: true,
      select: false,
    },
    fileMimeType: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    pageCount: {
      type: Number,
      default: 0,
    },
    resumeText: {
      type: String,
      required: true,
      select: false,
    },
    resumeTextPreview: {
      type: String,
      default: '',
    },
    jobDescription: {
      type: String,
      required: true,
    },
    analysis: {
      type: resumeAnalysisResultSchema,
      required: true,
    },
    modelUsed: {
      type: String,
      default: '',
    },
    analyzedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

resumeAnalysisSchema.index({ user: 1, createdAt: -1 });

export const ResumeAnalysis = mongoose.model('ResumeAnalysis', resumeAnalysisSchema);
