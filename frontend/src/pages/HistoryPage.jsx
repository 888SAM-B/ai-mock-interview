import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, History, Play, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge, getScoreTone, getStatusTone } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { EmptyState } from '../components/common/EmptyState';
import { HistoryComparisonChart } from '../components/evaluation/HistoryComparisonChart';
import { interviewApi } from '../api/interviewApi';
import { getApiErrorMessage } from '../api/axiosClient';

export const HistoryPage = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const list = await interviewApi.list();
        if (active) setSessions(list);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Failed to load interview history.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this interview session and its evaluation?')) return;
    try {
      await interviewApi.remove(id);
      setSessions((prev) => prev.filter((s) => s._id !== id));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete session.'));
    }
  };

  const completedTrend = sessions
    .filter((s) => s.status === 'completed' && s.overallScore !== null)
    .slice()
    .reverse()
    .map((s, idx) => ({
      index: idx + 1,
      score: s.overallScore,
      title: s.title,
      date: s.completedAt || s.createdAt,
    }));

  return (
    <AppShell
      title="Interview History & Trends"
      subtitle="Compare past mock interview scores, resume unfinished sessions, and track progress over time."
      actions={
        <Link to="/interviews/setup">
          <Button icon={Plus}>New Interview</Button>
        </Link>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading interview history..." />
      ) : (
        <div className="space-y-6">
          <ErrorBanner message={error} onDismiss={() => setError('')} />

          {completedTrend.length > 0 ? <HistoryComparisonChart trend={completedTrend} /> : null}

          {sessions.length === 0 ? (
            <EmptyState
              icon={History}
              title="No mock interviews recorded yet"
              description="Complete your first AI-powered mock interview to unlock detailed scorecards and progress comparisons."
              action={
                <Link to="/interviews/setup">
                  <Button icon={Plus}>Start Mock Interview</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {sessions.map((session) => {
                const isDone = session.status === 'completed';
                const targetUrl = isDone
                  ? `/interviews/${session._id}/results`
                  : `/interviews/${session._id}`;
                return (
                  <Card key={session._id} padding="p-5" hover>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-slate-900 truncate">
                            {session.title}
                          </h3>
                          <Badge tone={getStatusTone(session.status)} className="capitalize">
                            {session.status.replace('_', ' ')}
                          </Badge>
                          <Badge tone="slate" className="capitalize">
                            {session.difficulty}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-500">
                          {session.targetRole} · {session.answeredCount}/{session.totalQuestions} answered ·{' '}
                          {new Date(session.completedAt || session.createdAt).toLocaleString()}
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {(session.categories || [])
                            .filter((c) => c.enabled)
                            .map((c) => (
                              <Badge key={c.key} tone={c.isCustom ? 'violet' : 'slate'}>
                                {c.name}: {c.questionCount}
                              </Badge>
                            ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {isDone && session.overallScore !== null ? (
                          <div className="text-right mr-1">
                            <p className="text-2xl font-display font-bold text-slate-900 leading-none tabular-nums">
                              {Math.round(session.overallScore)}%
                            </p>
                            <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                              {session.performanceLabel}
                            </p>
                          </div>
                        ) : null}

                        <Link to={targetUrl}>
                          <Button
                            size="sm"
                            variant={isDone ? 'secondary' : 'primary'}
                            icon={isDone ? undefined : Play}
                            iconRight={isDone ? ArrowRight : undefined}
                          >
                            {isDone ? 'View Scorecard' : 'Resume'}
                          </Button>
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleDelete(session._id)}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Delete interview session"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
};
