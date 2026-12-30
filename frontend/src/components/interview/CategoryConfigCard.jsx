import { Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '../common/Badge';

export const CategoryConfigCard = ({
  category,
  onToggle,
  onCountChange,
  onEdit,
  onDelete,
  maxCount = 10,
}) => {
  const { name, description, isCustom, enabled, questionCount } = category;

  return (
    <div
      className={`rounded-2xl border p-4 transition-all duration-150 ${
        enabled
          ? 'bg-white border-indigo-200 shadow-xs ring-1 ring-indigo-500/10'
          : 'bg-slate-50/70 border-slate-200 opacity-80'
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => onToggle(category.key)}
            className={`mt-0.5 relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
              enabled ? 'bg-indigo-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform ${
                enabled ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className={`text-sm font-semibold ${enabled ? 'text-slate-900' : 'text-slate-600'}`}>
                {name}
              </h4>
              <Badge tone={isCustom ? 'violet' : 'slate'}>
                {isCustom ? 'Custom' : 'Default'}
              </Badge>
            </div>
            {description ? (
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{description}</p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isCustom ? (
            <div className="flex items-center gap-1 mr-1">
              <button
                type="button"
                onClick={() => onEdit?.(category)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                title="Edit custom category"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDelete?.(category)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                title="Delete custom category"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}

          <div
            className={`flex items-center rounded-xl border bg-white ${
              enabled ? 'border-slate-200' : 'border-slate-200/60 opacity-50 pointer-events-none'
            }`}
          >
            <button
              type="button"
              onClick={() => onCountChange(category.key, Math.max(1, questionCount - 1))}
              disabled={!enabled || questionCount <= 1}
              className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
              aria-label={`Decrease ${name} questions`}
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-8 text-center text-sm font-semibold text-slate-900 tabular-nums">
              {enabled ? questionCount : 0}
            </span>
            <button
              type="button"
              onClick={() => onCountChange(category.key, Math.min(maxCount, questionCount + 1))}
              disabled={!enabled || questionCount >= maxCount}
              className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
              aria-label={`Increase ${name} questions`}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
