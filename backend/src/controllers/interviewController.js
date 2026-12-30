import { ResumeAnalysis } from '../models/ResumeAnalysis.js';
import { InterviewSession } from '../models/InterviewSession.js';
import { Evaluation } from '../models/Evaluation.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertValidObjectId, validateInterviewConfig } from '../utils/validators.js';
import {
  evaluateInterviewWithGemini,
  generateInterviewQuestionsWithGemini,
} from '../services/geminiService.js';
import { calculateInterviewScores } from '../services/scoringService.js';

export const listInterviews = asyncHandler(async (req, res) => {
  const sessions = await InterviewSession.find({ user: req.user._id })
    .populate('resumeAnalysis', 'title companyName analysis.matchScore originalFileName')
    .select('-questions.expectedTopics')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    data: sessions,
  });
});

export const generateInterview = asyncHandler(async (req, res) => {
  const { resumeAnalysisId, categories, difficulty = 'mixed', title } = req.body || {};
  assertValidObjectId(resumeAnalysisId, 'resume analysis ID');

  const resumeRecord = await ResumeAnalysis.findOne({
    _id: resumeAnalysisId,
    user: req.user._id,
  })
    .select('+resumeText')
    .lean();

  if (!resumeRecord) {
    throw new ApiError(404, 'Selected resume analysis was not found.');
  }

  const validatedConfig = validateInterviewConfig(categories, difficulty);
  const sessionTitle =
    String(title || '').trim().slice(0, 140) ||
    `${resumeRecord.title} Mock Interview`;

  const session = await InterviewSession.create({
    user: req.user._id,
    resumeAnalysis: resumeRecord._id,
    title: sessionTitle,
    targetRole: resumeRecord.title,
    difficulty: validatedConfig.difficulty,
    status: 'generating',
    categories: validatedConfig.categories,
    totalQuestions: validatedConfig.totalQuestions,
    answeredCount: 0,
    currentQuestionIndex: 0,
    questions: [],
    startedAt: new Date(),
    lastSavedAt: new Date(),
  });

  try {
    const { data: questions, modelUsed } = await generateInterviewQuestionsWithGemini({
      resumeText: resumeRecord.resumeText,
      jobDescription: resumeRecord.jobDescription,
      analysis: resumeRecord.analysis,
      enabledCategories: validatedConfig.enabledCategories,
      difficulty: validatedConfig.difficulty,
      targetRole: resumeRecord.title,
    });

    session.questions = questions;
    session.totalQuestions = questions.length;
    session.status = 'in_progress';
    session.modelUsed = modelUsed;
    session.errorMessage = '';
    session.lastSavedAt = new Date();
    await session.save();

    res.status(201).json({
      success: true,
      message: `Generated ${questions.length} personalized interview questions.`,
      data: session,
    });
  } catch (err) {
    session.status = 'failed';
    session.errorMessage = err.message || 'Failed to generate interview questions.';
    await session.save();
    throw err;
  }
});

export const getInterviewById = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'interview session ID');

  const session = await InterviewSession.findOne({
    _id: req.params.id,
    user: req.user._id,
  })
    .populate('resumeAnalysis', 'title companyName originalFileName analysis.matchScore')
    .lean();

  if (!session) {
    throw new ApiError(404, 'Interview session not found.');
  }

  res.json({
    success: true,
    data: session,
  });
});

export const saveAnswer = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'interview session ID');
  const { questionId } = req.params;
  const answerText = String(req.body?.answerText ?? '');
  const submit = Boolean(req.body?.submit);
  const rawSource = String(req.body?.answerSource || 'text');
  const answerSource = ['text', 'voice', 'mixed'].includes(rawSource) ? rawSource : 'text';
  const timeSpentSeconds = Math.max(0, Math.min(36000, Number(req.body?.timeSpentSeconds) || 0));
  const currentQuestionIndex = req.body?.currentQuestionIndex;

  if (answerText.length > 10000) {
    throw new ApiError(400, 'Answer text cannot exceed 10,000 characters.');
  }

  const session = await InterviewSession.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!session) {
    throw new ApiError(404, 'Interview session not found.');
  }
  if (session.status !== 'in_progress') {
    throw new ApiError(400, `Cannot edit answers while session status is "${session.status}".`);
  }

  const question = session.questions.find((q) => q.questionId === questionId);
  if (!question) {
    throw new ApiError(404, 'Question not found in this interview session.');
  }

  const trimmed = answerText.trim();
  question.answerText = answerText;
  question.answerSource = answerSource;
  if (timeSpentSeconds > (question.timeSpentSeconds || 0)) {
    question.timeSpentSeconds = Math.round(timeSpentSeconds);
  }
  question.updatedAt = new Date();

  if (submit) {
    question.answered = trimmed.length > 0;
    question.submittedAt = trimmed.length > 0 ? new Date() : null;
  } else if (trimmed.length === 0 && question.answered) {
    question.answered = false;
    question.submittedAt = null;
  }

  session.answeredCount = session.questions.filter(
    (q) => q.answered && String(q.answerText || '').trim().length > 0
  ).length;

  if (
    Number.isInteger(currentQuestionIndex) &&
    currentQuestionIndex >= 0 &&
    currentQuestionIndex < session.questions.length
  ) {
    session.currentQuestionIndex = currentQuestionIndex;
  }

  session.lastSavedAt = new Date();
  await session.save();

  res.json({
    success: true,
    message: submit ? 'Answer saved.' : 'Draft saved.',
    data: {
      questionId: question.questionId,
      answered: question.answered,
      answerText: question.answerText,
      answerSource: question.answerSource,
      submittedAt: question.submittedAt,
      answeredCount: session.answeredCount,
      totalQuestions: session.totalQuestions,
      currentQuestionIndex: session.currentQuestionIndex,
      lastSavedAt: session.lastSavedAt,
    },
  });
});

