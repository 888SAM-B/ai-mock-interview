import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  CloudCheck,
  Flag,
  Send,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { Modal } from '../components/common/Modal';
import { VoiceControlBar } from '../components/interview/VoiceControlBar';
import { QuestionProgressStepper } from '../components/interview/QuestionProgressStepper';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { interviewApi } from '../api/interviewApi';
import { getApiErrorMessage } from '../api/axiosClient';

export const InterviewRoomPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answerDraft, setAnswerDraft] = useState('');
  const [answerSource, setAnswerSource] = useState('text');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState('idle'); // idle | saving | saved | error
  const [completing, setCompleting] = useState(false);
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const usedVoiceRef = useRef(false);
  const usedTypingRef = useRef(false);
  const questionStartRef = useRef(Date.now());
  const draftSaveTimerRef = useRef(null);

  const loadSession = useCallback(async () => {
    try {
      const data = await interviewApi.getById(id);
      if (data.status === 'completed') {
        navigate(`/interviews/${id}/results`, { replace: true });
        return;
      }
      setSession(data);
      const safeIdx = Math.min(
        Math.max(0, data.currentQuestionIndex || 0),
        Math.max(0, (data.questions?.length || 1) - 1)
      );
      setCurrentIndex(safeIdx);
      const q = data.questions?.[safeIdx];
      setAnswerDraft(q?.answerText || '');
      setAnswerSource(q?.answerSource || 'text');
      usedVoiceRef.current = q?.answerSource === 'voice' || q?.answerSource === 'mixed';
      usedTypingRef.current = q?.answerSource === 'text' || q?.answerSource === 'mixed';
      setElapsedSeconds(q?.timeSpentSeconds || 0);
      questionStartRef.current = Date.now();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load interview session.'));
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  // Track elapsed time on active question
  useEffect(() => {
    if (!session || session.status !== 'in_progress') return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [session, currentIndex]);

  const activeQuestion = session?.questions?.[currentIndex] || null;

  const computeSource = () => {
    if (usedVoiceRef.current && usedTypingRef.current) return 'mixed';
    if (usedVoiceRef.current) return 'voice';
    return 'text';
  };

  const speech = useSpeechRecognition({
    onFinalTranscript: (chunk) => {
      usedVoiceRef.current = true;
      setAnswerSource(computeSource());
      setAnswerDraft((prev) => {
        const spacer = prev && !prev.endsWith(' ') && !prev.endsWith('\n') ? ' ' : '';
        return `${prev}${spacer}${chunk}`;
      });
    },
  });

  const persistDraft = useCallback(
    async (text, source, submit = false, targetIndex = currentIndex) => {
      if (!session || !activeQuestion || session.status !== 'in_progress') return false;
      setSaveState('saving');
      try {
        const updated = await interviewApi.saveAnswer(session._id, activeQuestion.questionId, {
          answerText: text,
          answerSource: source,
          submit,
          timeSpentSeconds: elapsedSeconds,
          currentQuestionIndex: targetIndex,
        });
        setSession((prev) => {
          if (!prev) return prev;
          const nextQuestions = prev.questions.map((q) =>
            q.questionId === activeQuestion.questionId
              ? {
                  ...q,
                  answerText: updated.answerText,
                  answerSource: updated.answerSource,
                  answered: updated.answered,
                  submittedAt: updated.submittedAt,
                  timeSpentSeconds: elapsedSeconds,
                }
              : q
          );
          return {
            ...prev,
            questions: nextQuestions,
            answeredCount: updated.answeredCount,
            currentQuestionIndex: updated.currentQuestionIndex,
            lastSavedAt: updated.lastSavedAt,
          };
        });
        setSaveState('saved');
        return true;
      } catch (err) {
        setSaveState('error');
        setError(getApiErrorMessage(err, 'Failed to save your answer.'));
        return false;
      }
    },
    [session, activeQuestion, currentIndex, elapsedSeconds]
  );

  // Debounced auto-save draft for seamless page-refresh session recovery
  useEffect(() => {
    if (!session || !activeQuestion || session.status !== 'in_progress') return;
    if (answerDraft === (activeQuestion.answerText || '')) return;

    if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);
    draftSaveTimerRef.current = setTimeout(() => {
      persistDraft(answerDraft, computeSource(), false, currentIndex);
    }, 1400);

    return () => {
      if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);
    };
  }, [answerDraft, activeQuestion, session, currentIndex, persistDraft]);

  const jumpToQuestion = async (nextIdx) => {
    if (!session || nextIdx === currentIndex || nextIdx < 0 || nextIdx >= session.questions.length) return;
    if (speech.isListening) speech.stop();
    if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);

    if (activeQuestion && answerDraft !== (activeQuestion.answerText || '')) {
      await persistDraft(answerDraft, computeSource(), answerDraft.trim().length > 0, nextIdx);
    } else {
      interviewApi.updateProgress(session._id, nextIdx).catch(() => {});
    }

    const nextQ = session.questions[nextIdx];
    setCurrentIndex(nextIdx);
    setAnswerDraft(nextQ?.answerText || '');
    setAnswerSource(nextQ?.answerSource || 'text');
    usedVoiceRef.current = nextQ?.answerSource === 'voice' || nextQ?.answerSource === 'mixed';
    usedTypingRef.current = nextQ?.answerSource === 'text' || nextQ?.answerSource === 'mixed';
    setElapsedSeconds(nextQ?.timeSpentSeconds || 0);
    setSaveState('idle');
    questionStartRef.current = Date.now();
  };

  const handleSaveAndNext = async () => {
    if (!activeQuestion) return;
    if (speech.isListening) speech.stop();
    if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);

    setSaving(true);
    setError('');
    const isLast = currentIndex >= session.questions.length - 1;
    const ok = await persistDraft(
      answerDraft,
      computeSource(),
      answerDraft.trim().length > 0,
      isLast ? currentIndex : currentIndex + 1
    );
    setSaving(false);

    if (!ok) return;
    if (isLast) {
      setFinishModalOpen(true);
    } else {
      const nextIdx = currentIndex + 1;
      const nextQ = session.questions[nextIdx];
      setCurrentIndex(nextIdx);
      setAnswerDraft(nextQ?.answerText || '');
      setAnswerSource(nextQ?.answerSource || 'text');
      usedVoiceRef.current = nextQ?.answerSource === 'voice' || nextQ?.answerSource === 'mixed';
      usedTypingRef.current = nextQ?.answerSource === 'text' || nextQ?.answerSource === 'mixed';
      setElapsedSeconds(nextQ?.timeSpentSeconds || 0);
      setSaveState('saved');
    }
  };

  const handleCompleteInterview = async () => {
    if (!session) return;
    if (speech.isListening) speech.stop();
    if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);

    setCompleting(true);
    setError('');
    try {
      // Save active draft before evaluating
      if (activeQuestion && answerDraft !== (activeQuestion.answerText || '')) {
        await persistDraft(answerDraft, computeSource(), answerDraft.trim().length > 0, currentIndex);
      }
      await interviewApi.complete(session._id);
      navigate(`/interviews/${session._id}/results`, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'AI evaluation failed. Your answers are safely saved — please retry.'));
      setFinishModalOpen(false);
    } finally {
      setCompleting(false);
    }
  };

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const answeredCount = session?.questions?.filter((q) => {
    if (q.questionId === activeQuestion?.questionId) {
      return answerDraft.trim().length > 0;
    }
    return q.answered && String(q.answerText || '').trim().length > 0;
  }).length || 0;

  const progressPct = session?.totalQuestions
    ? Math.round((answeredCount / session.totalQuestions) * 100)
    : 0;

  return (
    <AppShell
      title={session?.title || 'Mock Interview Room'}
      subtitle={
        session
          ? `${session.targetRole} · ${session.totalQuestions} tailored questions · Progress auto-saves to MongoDB`
          : ''
      }
      actions={
        session && session.status === 'in_progress' ? (
          <Button
            variant="emerald"
            icon={Flag}
            onClick={() => setFinishModalOpen(true)}
            disabled={completing}
          >
            Finish &amp; Evaluate
          </Button>
        ) : null
      }
    >
      {loading ? (
        <LoadingSpinner label="Recovering your interview session..." />
      ) : !session ? (
        <ErrorBanner message={error || 'Interview session not found.'} />
      ) : (
        <div className="space-y-6">
          <ErrorBanner message={error} onDismiss={() => setError('')} />

          {/* Progress Bar + Stepper */}
          <Card padding="p-5" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-900">
                  Question {currentIndex + 1} of {session.totalQuestions}
                </span>
                <Badge tone="indigo">{answeredCount} answered ({progressPct}%)</Badge>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="h-3.5 w-3.5" />
                  {formatTimer(elapsedSeconds)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CloudCheck className="h-3.5 w-3.5 text-emerald-600" />
                  {saveState === 'saving'
                    ? 'Saving...'
                    : saveState === 'saved'
                    ? 'Saved'
                    : saveState === 'error'
                    ? 'Save failed'
                    : 'Auto-save ready'}
                </span>
              </div>
            </div>

            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <QuestionProgressStepper
              questions={session.questions}
              currentIndex={currentIndex}
              onSelect={jumpToQuestion}
            />
          </Card>

          {/* Active Question Card */}
          <AnimatePresence mode="wait">
            {activeQuestion ? (
              <motion.div
                key={activeQuestion.questionId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <Card className="space-y-6">
                  {/* Question Header */}
                  <div className="space-y-3 border-b border-slate-100 pb-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={activeQuestion.isCustomCategory ? 'violet' : 'indigo'}>
                        {activeQuestion.categoryName}
                      </Badge>
                      <Badge tone="slate" className="capitalize">
                        {activeQuestion.difficulty}
                      </Badge>
                      {activeQuestion.isCustomCategory ? <Badge tone="slate">Custom Category</Badge> : null}
                    </div>
                    <h2 className="text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed">
                      {activeQuestion.prompt}
                    </h2>
                    {activeQuestion.intent ? (
                      <p className="text-xs text-slate-500 flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                        <span>Interviewer focus: {activeQuestion.intent}</span>
                      </p>
                    ) : null}
                  </div>

                  {/* Voice Control Bar */}
                  <VoiceControlBar
                    isSupported={speech.isSupported}
                    isListening={speech.isListening}
                    interimTranscript={speech.interimTranscript}
                    error={speech.error}
                    permissionState={speech.permissionState}
                    onStart={speech.start}
                    onStop={speech.stop}
                    onClearError={speech.clearError}
                    disabled={completing}
                  />

                  {/* Editable Answer Box */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="answer-textarea" className="font-medium text-slate-700">
                        Your Answer (type directly or edit voice transcript)
                      </label>
                      <span className="text-slate-400 tabular-nums">
                        {answerDraft.trim().split(/\s+/).filter(Boolean).length} words · Source:{' '}
                        <span className="capitalize font-medium text-slate-600">{answerSource}</span>
                      </span>
                    </div>
                    <textarea
                      id="answer-textarea"
                      rows={8}
                      value={answerDraft}
                      onChange={(e) => {
                        usedTypingRef.current = true;
                        setAnswerSource(computeSource());
                        setAnswerDraft(e.target.value);
                      }}
                      placeholder="Structure your answer clearly: state your approach, explain concrete technical choices or examples from your projects, and discuss trade-offs..."
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-900 leading-relaxed placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-y"
                    />
                  </div>

                  {/* Action Footer */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                    <Button
                      variant="secondary"
                      icon={ArrowLeft}
                      disabled={currentIndex === 0 || saving || completing}
                      onClick={() => jumpToQuestion(currentIndex - 1)}
                    >
                      Previous
                    </Button>

                    <div className="flex items-center gap-2.5 justify-end flex-wrap">
                      <Button
                        variant="ghost"
                        icon={CheckCircle2}
                        loading={saving}
                        onClick={() =>
                          persistDraft(
                            answerDraft,
                            computeSource(),
                            answerDraft.trim().length > 0,
                            currentIndex
                          )
                        }
                      >
                        Save Answer
                      </Button>

                      {currentIndex < session.questions.length - 1 ? (
                        <Button
                          iconRight={ArrowRight}
                          loading={saving}
                          onClick={handleSaveAndNext}
                        >
                          Save &amp; Next
                        </Button>
                      ) : (
                        <Button
                          variant="emerald"
                          icon={Send}
                          loading={saving}
                          onClick={handleSaveAndNext}
                        >
                          Save &amp; Finish
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      )}

      {/* Finish Confirmation Modal */}
      <Modal
        open={finishModalOpen}
        onClose={() => !completing && setFinishModalOpen(false)}
        title="Submit Interview for AI Evaluation?"
        subtitle="Gemini will evaluate every answer across 5 criteria and our backend will compute deterministic category-wise and overall scores."
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between text-sm">
            <span className="text-slate-600">Questions answered</span>
            <span className="font-bold text-slate-900">
              {answeredCount} / {session?.totalQuestions || 0}
            </span>
          </div>
          {session && answeredCount < session.totalQuestions ? (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
              You have {session.totalQuestions - answeredCount} unanswered question(s). Unanswered questions receive a score of 0.
            </p>
          ) : null}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setFinishModalOpen(false)} disabled={completing}>
              Keep Practicing
            </Button>
            <Button variant="emerald" icon={Sparkles} loading={completing} onClick={handleCompleteInterview}>
              {completing ? 'Evaluating Answers...' : 'Evaluate Now'}
            </Button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
};
