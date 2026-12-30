import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Lightbulb,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Badge, getScoreTone } from '../common/Badge';
import { ScoreBar } from '../common/ScoreBar';

const CRITERIA_LABELS = [
  { key: 'technicalCorrectness', label: 'Technical Correctness', weight: '30%' },
  { key: 'relevance', label: 'Relevance', weight: '20%' },
  { key: 'depthOfUnderstanding', label: 'Depth of Understanding', weight: '20%' },
  { key: 'problemSolving', label: 'Problem-Solving', weight: '15%' },
  { key: 'communicationClarity', label: 'Communication & Clarity', weight: '15%' },
];

export const QuestionEvaluationCard = ({ item, defaultOpen = false }) => {
  const [open, setOpen] = useState(defaultOpen);
  const tone = getScoreTone(item.score);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-5 py-4 flex items-start justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
      >
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-400">Q{item.order}</span>
            <Badge tone={item.isCustomCategory ? 'violet' : 'slate'}>{item.categoryName}</Badge>
            <Badge tone="slate" className="capitalize">
              {item.difficulty}
            </Badge>
            {!item.wasAnswered ? <Badge tone="rose">Skipped</Badge> : null}
          </div>
          <p className="text-sm font-medium text-slate-900 leading-snug">{item.prompt}</p>
        </div>

        <div className="flex items-center gap-3 shrink-0 pt-0.5">
          <Badge tone={tone} className="text-sm font-bold px-3 py-1">
            {item.score}/100
          </Badge>
          <ChevronDown
            className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </div>
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-slate-100"
          >
            <div className="p-5 space-y-5 bg-slate-50/40">
              {/* Candidate Answer */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Your Answer
                </h4>
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {item.answerText?.trim() ? item.answerText : 'No answer submitted.'}
                </div>
              </div>

              {/* Criteria Breakdown */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  Criteria Breakdown (0–10 Scale)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-white border border-slate-200 rounded-xl p-4">
                  {CRITERIA_LABELS.map(({ key, label, weight }) => (
                    <ScoreBar
                      key={key}
                      label={label}
                      sublabel={weight}
                      value={item.criteriaScores?.[key] ?? 0}
                      max={10}
                      suffix="/10"
                    />
                  ))}
                </div>
              </div>

              {/* Constructive Feedback */}
              <div className="rounded-xl bg-indigo-50/60 border border-indigo-100 p-4">
                <h4 className="text-xs font-semibold text-indigo-800 uppercase tracking-wider mb-1.5">
                  Constructive Feedback
                </h4>
                <p className="text-sm text-slate-800 leading-relaxed">{item.constructiveFeedback}</p>
              </div>

              {/* Positives / Missing / Incorrect */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Positive Aspects</span>
                  </div>
                  {item.positiveAspects?.length ? (
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {item.positiveAspects.map((p, i) => (
                        <li key={i} className="leading-relaxed">• {p}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-400">None highlighted.</p>
                  )}
                </div>

                <div className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>Missing Concepts</span>
                  </div>
                  {item.missingConcepts?.length ? (
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {item.missingConcepts.map((m, i) => (
                        <li key={i} className="leading-relaxed">• {m}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-emerald-600">No major omissions.</p>
                  )}
                </div>

                <div className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Incorrect Concepts</span>
                  </div>
                  {item.incorrectConcepts?.length ? (
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {item.incorrectConcepts.map((x, i) => (
                        <li key={i} className="leading-relaxed">• {x}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-emerald-600">No factual errors flagged.</p>
                  )}
                </div>
              </div>

              {/* Improvement Suggestions & Stronger Answer Guidance */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {item.improvementSuggestions?.length ? (
                  <div className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                      <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                      <span>How to Improve</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {item.improvementSuggestions.map((s, i) => (
                        <li key={i} className="leading-relaxed">• {s}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {item.strongerAnswerGuidance ? (
                  <div className="rounded-xl bg-emerald-50/50 border border-emerald-200/70 p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Stronger-Answer Guidance</span>
                    </div>
                    <p className="text-xs text-emerald-950/90 leading-relaxed">
                      {item.strongerAnswerGuidance}
                    </p>
                  </div>
                ) : null}
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};
