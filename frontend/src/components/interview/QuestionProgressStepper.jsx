import { Check } from 'lucide-react';

export const QuestionProgressStepper = ({ questions, currentIndex, onSelect }) => {
  return (
    <div className="flex flex-wrap gap-2">
      {questions.map((q, idx) => {
        const isCurrent = idx === currentIndex;
        const isAnswered = Boolean(q.answered && String(q.answerText || '').trim().length > 0);
        return (
          <button
            key={q.questionId}
            type="button"
            onClick={() => onSelect(idx)}
            title={`Q${q.order}: ${q.categoryName}${isAnswered ? ' (Answered)' : ''}`}
            className={`h-9 min-w-9 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer border ${
              isCurrent
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/25'
                : isAnswered
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            {isAnswered && !isCurrent ? <Check className="h-3 w-3" /> : null}
            <span>{idx + 1}</span>
          </button>
        );
      })}
    </div>
  );
};
