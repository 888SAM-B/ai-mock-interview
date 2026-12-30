import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  FileText,
  Mic,
  Play,
  Plus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge, getScoreTone, getStatusTone } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { EmptyState } from '../components/common/EmptyState';
import { HistoryComparisonChart } from '../components/evaluation/HistoryComparisonChart';
import { CategoryPerformanceChart } from '../components/evaluation/CategoryPerformanceChart';
import { dashboardApi } from '../api/dashboardApi';
import { getApiErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export const DashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const overview = await dashboardApi.getOverview();
        if (active) setData(overview);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Failed to load dashboard.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const stats = data?.stats;
  const firstName = (user?.name || 'there').split(' ')[0];

  return (
    <AppShell
      title={`Welcome back, ${firstName}`}
      subtitle="Track your resume fit scores, active mock interviews, and AI performance progression."
      actions={
        <>
          <Link to="/resumes/analyze">
            <Button variant="secondary" icon={FileText}>
              Analyze Resume
            </Button>
          </Link>
          <Link to="/interviews/setup">
            <Button icon={Plus}>New Mock Interview</Button>
          </Link>
        </>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading your career workspace..." />
      ) : error ? (
        <ErrorBanner message={error} />
      ) : (
        <div className="space-y-6">
          {/* Active Session Recovery Banner */}
          {data?.activeSession ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white p-5 shadow-md shadow-indigo-600/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-100">
                  <span className="h-2 w-2 rounded-full bg-emerald-300 animate-pulse" />
                  <span>Interview in progress — auto-saved</span>
                </div>
                <h2 className="text-lg font-bold">{data.activeSession.title}</h2>
                <p className="text-xs text-indigo-100">
                  {data.activeSession.answeredCount} of {data.activeSession.totalQuestions} questions answered
                </p>
              </div>
              <Link to={`/interviews/${data.activeSession._id}`} className="shrink-0">
                <Button variant="secondary" icon={Play}>
                  Resume Interview
                </Button>
              </Link>
            </motion.div>
          ) : null}

          {/* KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card padding="p-5">
              <div className="flex items-center justify-between text-slate-500 mb-3">
                <span className="text-xs font-medium">Resumes Analyzed</span>
                <FileText className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="text-3xl font-display font-bold text-slate-900 tabular-nums">
                {stats?.totalResumes ?? 0}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {stats?.avgResumeMatch !== null && stats?.avgResumeMatch !== undefined
                  ? `Avg. fit score: ${stats.avgResumeMatch}%`
                  : 'Upload your first resume'}
              </p>
            </Card>

            <Card padding="p-5">
              <div className="flex items-center justify-between text-slate-500 mb-3">
                <span className="text-xs font-medium">Completed Interviews</span>
                <Mic className="h-4 w-4 text-violet-600" />
              </div>
              <p className="text-3xl font-display font-bold text-slate-900 tabular-nums">
                {stats?.completedInterviews ?? 0}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {stats?.totalInterviews ?? 0} total sessions created
              </p>
            </Card>

            <Card padding="p-5">
              <div className="flex items-center justify-between text-slate-500 mb-3">
                <span className="text-xs font-medium">Avg. Interview Score</span>
                {stats?.scoreDelta !== null && stats?.scoreDelta < 0 ? (
                  <TrendingDown className="h-4 w-4 text-rose-500" />
                ) : (
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                )}
              </div>
              <p className="text-3xl font-display font-bold text-slate-900 tabular-nums">
                {stats?.avgInterviewScore !== null && stats?.avgInterviewScore !== undefined
                  ? `${stats.avgInterviewScore}%`
                  : '—'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {stats?.scoreDelta !== null && stats?.scoreDelta !== undefined
                  ? `${stats.scoreDelta >= 0 ? '+' : ''}${stats.scoreDelta} pts vs previous`
                  : 'Complete 2 sessions to compare'}
              </p>
            </Card>

            <Card padding="p-5">
              <div className="flex items-center justify-between text-slate-500 mb-3">
                <span className="text-xs font-medium">Personal Best</span>
                <Award className="h-4 w-4 text-amber-500" />
              </div>
              <p className="text-3xl font-display font-bold text-slate-900 tabular-nums">
                {stats?.bestInterviewScore !== null && stats?.bestInterviewScore !== undefined
                  ? `${Math.round(stats.bestInterviewScore)}%`
                  : '—'}
              </p>
              <p className="text-xs text-slate-500 mt-1">Deterministic weighted rubric</p>
            </Card>
          </div>

          {/* Analytics Row */}
          {data?.scoreTrend?.length > 0 || data?.categorySummary?.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {data?.scoreTrend?.length > 0 ? <HistoryComparisonChart trend={data.scoreTrend} /> : null}
              {data?.categorySummary?.length > 0 ? (
                <CategoryPerformanceChart
                  categoryPerformance={data.categorySummary}
                  title="Overall Category Averages"
                />
              ) : null}
            </div>
          ) : null}

          {/* Recent Analyses & Interviews */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-slate-900">Recent Resume Analyses</h2>
                <Link
                  to="/resumes/analyze"
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
                >
                  <span>New analysis</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {data?.recentAnalyses?.length ? (
                <div className="divide-y divide-slate-100">
                  {data.recentAnalyses.map((item) => (
                    <Link
                      key={item._id}
                      to={`/resumes/${item._id}`}
                      className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50 -mx-2 px-2 rounded-xl transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{item.title}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {item.companyName ? `${item.companyName} · ` : ''}
                          {item.originalFileName}
                        </p>
                      </div>
                      <Badge tone={getScoreTone(item.analysis?.matchScore ?? 0)}>
                        {item.analysis?.matchScore ?? 0}% match
                      </Badge>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={FileText}
                  title="No resume analyses yet"
                  description="Upload a PDF resume alongside a job description to see your compatibility score and skill gaps."
                  action={
                    <Link to="/resumes/analyze">
                      <Button size="sm">Analyze First Resume</Button>
                    </Link>
                  }
                />
              )}
            </Card>

            <Card>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-slate-900">Recent Mock Interviews</h2>
                <Link
                  to="/history"
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
                >
                  <span>View all</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {data?.recentInterviews?.length ? (
                <div className="divide-y divide-slate-100">
                  {data.recentInterviews.map((session) => {
                    const targetLink =
                      session.status === 'completed'
                        ? `/interviews/${session._id}/results`
                        : `/interviews/${session._id}`;
                    return (
                      <Link
                        key={session._id}
                        to={targetLink}
                        className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50 -mx-2 px-2 rounded-xl transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">{session.title}</p>
                          <p className="text-xs text-slate-500">
                            {session.answeredCount}/{session.totalQuestions} answered ·{' '}
                            {new Date(session.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        {session.status === 'completed' && session.overallScore !== null ? (
                          <Badge tone={getScoreTone(session.overallScore)}>
                            {Math.round(session.overallScore)}%
                          </Badge>
                        ) : (
                          <Badge tone={getStatusTone(session.status)} className="capitalize">
                            {session.status.replace('_', ' ')}
                          </Badge>
                        )}
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={Mic}
                  title="No mock interviews yet"
                  description="Start a customized interview based on any analyzed resume and practice with text or voice."
                  action={
                    <Link to="/interviews/setup">
                      <Button size="sm">Configure Interview</Button>
                    </Link>
                  }
                />
              )}
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
};
