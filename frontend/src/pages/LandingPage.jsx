import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileSearch,
  Mic,
  ShieldCheck,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';

const STEPS = [
  {
    step: '01',
    title: 'Smart Resume Analysis',
    desc: 'Upload your PDF resume and target job description. Gemini parses fit, matched skills, skill gaps, strengths, and concrete ATS recommendations.',
    icon: FileSearch,
    accent: 'bg-indigo-50 text-indigo-600',
  },
  {
    step: '02',
    title: 'Customizable Mock Interviews',
    desc: 'Toggle built-in categories, add your own custom topics, set exact question counts, and answer via typing or live Web Speech voice transcription.',
    icon: SlidersHorizontal,
    accent: 'bg-violet-50 text-violet-600',
  },
  {
    step: '03',
    title: 'Deterministic AI Scorecard',
    desc: 'Every answer is evaluated across 5 criteria. Our backend computes reliable category-wise and overall scores with actionable stronger-answer guidance.',
    icon: BarChart3,
    accent: 'bg-emerald-50 text-emerald-600',
  },
];

export const LandingPage = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shadow-indigo-600/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="font-display font-bold text-lg text-slate-900">IntervAI</span>
          </Link>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button iconRight={ArrowRight}>Go to Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost">Sign in</Button>
                </Link>
                <Link to="/register">
                  <Button iconRight={ArrowRight}>Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-grid-pattern border-b border-slate-100">
        <div className="absolute inset-0 bg-gradient-to-b from-white/40 via-white/75 to-white pointer-events-none" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 sm:pt-24 sm:pb-28 text-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-3xl mx-auto space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium ring-1 ring-inset ring-indigo-600/15">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Powered by Google Gemini &amp; Web Speech API</span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.08]">
              Turn every job description into your{' '}
              <span className="text-indigo-600">unfair interview advantage</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Analyze your resume compatibility against real roles, run tailored mock interviews with custom categories and voice transcription, and get rigorous question-level scorecards.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link to={isAuthenticated ? '/resumes/analyze' : '/register'}>
                <Button size="lg" iconRight={ArrowRight}>
                  {isAuthenticated ? 'Analyze a Resume' : 'Start Free Practice'}
                </Button>
              </Link>
              <Link to={isAuthenticated ? '/dashboard' : '/login'}>
                <Button size="lg" variant="secondary">
                  {isAuthenticated ? 'Open Workspace' : 'Sign in to Account'}
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Private PDF processing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mic className="h-4 w-4 text-indigo-600" />
                Live Voice-to-Text + editing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-violet-600" />
                Deterministic backend scoring
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3-Step Pipeline */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            One unified workflow from resume to offer readiness
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            Every interview session adapts dynamically to your actual background, projects, and skill gaps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STEPS.map(({ step, title, desc, icon: Icon, accent }, idx) => (
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all"
            >
              <div className="flex items-center justify-between mb-5">
                <div className={`h-11 w-11 rounded-xl flex items-center justify-center ${accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-display font-bold text-2xl text-slate-200">{step}</span>
              </div>
              <h3 className="text-base font-semibold text-slate-900 mb-2">{title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-100 py-8 bg-slate-50/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>IntervAI — Smart Resume Analyzer &amp; Mock Interview Platform</span>
          <span>Built with MERN Stack, Tailwind CSS, Web Speech API &amp; Google Gemini</span>
        </div>
      </footer>
    </div>
  );
};
