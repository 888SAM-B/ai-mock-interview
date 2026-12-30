const TONES = {
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-600/15',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  amber: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  rose: 'bg-rose-50 text-rose-700 ring-rose-600/15',
  slate: 'bg-slate-100 text-slate-700 ring-slate-500/15',
  violet: 'bg-violet-50 text-violet-700 ring-violet-600/15',
};

export const Badge = ({ children, tone = 'slate', className = '' }) => {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ring-inset whitespace-nowrap ${
        TONES[tone] || TONES.slate
      } ${className}`}
    >
      {children}
    </span>
  );
};

export const getScoreTone = (score) => {
  if (score >= 85) return 'emerald';
  if (score >= 70) return 'indigo';
  if (score >= 50) return 'amber';
  return 'rose';
};

export const getStatusTone = (status) => {
  switch (status) {
    case 'completed':
      return 'emerald';
    case 'in_progress':
      return 'indigo';
    case 'generating':
    case 'evaluating':
      return 'amber';
    case 'failed':
      return 'rose';
    default:
      return 'slate';
  }
};
