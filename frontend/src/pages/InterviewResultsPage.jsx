import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  Plus,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge, getScoreTone } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { ScoreRing } from '../components/common/ScoreRing';
import { ScoreBar } from '../components/common/ScoreBar';
import { CategoryPerformanceChart } from '../components/evaluation/CategoryPerformanceChart';
import { QuestionEvaluationCard } from '../components/evaluation/QuestionEvaluationCard';
import { interviewApi } from '../api/interviewApi';
import { getApiErrorMessage } from '../api/axiosClient';

const CRITERIA_META = [
  { key: 'technicalCorrectness', label: 'Technical Correctness', weight: '30%' },
  { key: 'relevance', label: 'Relevance', weight: '20%' },
  { key: 'depthOfUnderstanding', label: 'Depth of Understanding', weight: '20%' },
  { key: 'problemSolving', label: 'Problem-Solving', weight: '15%' },
  { key: 'communicationClarity', label: 'Communication & Clarity', weight: '15%' },
];

export const InterviewResultsPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const result = await interviewApi.getResults(id);
        if (active) setData(result);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Unable to load interview results.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const session = data?.session;
  const evaluation = data?.evaluation;
  const previous = data?.previousEvaluations?.[0] || null;
  const delta =
    evaluation && previous
      ? Number((evaluation.overallScore - previous.overallScore).toFixed(1))
      : null;

  return (
    <AppShell
      title={session?.title || 'Interview Scorecard'}
      subtitle={
        evaluation
          ? `Evaluated on ${new Date(evaluation.evaluatedAt).toLocaleString()} · Deterministic Weighted Rubric`
          : ''
      }
      actions={
        <>
          <Link to="/history">
            <Button variant="ghost" icon={ArrowLeft}>
              History
            </Button>
          </Link>
          <Link to="/interviews/setup">
            <Button icon={Plus}>New Interview</Button>
          </Link>
        </>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading your interview scorecard..." />
      ) : error ? (
        <ErrorBanner message={error} />
      ) : evaluation ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="space-y-6"
        >
          {/* Overall Hero Scorecard */}
          <Card className="bg-gradient-to-br from-white via-white to-indigo-50/40">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
              <ScoreRing
                score={evaluation.overallScore}
                size={136}
                strokeWidth={11}
                label="Overall"
              />
              <div className="flex-1 min-w-0 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={getScoreTone(evaluation.overallScore)}>
                    {evaluation.performanceLabel}
                  </Badge>
                  <Badge tone="slate">{session?.targetRole}</Badge>
                  {delta !== null ? (
                    <Badge tone={delta >= 0 ? 'emerald' : 'rose'}>
                      {delta >= 0 ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      {delta >= 0 ? `+${delta}` : delta} pts vs previous
                    </Badge>
                  ) : null}
                </div>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                  {evaluation.summary}
                </p>
                <p className="text-xs text-slate-500">
                  Calculated deterministically on the backend from 5 weighted evaluation criteria across{' '}
                  {evaluation.questionEvaluations?.length || 0} question(s).
                </p>
              </div>
            </div>
          </Card>

          {/* Category Performance + Overall Criteria */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CategoryPerformanceChart categoryPerformance={evaluation.categoryPerformance} />

            <Card>
              <h3 className="text-sm font-semibold text-slate-900">Criteria Averages</h3>
              <p className="text-xs text-slate-500 mt-0.5 mb-5">
                Mean scores across every rubric dimension (0–10 scale)
              </p>
              <div className="space-y-4">
                {CRITERIA_META.map(({ key, label, weight }) => (
                  <ScoreBar
                    key={key}
                    label={label}
                    sublabel={`Weight ${weight}`}
                    value={evaluation.overallCriteriaAverages?.[key] ?? 0}
                    max={10}
                    suffix="/10"
                  />
                ))}
              </div>
            </Card>
          </div>

          {/* Strengths / Weaknesses / Improvement Areas / Recommendations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-semibold text-slate-900">Strengths</h3>
              </div>
              {evaluation.strengths?.length ? (
                <ul className="space-y-2 text-sm text-slate-700">
                  {evaluation.strengths.map((s, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-emerald-600 font-bold">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No strengths recorded.</p>
              )}
            </Card>

            <Card>
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <h3 className="text-sm font-semibold text-slate-900">Weaknesses</h3>
              </div>
              {evaluation.weaknesses?.length ? (
                <ul className="space-y-2 text-sm text-slate-700">
                  {evaluation.weaknesses.map((w, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-amber-600 font-bold">•</span>
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No critical weaknesses flagged.</p>
              )}
            </Card>

            <Card>
              <div className="flex items-center gap-2 mb-3">
                <Target className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-semibold text-slate-900">Priority Improvement Areas</h3>
              </div>
              {evaluation.improvementAreas?.length ? (
                <ul className="space-y-2 text-sm text-slate-700">
                  {evaluation.improvementAreas.map((a, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-indigo-600 font-bold">•</span>
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">None flagged.</p>
              )}
            </Card>

            <Card>
              <div className="flex items-center gap-2 mb-3">
                <Lightbulb className="h-4 w-4 text-violet-600" />
                <h3 className="text-sm font-semibold text-slate-900">Personalized Recommendations</h3>
              </div>
              {evaluation.recommendations?.length ? (
                <ul className="space-y-2 text-sm text-slate-700">
                  {evaluation.recommendations.map((r, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-violet-600 font-bold">{i + 1}.</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No recommendations available.</p>
              )}
            </Card>
          </div>

          {/* Question-Level Evaluation Breakdown */}
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Question-by-Question Review</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Expand any question to review criteria scores, missing concepts, and stronger-answer guidance.
              </p>
            </div>
            <div className="space-y-3">
              {(evaluation.questionEvaluations || []).map((qEval, idx) => (
                <QuestionEvaluationCard
                  key={qEval.questionId}
                  item={qEval}
                  defaultOpen={idx === 0}
                />
              ))}
            </div>
          </div>

          {/* Previous Comparisons */}
          {data?.previousEvaluations?.length > 0 ? (
            <Card>
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                Recent Interview Comparisons
              </h3>
              <div className="divide-y divide-slate-100">
                {data.previousEvaluations.map((prev) => {
                  const diff = Number((evaluation.overallScore - prev.overallScore).toFixed(1));
                  return (
                    <Link
                      key={prev._id}
                      to={`/interviews/${prev.interviewSession?._id || prev.interviewSession}/results`}
                      className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50 -mx-2 px-2 rounded-xl transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {prev.interviewSession?.title || 'Previous Interview'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(prev.evaluatedAt).toLocaleDateString()} · {prev.performanceLabel}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge tone={getScoreTone(prev.overallScore)}>
                          {Math.round(prev.overallScore)}%
                        </Badge>
                        <span
                          className={`text-xs font-semibold tabular-nums ${
                            diff >= 0 ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {diff >= 0 ? `+${diff}` : diff}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </Card>
          ) : null}
        </motion.div>
      ) : null}
    </AppShell>
  );
};
