import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import {
  extractJsonFromText,
  parseAndValidateEvaluation,
  parseAndValidateGeneratedQuestions,
  parseAndValidateResumeAnalysis,
} from '../utils/geminiParsers.js';

let cachedClient = null;
let cachedApiKey = null;

const getGeminiClient = () => {
  if (!env.geminiApiKey) {
    throw new ApiError(
      503,
      'Gemini API key is not configured on the backend. Add GEMINI_API_KEY to backend/.env and restart the server.',
      null,
      'GEMINI_NOT_CONFIGURED'
    );
  }
  if (!cachedClient || cachedApiKey !== env.geminiApiKey) {
    cachedClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
    cachedApiKey = env.geminiApiKey;
  }
  return cachedClient;
};

const isTransientOverloadError = (err) => {
  const status = err?.status || err?.statusCode || 0;
  const rawMessage = String(err?.message || '');
  return (
    status === 503 ||
    status === 500 ||
    status === 504 ||
    /unavailable|high demand|overloaded|try again later|deadline_exceeded/i.test(rawMessage)
  );
};

const isModelUnsupportedError = (err) => {
  const status = err?.status || err?.statusCode || 0;
  const rawMessage = String(err?.message || '');
  return (
    status === 404 ||
    /model .* not found|is not supported|json mode is not enabled/i.test(rawMessage)
  );
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const getCandidateModels = () => {
  const list = [env.geminiModel, ...(env.geminiFallbackModels || [])];
  return Array.from(new Set(list.filter(Boolean)));
};

const mapGeminiError = (err) => {
  if (err instanceof ApiError) return err;
  const rawMessage = String(err?.message || '');
  const status = err?.status || err?.statusCode || 0;

  if (status === 429 || /rate limit|quota|resource_exhausted/i.test(rawMessage)) {
    return new ApiError(
      429,
      'Gemini API rate limit or quota reached. Please wait a moment and try again.',
      null,
      'GEMINI_RATE_LIMITED'
    );
  }
  if (/free tier is not available|billing/i.test(rawMessage)) {
    return new ApiError(
      403,
      'Your Gemini API key is valid, but the free tier is not available for this Google project. Enable billing at https://aistudio.google.com/billing or use a key from an eligible project.',
      null,
      'GEMINI_BILLING_REQUIRED'
    );
  }
  if (status === 503 || /unavailable|high demand|overloaded/i.test(rawMessage)) {
    return new ApiError(
      503,
      'Gemini models are temporarily experiencing high demand. Please retry in a few seconds.',
      null,
      'GEMINI_OVERLOADED'
    );
  }
  if (status === 404 || /model .* not found|is not supported/i.test(rawMessage)) {
    return new ApiError(
      400,
      `Gemini model "${env.geminiModel}" is unavailable or does not support generateContent. Update GEMINI_MODEL in backend/.env.`,
      null,
      'GEMINI_MODEL_NOT_FOUND'
    );
  }
  if (status === 401 || status === 403 || /api[_ ]?key|permission|unauthenticated/i.test(rawMessage)) {
    return new ApiError(
      502,
      'Gemini API authentication failed. Please verify GEMINI_API_KEY on the backend.',
      null,
      'GEMINI_AUTH_FAILED'
    );
  }
  if (/timeout|etimedout|econnreset|fetch failed/i.test(rawMessage)) {
    return new ApiError(
      504,
      'Gemini API request timed out. Please try again.',
      null,
      'GEMINI_TIMEOUT'
    );
  }
  return new ApiError(
    502,
    `AI service error: ${rawMessage || 'Unable to generate a valid response.'}`,
    null,
    'GEMINI_ERROR'
  );
};

const generateWithFallback = async ({ ai, contents, systemInstruction, temperature }) => {
  const models = getCandidateModels();
  let lastError = null;

  for (let i = 0; i < models.length; i += 1) {
    const model = models[i];
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          temperature,
          responseMimeType: 'application/json',
        },
      });
      return {
        responseText: response?.text || '',
        modelUsed: model,
      };
    } catch (err) {
      lastError = err;
      const canFallback = isTransientOverloadError(err) || isModelUnsupportedError(err);
      if (canFallback && i < models.length - 1) {
        console.warn(`Gemini model "${model}" failed (${err?.status || 'err'}), falling back to "${models[i + 1]}"...`);
        await sleep(350);
        continue;
      }
      throw mapGeminiError(err);
    }
  }

  throw mapGeminiError(lastError);
};

