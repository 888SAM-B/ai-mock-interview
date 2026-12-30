import { ResumeAnalysis } from '../models/ResumeAnalysis.js';
import { InterviewSession } from '../models/InterviewSession.js';
import { Evaluation } from '../models/Evaluation.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getPerformanceRating } from '../services/scoringService.js';

export const getDashboardOverview = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [analyses, sessions, evaluations] = await Promise.all([
    ResumeAnalysis.find({ user: userId })
      .sort({ createdAt: -1 })
      .select('title companyName originalFileName analysis.matchScore createdAt')
      .lean(),
    InterviewSession.find({ user: userId })
      .sort({ createdAt: -1 })
      .select('title targetRole status totalQuestions answeredCount currentQuestionIndex overallScore performanceLabel createdAt completedAt lastSavedAt evaluationId')
      .lean(),
    Evaluation.find({ user: userId })
      .sort({ evaluatedAt: 1 })
      .populate('interviewSession', 'title targetRole')
      .select('overallScore performanceLabel categoryPerformance overallCriteriaAverages strengths weaknesses improvementAreas recommendations evaluatedAt interviewSession')
      .lean(),
  ]);

  const completedSessions = sessions.filter((s) => s.status === 'completed');
  const activeSession = sessions.find((s) => s.status === 'in_progress') || null;

  const avgResumeMatch = analyses.length
    ? Number(
        (
          analyses.reduce((sum, a) => sum + (a.analysis?.matchScore || 0), 0) /
          analyses.length
        ).toFixed(1)
      )
    : null;

  const avgInterviewScore = evaluations.length
    ? Number(
        (
          evaluations.reduce((sum, e) => sum + (e.overallScore || 0), 0) /
          evaluations.length
        ).toFixed(1)
      )
    : null;

  const bestInterviewScore = evaluations.length
    ? Math.max(...evaluations.map((e) => e.overallScore || 0))
    : null;

  // Aggregate category-wise scores across ALL evaluations (including dynamic custom categories)
  const categoryAgg = new Map();
  for (const ev of evaluations) {
    for (const cp of ev.categoryPerformance || []) {
      const existing = categoryAgg.get(cp.categoryKey) || {
        categoryKey: cp.categoryKey,
        categoryName: cp.categoryName,
        isCustomCategory: Boolean(cp.isCustomCategory),
        totalWeightedScore: 0,
        totalQuestions: 0,
        sessionCount: 0,
      };
      existing.totalWeightedScore += cp.averageScore * cp.questionCount;
      existing.totalQuestions += cp.questionCount;
      existing.sessionCount += 1;
      categoryAgg.set(cp.categoryKey, existing);
    }
  }

  const categorySummary = Array.from(categoryAgg.values())
    .map((c) => {
      const averageScore =
        c.totalQuestions > 0 ? Number((c.totalWeightedScore / c.totalQuestions).toFixed(1)) : 0;
      return {
        categoryKey: c.categoryKey,
        categoryName: c.categoryName,
        isCustomCategory: c.isCustomCategory,
        averageScore,
        rating: getPerformanceRating(averageScore),
        totalQuestions: c.totalQuestions,
        sessionCount: c.sessionCount,
      };
    })
    .sort((a, b) => b.averageScore - a.averageScore);

  const scoreTrend = evaluations.slice(-10).map((ev, index) => ({
    index: index + 1,
    sessionId: ev.interviewSession?._id || ev.interviewSession,
    title: ev.interviewSession?.title || `Interview ${index + 1}`,
    targetRole: ev.interviewSession?.targetRole || '',
    score: ev.overallScore,
    label: ev.performanceLabel,
    date: ev.evaluatedAt,
  }));

  let scoreDelta = null;
  if (evaluations.length >= 2) {
    const latest = evaluations[evaluations.length - 1].overallScore;
    const prev = evaluations[evaluations.length - 2].overallScore;
    scoreDelta = Number((latest - prev).toFixed(1));
  }

  res.json({
    success: true,
    data: {
      stats: {
        totalResumes: analyses.length,
        totalInterviews: sessions.length,
        completedInterviews: completedSessions.length,
        avgResumeMatch,
        avgInterviewScore,
        bestInterviewScore,
        scoreDelta,
      },
      activeSession,
      recentAnalyses: analyses.slice(0, 5),
      recentInterviews: sessions.slice(0, 6),
      scoreTrend,
      categorySummary,
      latestEvaluation: evaluations.length ? evaluations[evaluations.length - 1] : null,
    },
  });
});
