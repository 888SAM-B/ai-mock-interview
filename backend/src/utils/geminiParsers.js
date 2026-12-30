import crypto from 'crypto';
import { ALLOWED_DIFFICULTIES } from './constants.js';

const toCleanString = (val, fallback = '') => {
  if (typeof val !== 'string') return fallback;
  return val.trim();
};

const toCleanStringArray = (val, maxItems = 15) => {
  if (!Array.isArray(val)) return [];
  const seen = new Set();
  const out = [];
  for (const item of val) {
    const str = toCleanString(typeof item === 'string' ? item : String(item ?? ''));
    if (!str) continue;
    const norm = str.toLowerCase();
    if (seen.has(norm)) continue;
    seen.add(norm);
    out.push(str);
    if (out.length >= maxItems) break;
  }
  return out;
};

const clampNumber = (val, min, max, fallback = min) => {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
};

export const extractJsonFromText = (rawText) => {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Gemini returned an empty response.');
  }

  const trimmed = rawText.trim();
  // Try direct parse first
  try {
    return JSON.parse(trimmed);
  } catch {
    // Strip markdown code fences if present
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch && fenceMatch[1]) {
      return JSON.parse(fenceMatch[1].trim());
    }
    // Extract outermost JSON object
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Gemini response did not contain valid JSON.');
  }
};

export const parseAndValidateResumeAnalysis = (rawJson) => {
  if (!rawJson || typeof rawJson !== 'object') {
    throw new Error('Resume analysis output must be a JSON object.');
  }

  const matchScore = Math.round(clampNumber(rawJson.matchScore, 0, 100, -1));
  if (matchScore < 0 || matchScore > 100) {
    throw new Error('Invalid or missing matchScore (expected 0-100).');
  }

  const summary = toCleanString(rawJson.summary);
  if (!summary || summary.length < 20) {
    throw new Error('Invalid or missing analysis summary.');
  }

  const matchedSkills = toCleanStringArray(rawJson.matchedSkills, 30);
  const skillGaps = toCleanStringArray(rawJson.skillGaps, 30);
  const strengths = toCleanStringArray(rawJson.strengths, 15);
  const recommendations = toCleanStringArray(rawJson.recommendations, 15);

  if (strengths.length === 0 || recommendations.length === 0) {
    throw new Error('Analysis must include at least one strength and one recommendation.');
  }

  return {
    matchScore,
    summary,
    matchedSkills,
    skillGaps,
    strengths,
    recommendations,
    experienceAlignment: toCleanString(rawJson.experienceAlignment),
    atsFeedback: toCleanStringArray(rawJson.atsFeedback, 12),
    suggestedFocusAreas: toCleanStringArray(rawJson.suggestedFocusAreas, 10),
  };
};

const normalizePromptForDuplicateCheck = (text) => {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const computeTokenJaccard = (a, b) => {
  const stopWords = new Set(['the', 'a', 'an', 'of', 'to', 'in', 'for', 'on', 'with', 'and', 'or', 'is', 'are', 'your', 'you', 'how', 'what', 'why', 'would', 'can', 'that', 'this', 'from']);
  const tokensA = new Set(a.split(' ').filter((w) => w.length > 2 && !stopWords.has(w)));
  const tokensB = new Set(b.split(' ').filter((w) => w.length > 2 && !stopWords.has(w)));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let intersection = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) intersection += 1;
  }
  const union = tokensA.size + tokensB.size - intersection;
  return union === 0 ? 0 : intersection / union;
};

export const findDuplicateQuestionIndices = (questions) => {
  const normalized = questions.map((q) => normalizePromptForDuplicateCheck(q.prompt));
  const duplicateIndices = [];
  for (let i = 0; i < normalized.length; i += 1) {
    for (let j = 0; j < i; j += 1) {
      if (normalized[i] === normalized[j] || computeTokenJaccard(normalized[i], normalized[j]) >= 0.78) {
        duplicateIndices.push(i);
        break;
      }
    }
  }
  return duplicateIndices;
};