const callGeminiJson = async ({ systemInstruction, prompt, temperature = 0.3, validator, maxAttempts = 2 }) => {
  const ai = getGeminiClient();
  let lastValidationError = null;
  let activePrompt = prompt;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const { responseText, modelUsed } = await generateWithFallback({
      ai,
      contents: activePrompt,
      systemInstruction,
      temperature,
    });

    try {
      const parsedJson = extractJsonFromText(responseText);
      const validated = validator(parsedJson);
      return {
        data: validated,
        modelUsed,
      };
    } catch (validationErr) {
      lastValidationError = validationErr;
      console.warn(`Gemini JSON validation failed (attempt ${attempt}/${maxAttempts}):`, validationErr.message);
      activePrompt = `${prompt}\n\nIMPORTANT CORRECTION: Your previous response failed validation with this error: "${validationErr.message}". Fix this strictly and return ONLY valid JSON matching the exact schema and counts requested.`;
    }
  }

  throw new ApiError(
    502,
    `AI returned an invalid structured response after retries: ${lastValidationError?.message || 'validation failed'}.`,
    null,
    'GEMINI_INVALID_JSON'
  );
};

export const analyzeResumeWithGemini = async ({ resumeText, jobDescription, targetRole, companyName }) => {
  const truncatedResume = resumeText.slice(0, 18000);
  const truncatedJD = jobDescription.slice(0, 10000);

  const systemInstruction =
    'You are a senior technical recruiter and career architect. Analyze resume-to-job compatibility objectively, specifically, and constructively. Return ONLY valid JSON matching the requested schema. Do not invent experience not present in the resume.';

  const prompt = `Analyze the following candidate resume against the target Job Description.

Target Role: ${targetRole || 'Not specified'}
Company: ${companyName || 'Not specified'}

=== CANDIDATE RESUME ===
${truncatedResume}

=== JOB DESCRIPTION ===
${truncatedJD}

Return a single valid JSON object with EXACTLY these keys:
{
  "matchScore": <integer from 0 to 100>,
  "summary": "<concise 2-4 sentence executive assessment of fit>",
  "matchedSkills": ["<skill present in both resume and JD>"],
  "skillGaps": ["<skill/requirement from JD missing or weak in resume>"],
  "strengths": ["<specific strength grounded in the resume>"],
  "recommendations": ["<concrete, actionable improvement recommendation>"],
  "experienceAlignment": "<1-2 sentences evaluating seniority, domain, and project alignment>",
  "atsFeedback": ["<specific ATS keyword/formatting optimization tip>"],
  "suggestedFocusAreas": ["<interview topic this candidate should prioritize preparing>"]
}`;

  return callGeminiJson({
    systemInstruction,
    prompt,
    temperature: 0.2,
    validator: parseAndValidateResumeAnalysis,
  });
};

export const generateInterviewQuestionsWithGemini = async ({
  resumeText,
  jobDescription,
  analysis,
  enabledCategories,
  difficulty,
  targetRole,
}) => {
  const totalExpected = enabledCategories.reduce((sum, c) => sum + c.questionCount, 0);
  const categoryBreakdown = enabledCategories
    .map(
      (c) =>
        `- categoryKey: "${c.key}" | categoryName: "${c.name}" | exactQuestionCount: ${c.questionCount} | description: "${c.description || 'Role-relevant questions in this category'}"`
    )
    .join('\n');

  const difficultyInstruction =
    difficulty === 'mixed'
      ? 'Use a realistic mix of easy, medium, and hard questions progressing naturally within each category.'
      : `Set EVERY question's difficulty to "${difficulty}".`;

  const systemInstruction =
    'You are a Principal Software Engineer and expert technical interviewer. Craft personalized, non-generic, non-duplicate interview questions tailored directly to the candidate resume, project history, job description, and identified skill gaps. Strictly satisfy exact question counts per categoryKey. Return ONLY valid JSON.';

  const prompt = `Generate personalized mock interview questions for the role "${targetRole}".

=== EXACT CATEGORY REQUIREMENTS (TOTAL = ${totalExpected} QUESTIONS) ===
${categoryBreakdown}

Difficulty policy: ${difficultyInstruction}

=== RESUME ANALYSIS HIGHLIGHTS ===
Match Score: ${analysis.matchScore}/100
Matched Skills: ${(analysis.matchedSkills || []).join(', ') || 'None listed'}
Skill Gaps: ${(analysis.skillGaps || []).join(', ') || 'None listed'}
Strengths: ${(analysis.strengths || []).join('; ') || 'None listed'}
Focus Areas: ${(analysis.suggestedFocusAreas || []).join('; ') || 'None listed'}

=== CANDIDATE RESUME ===
${resumeText.slice(0, 14000)}

=== JOB DESCRIPTION ===
${jobDescription.slice(0, 8000)}

CRITICAL RULES:
1. Return EXACTLY ${totalExpected} objects inside the "questions" array.
2. Match each categoryKey's exactQuestionCount with zero deviations.
3. Every question must be unique — NO duplicates or near-duplicate paraphrases.
4. For resume/project questions, explicitly reference concrete projects, tools, or achievements from the resume.
5. For skill gaps and job requirements, test realistic practical understanding.
6. For custom categories, honor their exact name and description.

Return a single valid JSON object with EXACTLY this structure:
{
  "questions": [
    {
      "categoryKey": "<exact categoryKey from list above>",
      "difficulty": "easy" | "medium" | "hard",
      "prompt": "<clear, realistic, interviewer-ready question>",
      "intent": "<short 1-sentence note on what this question evaluates>",
      "expectedTopics": ["<key concept/signal expected in a strong answer>"]
    }
  ]
}`;

  return callGeminiJson({
    systemInstruction,
    prompt,
    temperature: 0.45,
    validator: (json) => parseAndValidateGeneratedQuestions(json, enabledCategories, difficulty),
    maxAttempts: 3,
  });
};

