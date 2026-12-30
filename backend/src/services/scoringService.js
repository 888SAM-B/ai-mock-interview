// Deterministic backend scoring weights (sum = 1.0)
export const CRITERIA_WEIGHTS = {
  technicalCorrectness: 0.3,
  relevance: 0.2,
  depthOfUnderstanding: 0.2,
  problemSolving: 0.15,
  communicationClarity: 0.15,
};

const round1 = (value) => Number(value.toFixed(1));

export const getPerformanceRating = (score) => {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Strong';
  if (score >= 50) return 'Developing';
  return 'Needs Work';
};

/**
 * Computes a single question's 0-100 score deterministically from its 0-10 criteria scores.
 */
export const computeQuestionScore = (criteriaScores, wasAnswered = true) => {
  if (!wasAnswered) return 0;
  const weightedTenScale =
    (Number(criteriaScores.technicalCorrectness) || 0) * CRITERIA_WEIGHTS.technicalCorrectness +
    (Number(criteriaScores.relevance) || 0) * CRITERIA_WEIGHTS.relevance +
    (Number(criteriaScores.depthOfUnderstanding) || 0) * CRITERIA_WEIGHTS.depthOfUnderstanding +
    (Number(criteriaScores.problemSolving) || 0) * CRITERIA_WEIGHTS.problemSolving +
    (Number(criteriaScores.communicationClarity) || 0) * CRITERIA_WEIGHTS.communicationClarity;

  return Math.min(100, Math.max(0, Math.round(weightedTenScale * 10)));
};

const computeCriteriaAverages = (items) => {
  if (!items.length) {
    return {
      technicalCorrectness: 0,
      relevance: 0,
      depthOfUnderstanding: 0,
      problemSolving: 0,
      communicationClarity: 0,
    };
  }
  const keys = Object.keys(CRITERIA_WEIGHTS);
  const averages = {};
  for (const key of keys) {
    const sum = items.reduce((acc, item) => acc + (Number(item.criteriaScores?.[key]) || 0), 0);
    averages[key] = round1(sum / items.length);
  }
  return averages;
};

/**
 * Takes validated per-question evaluations (with criteriaScores) and deterministically computes:
 *  - individual question scores (0-100)
 *  - dynamic category-wise performance (supports predefined + custom categories)
 *  - overall criteria averages
 *  - overall interview score (0-100)
 *  - performance label
 */
export const calculateInterviewScores = (rawQuestionEvaluations) => {
  const scoredQuestions = rawQuestionEvaluations.map((q) => {
    const score = computeQuestionScore(q.criteriaScores, q.wasAnswered);
    return {
      ...q,
      score,
    };
  });

  // Group dynamically by categoryKey to handle arbitrary custom categories seamlessly
  const categoryBuckets = new Map();
  for (const q of scoredQuestions) {
    if (!categoryBuckets.has(q.categoryKey)) {
      categoryBuckets.set(q.categoryKey, {
        categoryKey: q.categoryKey,
        categoryName: q.categoryName,
        isCustomCategory: Boolean(q.isCustomCategory),
        items: [],
      });
    }
    categoryBuckets.get(q.categoryKey).items.push(q);
  }

  const categoryPerformance = [];
  for (const bucket of categoryBuckets.values()) {
    const questionCount = bucket.items.length;
    const answeredCount = bucket.items.filter((i) => i.wasAnswered).length;
    const totalScore = bucket.items.reduce((sum, i) => sum + i.score, 0);
    const averageScore = questionCount > 0 ? round1(totalScore / questionCount) : 0;

    categoryPerformance.push({
      categoryKey: bucket.categoryKey,
      categoryName: bucket.categoryName,
      isCustomCategory: bucket.isCustomCategory,
      questionCount,
      answeredCount,
      averageScore,
      rating: getPerformanceRating(averageScore),
      criteriaAverages: computeCriteriaAverages(bucket.items),
    });
  }

  const totalQuestionCount = scoredQuestions.length;
  const overallScore =
    totalQuestionCount > 0
      ? round1(scoredQuestions.reduce((sum, q) => sum + q.score, 0) / totalQuestionCount)
      : 0;

  const overallCriteriaAverages = computeCriteriaAverages(scoredQuestions);
  const performanceLabel = getPerformanceRating(overallScore);

  return {
    questionEvaluations: scoredQuestions,
    categoryPerformance,
    overallScore,
    overallCriteriaAverages,
    performanceLabel,
  };
};