export const updateProgress = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'interview session ID');
  const idx = Number(req.body?.currentQuestionIndex);

  const session = await InterviewSession.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!session) {
    throw new ApiError(404, 'Interview session not found.');
  }
  if (!Number.isInteger(idx) || idx < 0 || idx >= Math.max(1, session.questions.length)) {
    throw new ApiError(400, 'Invalid question index.');
  }

  session.currentQuestionIndex = idx;
  session.lastSavedAt = new Date();
  await session.save();

  res.json({
    success: true,
    data: { currentQuestionIndex: session.currentQuestionIndex },
  });
});

export const completeAndEvaluateInterview = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'interview session ID');

  const session = await InterviewSession.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!session) {
    throw new ApiError(404, 'Interview session not found.');
  }

  if (session.status === 'completed' && session.evaluationId) {
    const existingEval = await Evaluation.findOne({
      _id: session.evaluationId,
      user: req.user._id,
    }).lean();
    if (existingEval) {
      return res.json({
        success: true,
        message: 'Interview already evaluated.',
        data: { session, evaluation: existingEval },
      });
    }
  }

  if (session.questions.length === 0) {
    throw new ApiError(400, 'This interview has no generated questions to evaluate.');
  }

  // Promote any non-empty saved draft text to answered so user work is never lost on finish
  let dirty = false;
  for (const q of session.questions) {
    if (!q.answered && String(q.answerText || '').trim().length > 0) {
      q.answered = true;
      q.submittedAt = new Date();
      dirty = true;
    }
  }
  if (dirty) {
    session.answeredCount = session.questions.filter((q) => q.answered).length;
  }

  const resumeRecord = await ResumeAnalysis.findOne({
    _id: session.resumeAnalysis,
    user: req.user._id,
  })
    .select('jobDescription title')
    .lean();

  if (!resumeRecord) {
    throw new ApiError(404, 'Associated resume analysis was not found.');
  }

  const previousStatus = session.status;
  session.status = 'evaluating';
  session.errorMessage = '';
  await session.save();

  try {
    const { data: aiEvaluation, modelUsed } = await evaluateInterviewWithGemini({
      targetRole: session.targetRole || resumeRecord.title,
      jobDescription: resumeRecord.jobDescription,
      questions: session.questions.map((q) => (q.toObject ? q.toObject() : q)),
    });

    // Deterministic backend score calculation (never trusting Gemini's total)
    const deterministicScores = calculateInterviewScores(aiEvaluation.questionEvaluations);

    const evaluation = await Evaluation.findOneAndUpdate(
      { interviewSession: session._id, user: req.user._id },
      {
        user: req.user._id,
        interviewSession: session._id,
        resumeAnalysis: session.resumeAnalysis,
        questionEvaluations: deterministicScores.questionEvaluations,
        categoryPerformance: deterministicScores.categoryPerformance,
        overallScore: deterministicScores.overallScore,
        overallCriteriaAverages: deterministicScores.overallCriteriaAverages,
        performanceLabel: deterministicScores.performanceLabel,
        summary: aiEvaluation.summary,
        strengths: aiEvaluation.strengths,
        weaknesses: aiEvaluation.weaknesses,
        improvementAreas: aiEvaluation.improvementAreas,
        recommendations: aiEvaluation.recommendations,
        scoringMethod: 'deterministic_weighted_criteria_v1',
        modelUsed,
        evaluatedAt: new Date(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    session.status = 'completed';
    session.completedAt = new Date();
    session.lastSavedAt = new Date();
    session.evaluationId = evaluation._id;
    session.overallScore = deterministicScores.overallScore;
    session.performanceLabel = deterministicScores.performanceLabel;
    await session.save();

    res.json({
      success: true,
      message: 'Interview evaluated successfully.',
      data: {
        session,
        evaluation,
      },
    });
  } catch (err) {
    // Restore to in_progress so user can retry evaluation without losing answers
    session.status = previousStatus === 'completed' ? 'completed' : 'in_progress';
    session.errorMessage = err.message || 'Evaluation failed.';
    await session.save();
    throw err;
  }
});

export const getInterviewResults = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'interview session ID');

  const session = await InterviewSession.findOne({
    _id: req.params.id,
    user: req.user._id,
  })
    .populate('resumeAnalysis', 'title companyName originalFileName analysis.matchScore')
    .lean();

  if (!session) {
    throw new ApiError(404, 'Interview session not found.');
  }

  const evaluation = await Evaluation.findOne({
    interviewSession: session._id,
    user: req.user._id,
  }).lean();

  if (!evaluation) {
    throw new ApiError(404, 'Evaluation results are not yet available for this session.');
  }

  // Include previous completed interview for comparison
  const previousEvaluations = await Evaluation.find({
    user: req.user._id,
    interviewSession: { $ne: session._id },
  })
    .populate('interviewSession', 'title targetRole completedAt')
    .sort({ evaluatedAt: -1 })
    .limit(5)
    .select('overallScore performanceLabel categoryPerformance evaluatedAt interviewSession')
    .lean();

  res.json({
    success: true,
    data: {
      session,
      evaluation,
      previousEvaluations,
    },
  });
});

export const deleteInterview = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'interview session ID');

  const session = await InterviewSession.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!session) {
    throw new ApiError(404, 'Interview session not found.');
  }

  await Evaluation.deleteMany({ interviewSession: session._id, user: req.user._id });
  await session.deleteOne();

  res.json({
    success: true,
    message: 'Interview session deleted.',
  });
});