export const evaluateInterviewWithGemini = async ({ targetRole, jobDescription, questions }) => {
  const answeredQuestions = questions.filter((q) => q.answered && String(q.answerText || '').trim().length > 0);

  if (answeredQuestions.length === 0) {
    const emptyParsed = parseAndValidateEvaluation(
      {
        questionEvaluations: [],
        summary: 'No answers were submitted during this interview session, so all questions received a score of 0.',
        strengths: [],
        weaknesses: ['No interview responses were submitted for evaluation.'],
        improvementAreas: ['Complete each question with a clear, structured response before submitting.'],
        recommendations: ['Retake the interview and use text or voice input to answer every question.'],
      },
      questions
    );
    return { data: emptyParsed, modelUsed: 'none' };
  }

  const qaPayload = answeredQuestions.map((q) => ({
    questionId: q.questionId,
    order: q.order,
    categoryName: q.categoryName,
    difficulty: q.difficulty,
    prompt: q.prompt,
    expectedTopics: q.expectedTopics || [],
    candidateAnswer: String(q.answerText).slice(0, 4000),
  }));

  const systemInstruction =
    'You are a calibrated, fair, rigorous senior interview evaluator. Evaluate each answered question strictly on its actual content using a 0-10 scale per criterion. Do NOT inflate vague or wrong answers. Do NOT calculate overall totals — the backend computes scores deterministically. Return ONLY valid JSON.';

  const prompt = `Evaluate the candidate's interview answers for the role "${targetRole}".

Job Description Context (summarized):
${jobDescription.slice(0, 4000)}

Answered Questions to Evaluate:
${JSON.stringify(qaPayload, null, 2)}

Scoring rubric for EACH criterion (0 to 10, decimals allowed e.g. 7.5):
- technicalCorrectness (0-10): Accuracy of facts, concepts, terminology, and solutions.
- relevance (0-10): Directly addresses the question asked without going off-topic.
- depthOfUnderstanding (0-10): Nuance, trade-offs, edge cases, and real-world insight.
- problemSolving (0-10): Structured reasoning, decomposition, and sound judgment.
- communicationClarity (0-10): Organization, conciseness, and clarity of expression.

Return a single valid JSON object with EXACTLY this structure (include EVERY questionId listed above):
{
  "questionEvaluations": [
    {
      "questionId": "<exact questionId>",
      "criteriaScores": {
        "technicalCorrectness": <0-10>,
        "relevance": <0-10>,
        "depthOfUnderstanding": <0-10>,
        "problemSolving": <0-10>,
        "communicationClarity": <0-10>
      },
      "positiveAspects": ["<specific strength in this answer>"],
      "missingConcepts": ["<important concept or detail omitted>"],
      "incorrectConcepts": ["<factual error or misconception, empty array if none>"],
      "constructiveFeedback": "<balanced 2-4 sentence feedback directly referencing the candidate's answer>",
      "improvementSuggestions": ["<specific way to improve this answer>"],
      "strongerAnswerGuidance": "<concise example structure/key points of an exemplary answer>"
    }
  ],
  "summary": "<3-4 sentence holistic executive summary of interview performance>",
  "strengths": ["<overall recurring strength across answers>"],
  "weaknesses": ["<overall recurring gap or weakness>"],
  "improvementAreas": ["<high-impact area to focus study on next>"],
  "recommendations": ["<concrete next-step study or practice recommendation>"]
}`;

  return callGeminiJson({
    systemInstruction,
    prompt,
    temperature: 0.2,
    validator: (json) => parseAndValidateEvaluation(json, questions),
    maxAttempts: 2,
  });
};
