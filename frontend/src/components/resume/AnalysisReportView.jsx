import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Lightbulb,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { Card } from '../common/Card';
import { Badge, getScoreTone } from '../common/Badge';
import { ScoreRing } from '../common/ScoreRing';

export const AnalysisReportView = ({ record }) => {
  const analysis = record?.analysis;
  if (!analysis) return null;

  const scoreTone = getScoreTone(analysis.matchScore);
  const verdictLabel =
    analysis.matchScore >= 85
      ? 'Strong Fit'
      : analysis.matchScore >= 70
      ? 'Good Alignment'
      : analysis.matchScore >= 50
      ? 'Partial Match'
      : 'Major Gaps';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      {/* Hero Summary Card */}
      <Card className="bg-gradient-to-br from-white via-white to-indigo-50/40">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          <ScoreRing score={analysis.matchScore} size={132} strokeWidth={11} label="Match" />
          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={scoreTone}>{verdictLabel}</Badge>
              {record.companyName ? <Badge tone="slate">{record.companyName}</Badge> : null}
              {record.pageCount ? (
                <Badge tone="slate">
                  {record.pageCount} {record.pageCount === 1 ? 'page' : 'pages'}
                </Badge>
              ) : null}
            </div>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{analysis.summary}</p>
            {analysis.experienceAlignment ? (
              <div className="flex items-start gap-2.5 text-xs text-slate-600 bg-slate-50/90 border border-slate-100 rounded-xl px-3.5 py-2.5">
                <Compass className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-800">Experience Alignment:</strong>{' '}
                  {analysis.experienceAlignment}
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </Card>

      {/* Matched Skills vs Skill Gaps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Matched Skills</h3>
              <p className="text-xs text-slate-500">
                {analysis.matchedSkills?.length || 0} skills verified in your resume
              </p>
            </div>
          </div>
          {analysis.matchedSkills?.length ? (
            <div className="flex flex-wrap gap-2">
              {analysis.matchedSkills.map((skill) => (
                <Badge key={skill} tone="emerald">
                  {skill}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No directly matched skills detected.</p>
          )}
        </Card>

        <Card>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="h-8 w-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Skill Gaps</h3>
              <p className="text-xs text-slate-500">
                {analysis.skillGaps?.length || 0} requirements missing or underrepresented
              </p>
            </div>
          </div>
          {analysis.skillGaps?.length ? (
            <div className="flex flex-wrap gap-2">
              {analysis.skillGaps.map((gap) => (
                <Badge key={gap} tone="amber">
                  {gap}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-xs text-emerald-700">Great coverage — no major skill gaps flagged.</p>
          )}
        </Card>
      </div>

      {/* Strengths & Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="h-8 w-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <TrendingUp className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900">Key Strengths</h3>
          </div>
          <ul className="space-y-2.5">
            {(analysis.strengths || []).map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                <span className="h-5 w-5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-semibold shrink-0 mt-0.5">
                  ✓
                </span>
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="h-8 w-8 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center">
              <Lightbulb className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900">Actionable Recommendations</h3>
          </div>
          <ul className="space-y-2.5">
            {(analysis.recommendations || []).map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                <span className="h-5 w-5 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Focus Areas & ATS Tips */}
      {(analysis.suggestedFocusAreas?.length > 0 || analysis.atsFeedback?.length > 0) ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {analysis.suggestedFocusAreas?.length > 0 ? (
            <Card>
              <div className="flex items-center gap-2.5 mb-3">
                <Target className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-semibold text-slate-900">Suggested Interview Focus Areas</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {analysis.suggestedFocusAreas.map((topic) => (
                  <Badge key={topic} tone="indigo">
                    {topic}
                  </Badge>
                ))}
              </div>
            </Card>
          ) : null}

          {analysis.atsFeedback?.length > 0 ? (
            <Card>
              <div className="flex items-center gap-2.5 mb-3">
                <Sparkles className="h-4 w-4 text-slate-600" />
                <h3 className="text-sm font-semibold text-slate-900">ATS & Keyword Tips</h3>
              </div>
              <ul className="space-y-2">
                {analysis.atsFeedback.map((tip, idx) => (
                  <li key={idx} className="text-xs text-slate-600 leading-relaxed flex items-start gap-2">
                    <span className="text-indigo-500 font-bold">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      ) : null}
    </motion.div>
  );
};