export const parseAndValidateGeneratedQuestions = (rawJson, enabledCategories, requestedDifficulty) => {
  if (!rawJson || typeof rawJson !== 'object' || !Array.isArray(rawJson.questions)) {
    throw new Error('Generated output must contain a "questions" array.');
  }

  const categoryMap = new Map(enabledCategories.map((c) => [c.key, c]));
  const expectedCounts = new Map(enabledCategories.map((c) => [c.key, c.questionCount]));
  const expectedTotal = enabledCategories.reduce((sum, c) => sum + c.questionCount, 0);

  if (rawJson.questions.length !== expectedTotal) {
    throw new Error(
      `Expected exactly ${expectedTotal} questions, but received ${rawJson.questions.length}.`
    );
  }

  const actualCounts = new Map();
  const validatedQuestions = [];

  for (const q of rawJson.questions) {
    const rawKey = toCleanString(q?.categoryKey).toLowerCase();
    const cat = categoryMap.get(rawKey);
    if (!cat) {
      throw new Error(`Received unknown or disabled categoryKey "${rawKey}".`);
    }

    const prompt = toCleanString(q?.prompt);
    if (!prompt || prompt.length < 15) {
      throw new Error(`Question prompt in category "${cat.name}" is missing or too short.`);
    }

    const rawDiff = toCleanString(q?.difficulty).toLowerCase();
    const difficulty =
      requestedDifficulty !== 'mixed' && ALLOWED_DIFFICULTIES.includes(requestedDifficulty)
        ? requestedDifficulty
        : ALLOWED_DIFFICULTIES.includes(rawDiff)
        ? rawDiff
        : 'medium';

    actualCounts.set(cat.key, (actualCounts.get(cat.key) || 0) + 1);

    validatedQuestions.push({
      questionId: crypto.randomUUID(),
      categoryKey: cat.key,
      categoryName: cat.name,
      isCustomCategory: Boolean(cat.isCustom),
      difficulty,
      prompt,
      intent: toCleanString(q?.intent),
      expectedTopics: toCleanStringArray(q?.expectedTopics, 8),
      answerText: '',
      answerSource: 'text',
      timeSpentSeconds: 0,
      answered: false,
      submittedAt: null,
      updatedAt: null,
    });
  }

  for (const [key, expected] of expectedCounts.entries()) {
    const actual = actualCounts.get(key) || 0;
    if (actual !== expected) {
      const catName = categoryMap.get(key)?.name || key;
      throw new Error(
        `Category "${catName}" expected ${expected} questions, but received ${actual}.`
      );
    }
  }

  const dupes = findDuplicateQuestionIndices(validatedQuestions);
  if (dupes.length > 0) {
    throw new Error(`Duplicate or overly similar questions detected (${dupes.length} found).`);
  }

  // Order questions grouped cleanly by enabled category order for smooth interview pacing
  const categoryOrder = new Map(enabledCategories.map((c, idx) => [c.key, idx]));
  validatedQuestions.sort((a, b) => {
    return (categoryOrder.get(a.categoryKey) ?? 999) - (categoryOrder.get(b.categoryKey) ?? 999);
  });

  return validatedQuestions.map((q, index) => ({
    ...q,
    order: index + 1,
  }));
};

export const parseAndValidateEvaluation = (rawJson, questions) => {
  if (!rawJson || typeof rawJson !== 'object' || !Array.isArray(rawJson.questionEvaluations)) {
    throw new Error('Evaluation output must include a "questionEvaluations" array.');
  }

  const evalById = new Map();
  for (const item of rawJson.questionEvaluations) {
    const qid = toCleanString(item?.questionId);
    if (qid) evalById.set(qid, item);
  }

  const questionEvaluations = questions.map((q) => {
    const wasAnswered = Boolean(q.answered && String(q.answerText || '').trim().length > 0);
    if (!wasAnswered) {
      return {
        questionId: q.questionId,
        order: q.order,
        categoryKey: q.categoryKey,
        categoryName: q.categoryName,
        isCustomCategory: Boolean(q.isCustomCategory),
        difficulty: q.difficulty,
        prompt: q.prompt,
        answerText: '',
        wasAnswered: false,
        criteriaScores: {
          technicalCorrectness: 0,
          relevance: 0,
          depthOfUnderstanding: 0,
          problemSolving: 0,
          communicationClarity: 0,
        },
        positiveAspects: [],
        missingConcepts: q.expectedTopics?.length ? q.expectedTopics : ['No answer was submitted for this question.'],
        incorrectConcepts: [],
        constructiveFeedback: 'This question was skipped or left blank, so it received a score of 0.',
        improvementSuggestions: ['Attempt every question with a structured answer covering core concepts and concrete examples.'],
        strongerAnswerGuidance: 'Outline your approach clearly, reference specific technologies or past project experience, and discuss trade-offs.',
      };
    }

    const rawEval = evalById.get(q.questionId);
    if (!rawEval) {
      throw new Error(`Missing AI evaluation for question ID "${q.questionId}".`);
    }

    const c = rawEval.criteriaScores || {};
    const criteriaScores = {
      technicalCorrectness: Number(clampNumber(c.technicalCorrectness, 0, 10, 0).toFixed(1)),
      relevance: Number(clampNumber(c.relevance, 0, 10, 0).toFixed(1)),
      depthOfUnderstanding: Number(clampNumber(c.depthOfUnderstanding, 0, 10, 0).toFixed(1)),
      problemSolving: Number(clampNumber(c.problemSolving, 0, 10, 0).toFixed(1)),
      communicationClarity: Number(clampNumber(c.communicationClarity, 0, 10, 0).toFixed(1)),
    };

    const constructiveFeedback = toCleanString(rawEval.constructiveFeedback);
    if (!constructiveFeedback) {
      throw new Error(`Missing constructiveFeedback for question ID "${q.questionId}".`);
    }

    return {
      questionId: q.questionId,
      order: q.order,
      categoryKey: q.categoryKey,
      categoryName: q.categoryName,
      isCustomCategory: Boolean(q.isCustomCategory),
      difficulty: q.difficulty,
      prompt: q.prompt,
      answerText: q.answerText,
      wasAnswered: true,
      criteriaScores,
      positiveAspects: toCleanStringArray(rawEval.positiveAspects, 8),
      missingConcepts: toCleanStringArray(rawEval.missingConcepts, 8),
      incorrectConcepts: toCleanStringArray(rawEval.incorrectConcepts, 8),
      constructiveFeedback,
      improvementSuggestions: toCleanStringArray(rawEval.improvementSuggestions, 8),
      strongerAnswerGuidance: toCleanString(rawEval.strongerAnswerGuidance),
    };
  });

  return {
    questionEvaluations,
    summary: toCleanString(rawJson.summary),
    strengths: toCleanStringArray(rawJson.strengths, 10),
    weaknesses: toCleanStringArray(rawJson.weaknesses, 10),
    improvementAreas: toCleanStringArray(rawJson.improvementAreas, 10),
    recommendations: toCleanStringArray(rawJson.recommendations, 10),
  };
};
