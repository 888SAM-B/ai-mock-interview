import { motion } from 'framer-motion';
import { Card } from '../common/Card';

export const HistoryComparisonChart = ({ trend = [] }) => {
  if (!trend.length) return null;

  const height = 160;
  const width = 560;
  const padX = 28;
  const padY = 20;
  const chartW = width - padX * 2;
  const chartH = height - padY * 2;

  const points = trend.map((item, idx) => {
    const x = trend.length === 1 ? width / 2 : padX + (idx / (trend.length - 1)) * chartW;
    const y = padY + chartH - (Math.min(100, Math.max(0, item.score)) / 100) * chartH;
    return { x, y, ...item };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPath =
    points.length > 1
      ? `M ${points[0].x},${padY + chartH} ` +
        points.map((p) => `L ${p.x},${p.y}`).join(' ') +
        ` L ${points[points.length - 1].x},${padY + chartH} Z`
      : '';

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Performance Trend</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Overall deterministic scores across your last {trend.length} completed{' '}
            {trend.length === 1 ? 'interview' : 'interviews'}
          </p>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height + 24}`} className="w-full min-w-[360px] h-48">
          {/* Horizontal grid lines */}
          {[0, 25, 50, 75, 100].map((val) => {
            const y = padY + chartH - (val / 100) * chartH;
            return (
              <g key={val}>
                <line x1={padX} x2={width - padX} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                <text x={padX - 6} y={y + 3} fontSize="10" fill="#94a3b8" textAnchor="end">
                  {val}
                </text>
              </g>
            );
          })}

          {areaPath ? (
            <path d={areaPath} fill="url(#trendGrad)" />
          ) : null}

          <defs>
            <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {points.length > 1 ? (
            <motion.polyline
              fill="none"
              stroke="#4f46e5"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polyline}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8 }}
            />
          ) : null}

          {points.map((p, idx) => (
            <g key={idx}>
              <circle cx={p.x} cy={p.y} r="5" fill="#4f46e5" stroke="#ffffff" strokeWidth="2" />
              <text x={p.x} y={p.y - 10} fontSize="10" fontWeight="600" fill="#1e293b" textAnchor="middle">
                {Math.round(p.score)}%
              </text>
              <text x={p.x} y={height + 12} fontSize="10" fill="#64748b" textAnchor="middle">
                #{p.index}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </Card>
  );
};
