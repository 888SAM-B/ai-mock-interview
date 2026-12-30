import { motion } from 'framer-motion';

const barColor = (pct) => {
  if (pct >= 85) return 'bg-emerald-500';
  if (pct >= 70) return 'bg-indigo-600';
  if (pct >= 50) return 'bg-amber-500';
  return 'bg-rose-500';
};

export const ScoreBar = ({ label, value = 0, max = 100, suffix = '%', sublabel }) => {
  const safeVal = Math.min(max, Math.max(0, Number(value) || 0));
  const pct = max > 0 ? (safeVal / max) * 100 : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium text-slate-700 truncate">{label}</span>
          {sublabel ? <span className="text-slate-400 shrink-0">{sublabel}</span> : null}
        </div>
        <span className="font-semibold text-slate-900 tabular-nums shrink-0">
          {Number.isInteger(safeVal) ? safeVal : safeVal.toFixed(1)}
          {suffix}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${barColor(pct)}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  );
};
