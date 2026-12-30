import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FileText, Plus, Sparkles } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Badge, getScoreTone } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { EmptyState } from '../components/common/EmptyState';
import { CategoryConfigCard } from '../components/interview/CategoryConfigCard';
import { CustomCategoryModal } from '../components/interview/CustomCategoryModal';
import { resumeApi } from '../api/resumeApi';
import { interviewApi } from '../api/interviewApi';
import { getApiErrorMessage } from '../api/axiosClient';

const MAX_TOTAL_QUESTIONS = 25;
const DIFFICULTIES = [
  { value: 'mixed', label: 'Mixed (Recommended)', desc: 'Natural ramp from core to deep' },
  { value: 'easy', label: 'Foundational', desc: 'Fundamentals and clarity' },
  { value: 'medium', label: 'Intermediate', desc: 'Applied engineering trade-offs' },
  { value: 'hard', label: 'Advanced', desc: 'Senior architecture & edge cases' },
];

export const InterviewSetupPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedResumeId = searchParams.get('resumeId') || '';

  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState(preselectedResumeId);
  const [categories, setCategories] = useState([]);
  const [difficulty, setDifficulty] = useState('mixed');
  const [title, setTitle] = useState('');

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [savingCategory, setSavingCategory] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [resumeList, catData] = await Promise.all([
          resumeApi.list(),
          interviewApi.getCategories(),
        ]);
        if (!active) return;

        setResumes(resumeList);
        if (resumeList.length > 0) {
          const matched = resumeList.find((r) => r._id === preselectedResumeId);
          setSelectedResumeId(matched ? matched._id : resumeList[0]._id);
        }

        const merged = [
          ...(catData.defaults || []).map((c) => ({
            key: c.key,
            name: c.name,
            description: c.description,
            isCustom: false,
            enabled: c.defaultEnabled,
            questionCount: c.defaultCount,
            defaultCount: c.defaultCount,
          })),
          ...(catData.custom || []).map((c) => ({
            _id: c._id,
            key: c.key,
            name: c.name,
            description: c.description,
            isCustom: true,
            enabled: true,
            questionCount: c.defaultCount || 2,
            defaultCount: c.defaultCount || 2,
          })),
        ];
        setCategories(merged);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Failed to load interview setup options.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [preselectedResumeId]);

  const selectedResume = useMemo(
    () => resumes.find((r) => r._id === selectedResumeId) || null,
    [resumes, selectedResumeId]
  );

  const enabledCategories = useMemo(
    () => categories.filter((c) => c.enabled),
    [categories]
  );

  const totalQuestions = useMemo(
    () => enabledCategories.reduce((sum, c) => sum + (Number(c.questionCount) || 0), 0),
    [enabledCategories]
  );

  const validationIssue = useMemo(() => {
    if (!selectedResumeId) return 'Select an analyzed resume to personalize your interview.';
    if (enabledCategories.length === 0) return 'Enable at least one interview category.';
    if (totalQuestions < 1) return 'Total questions must be at least 1.';
    if (totalQuestions > MAX_TOTAL_QUESTIONS) {
      return `Total questions cannot exceed ${MAX_TOTAL_QUESTIONS} (currently ${totalQuestions}).`;
    }
    return '';
  }, [selectedResumeId, enabledCategories, totalQuestions]);

  const handleToggle = (key) => {
    setCategories((prev) =>
      prev.map((c) =>
        c.key === key
          ? {
              ...c,
              enabled: !c.enabled,
              questionCount: !c.enabled ? Math.max(1, c.questionCount || c.defaultCount || 2) : c.questionCount,
            }
          : c
      )
    );
  };

  const handleCountChange = (key, nextCount) => {
    setCategories((prev) =>
      prev.map((c) => (c.key === key ? { ...c, questionCount: nextCount } : c))
    );
  };

  const handleSaveCustomCategory = async (payload) => {
    setSavingCategory(true);
    try {
      if (editingCategory?._id) {
        const updated = await interviewApi.updateCategory(editingCategory._id, payload);
        setCategories((prev) =>
          prev.map((c) =>
            c._id === editingCategory._id
              ? {
                  ...c,
                  ...updated,
                  enabled: c.enabled,
                  questionCount: c.enabled ? updated.defaultCount : c.questionCount,
                }
              : c
          )
        );
      } else {
        const created = await interviewApi.createCategory(payload);
        setCategories((prev) => [
          ...prev,
          {
            ...created,
            enabled: true,
            questionCount: created.defaultCount || 2,
          },
        ]);
      }
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCustomCategory = async (category) => {
    if (!category?._id) return;
    if (!window.confirm(`Delete custom category "${category.name}"?`)) return;
    setError('');
    try {
      await interviewApi.deleteCategory(category._id);
      setCategories((prev) => prev.filter((c) => c._id !== category._id));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete custom category.'));
    }
  };

  const handleStartInterview = async () => {
    if (validationIssue) {
      setError(validationIssue);
      return;
    }
    setError('');
    setGenerating(true);
    try {
      const session = await interviewApi.generate({
        resumeAnalysisId: selectedResumeId,
        title: title.trim() || `${selectedResume?.title || 'Role'} Mock Interview`,
        difficulty,
        categories: categories.map((c) => ({
          key: c.key,
          name: c.name,
          description: c.description,
          isCustom: Boolean(c.isCustom),
          enabled: Boolean(c.enabled),
          questionCount: c.enabled ? Number(c.questionCount) : 0,
        })),
      });
      navigate(`/interviews/${session._id}`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not generate interview questions.'));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <AppShell
      title="Customize Mock Interview"
      subtitle="Select your target resume analysis, tailor interview categories and question counts, or add your own custom focus areas."
    >
      {loading ? (
        <LoadingSpinner label="Loading interview categories and resumes..." />
      ) : resumes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Analyze a resume first"
          description="Your mock interview questions are generated directly from your resume, job description, and skill-gap analysis."
          action={
            <Link to="/resumes/analyze">
              <Button icon={Sparkles}>Go to Resume Analyzer</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-6">
            <ErrorBanner message={error} onDismiss={() => setError('')} />

            {/* Step 1: Resume Selection & Meta */}
            <Card className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">1. Target Role &amp; Resume Analysis</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Questions will reference your resume projects and target skill gaps.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2.5 max-h-60 overflow-y-auto pr-1">
                {resumes.map((r) => {
                  const active = r._id === selectedResumeId;
                  return (
                    <button
                      key={r._id}
                      type="button"
                      onClick={() => setSelectedResumeId(r._id)}
                      className={`w-full text-left flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-all cursor-pointer ${
                        active
                          ? 'border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{r.title}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {r.companyName ? `${r.companyName} · ` : ''}
                          {r.originalFileName}
                        </p>
                      </div>
                      <Badge tone={getScoreTone(r.analysis?.matchScore ?? 0)}>
                        {r.analysis?.matchScore ?? 0}% match
                      </Badge>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2">
                <Input
                  label="Session Title (Optional)"
                  placeholder={selectedResume ? `${selectedResume.title} Mock Interview` : 'e.g., Backend Round 1'}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={140}
                />
              </div>
            </Card>

            {/* Step 2: Difficulty */}
            <Card className="space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">2. Difficulty Level</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Control the depth and complexity of generated questions.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DIFFICULTIES.map((d) => {
                  const active = difficulty === d.value;
                  return (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setDifficulty(d.value)}
                      className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
                        active
                          ? 'border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <p className="text-sm font-semibold text-slate-900">{d.label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{d.desc}</p>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Step 3: Categories */}
            <Card className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">3. Interview Categories</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Enable/disable categories, tune question counts, or add your own custom categories.
                  </p>
                </div>
                <Button
                  variant="subtle"
                  size="sm"
                  icon={Plus}
                  onClick={() => {
                    setEditingCategory(null);
                    setModalOpen(true);
                  }}
                >
                  Add Custom Category
                </Button>
              </div>

              <div className="space-y-3">
                {categories.map((cat) => (
                  <CategoryConfigCard
                    key={cat.key}
                    category={cat}
                    onToggle={handleToggle}
                    onCountChange={handleCountChange}
                    onEdit={(c) => {
                      setEditingCategory(c);
                      setModalOpen(true);
                    }}
                    onDelete={handleDeleteCustomCategory}
                  />
                ))}
              </div>
            </Card>
          </div>

          {/* Sticky Live Summary */}
          <Card className="lg:sticky lg:top-8 space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Interview Blueprint</h3>
              <p className="text-xs text-slate-500 mt-0.5">Live validated distribution sent to Gemini</p>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4 flex items-center justify-between">
              <div>
                <span className="text-xs font-medium text-slate-500">Total Questions</span>
                <p
                  className={`text-3xl font-display font-bold tabular-nums ${
                    totalQuestions > MAX_TOTAL_QUESTIONS || totalQuestions === 0
                      ? 'text-rose-600'
                      : 'text-indigo-700'
                  }`}
                >
                  {totalQuestions}
                  <span className="text-sm font-medium text-slate-400"> / {MAX_TOTAL_QUESTIONS}</span>
                </p>
              </div>
              <Badge tone={validationIssue ? 'amber' : 'emerald'}>
                {validationIssue ? 'Check config' : 'Ready'}
              </Badge>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Category Breakdown
              </p>
              {enabledCategories.length === 0 ? (
                <p className="text-xs text-slate-400">No categories enabled.</p>
              ) : (
                <ul className="space-y-2">
                  {enabledCategories.map((c) => (
                    <li key={c.key} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-700 truncate flex items-center gap-1.5">
                        {c.name}
                        {c.isCustom ? <Badge tone="violet">Custom</Badge> : null}
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums shrink-0">
                        {c.questionCount} {c.questionCount === 1 ? 'q' : 'qs'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-3">
              {validationIssue ? (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  {validationIssue}
                </p>
              ) : null}

              <Button
                className="w-full"
                size="lg"
                icon={Sparkles}
                loading={generating}
                disabled={Boolean(validationIssue)}
                onClick={handleStartInterview}
              >
                {generating ? 'Generating Tailored Questions...' : 'Generate & Start Interview'}
              </Button>
              <p className="text-[11px] text-center text-slate-400 leading-relaxed">
                Gemini validates exact counts, category alignment, and removes duplicate prompts before starting.
              </p>
            </div>
          </Card>
        </div>
      )}

      <CustomCategoryModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingCategory(null);
        }}
        initialCategory={editingCategory}
        onSave={handleSaveCustomCategory}
        saving={savingCategory}
      />
    </AppShell>
  );
};
