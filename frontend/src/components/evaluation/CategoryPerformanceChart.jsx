import { Card } from '../common/Card';
import { Badge, getScoreTone } from '../common/Badge';
import { ScoreBar } from '../common/ScoreBar';

export const CategoryPerformanceChart = ({ categoryPerformance = [], title = 'Category-Wise Performance' }) => {
  if (!categoryPerformance.length) return null;

  return (
    <Card>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Weighted averages across built-in and custom interview categories
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {categoryPerformance.map((cat) => (
          <div key={cat.categoryKey} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-medium text-slate-800 truncate">{cat.categoryName}</span>
                {cat.isCustomCategory ? <Badge tone="violet">Custom</Badge> : null}
                <span className="text-xs text-slate-400">
                  {cat.answeredCount !== undefined
                    ? `${cat.answeredCount}/${cat.questionCount} answered`
                    : `${cat.totalQuestions} questions`}
                </span>
              </div>
              <Badge tone={getScoreTone(cat.averageScore)}>{cat.rating}</Badge>
            </div>
            <ScoreBar label="Average score" value={cat.averageScore} max={100} suffix="%" />
          </div>
        ))}
      </div>
    </Card>
  );
};
