import { motion } from 'framer-motion';

const getColor = (score) => {
  if (score >= 85) return { stroke: '#059669', text: 'text-emerald-700', track: '#d1fae5' };
  if (score >= 70) return { stroke: '#4f46e5', text: 'text-indigo-700', track: '#e0e7ff' };
  if (score >= 50) return { stroke: '#d97706', text: 'text-amber-700', track: '#fef3c7' };
  return { stroke: '#e11d48', text: 'text-rose-700', track: '#ffe4e6' };
};

export const ScoreRing = ({ score = 0, size = 124, strokeWidth = 10, label = 'Score' }) => {
  const safeScore = Math.min(100, Math.max(0, Number(score) || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (safeScore / 100) * circumference;
  const colors = getColor(safeScore);

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colors.track}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colors.stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`font-display font-bold leading-none ${size >= 110 ? 'text-3xl' : 'text-xl'} ${colors.text}`}>
          {Math.round(safeScore)}
        </span>
        <span className="text-[11px] font-medium text-slate-500 mt-1">{label}</span>
      </div>
    </div>
  );
};
