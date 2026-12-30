import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Menu, Sparkles } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { useAuth } from '../../context/AuthContext';

export const AppShell = ({ children, title, subtitle, actions }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { appConfig } = useAuth();

  return (
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile top bar */}
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/dashboard" className="flex items-center gap-2 font-display font-bold text-slate-900">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <span>IntervAI</span>
          </Link>
          <div className="w-9" />
        </header>

        {!appConfig?.geminiConfigured ? (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-8 py-2.5 flex items-center gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>
              <strong>GEMINI_API_KEY</strong> is not configured on the backend yet. Add it to{' '}
              <code className="font-mono bg-amber-100 px-1 rounded">backend/.env</code> and restart the server to enable AI analysis, question generation, and evaluation.
            </span>
          </div>
        ) : null}

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8">
          {title || actions ? (
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <div className="min-w-0">
                {title ? (
                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                    {title}
                  </h1>
                ) : null}
                {subtitle ? (
                  <p className="text-sm text-slate-500 mt-1 max-w-2xl">{subtitle}</p>
                ) : null}
              </div>
              {actions ? <div className="flex items-center gap-2.5 shrink-0 flex-wrap">{actions}</div> : null}
            </div>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
};
