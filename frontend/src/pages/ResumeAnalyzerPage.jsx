import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles, Trash2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input, Textarea } from '../components/common/Input';
import { Badge, getScoreTone } from '../components/common/Badge';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { ResumeDropzone } from '../components/resume/ResumeDropzone';
import { resumeApi } from '../api/resumeApi';
import { getApiErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export const ResumeAnalyzerPage = () => {
  const navigate = useNavigate();
  const { appConfig } = useAuth();

  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [uploadPct, setUploadPct] = useState(0);

  const [savedAnalyses, setSavedAnalyses] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  const fetchList = async () => {
    try {
      const list = await resumeApi.list();
      setSavedAnalyses(list);
    } catch {
      // ignore list error gracefully
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFileError('');

    if (!file) {
      setFileError('Please select a PDF resume file to analyze.');
      return;
    }
    if (jobDescription.trim().length < 40) {
      setError('Please paste a detailed Job Description (at least 40 characters).');
      return;
    }

    const formData = new FormData();
    formData.append('resume', file);
    formData.append('title', title.trim());
    formData.append('companyName', companyName.trim());
    formData.append('jobDescription', jobDescription.trim());

    setSubmitting(true);
    setUploadPct(0);
    try {
      const record = await resumeApi.analyze(formData, (progressEvent) => {
        if (progressEvent.total) {
          setUploadPct(Math.round((progressEvent.loaded * 100) / progressEvent.total));
        }
      });
      navigate(`/resumes/${record._id}`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Resume analysis failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm('Delete this resume analysis and any linked mock interviews?')) return;
    try {
      await resumeApi.remove(id);
      setSavedAnalyses((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete analysis.'));
    }
  };

  return (
    <AppShell
      title="Smart Resume Analyzer"
      subtitle="Upload your resume PDF and paste the target Job Description to get an AI compatibility report with skill gaps and recommendations."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload & Analyze Form */}
        <Card className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-5">
            <ErrorBanner message={error} onDismiss={() => setError('')} />

            <ResumeDropzone
              file={file}
              maxSizeMb={appConfig?.maxResumeSizeMb || 5}
              error={fileError}
              onFileSelect={(selected, errMsg) => {
                setFile(selected);
                setFileError(errMsg);
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Target Role Title"
                placeholder="e.g., Full-Stack MERN Engineer"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
              />
              <Input
                label="Company Name (Optional)"
                placeholder="e.g., Stripe, Acme Corp"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                maxLength={100}
              />
            </div>

            <Textarea
              label="Job Description"
              placeholder="Paste the full job posting including responsibilities, required skills, and preferred qualifications..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              rows={9}
              required
              hint={`${jobDescription.trim().length} characters (minimum 40)`}
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <p className="text-xs text-slate-500">
                {submitting
                  ? uploadPct < 100
                    ? `Uploading PDF (${uploadPct}%)...`
                    : 'Parsing PDF & generating Gemini compatibility analysis...'
                  : 'Your PDF is stored privately and never exposed publicly.'}
              </p>
              <Button type="submit" loading={submitting} icon={Sparkles} size="lg">
                {submitting ? 'Analyzing Resume...' : 'Analyze Compatibility'}
              </Button>
            </div>
          </form>
        </Card>

        {/* Saved Analyses List */}
        <Card>
          <h2 className="text-sm font-semibold text-slate-900 mb-1">Your Saved Analyses</h2>
          <p className="text-xs text-slate-500 mb-4">Reopen past reports or launch interviews from them.</p>

          {loadingList ? (
            <p className="text-xs text-slate-400 py-6 text-center">Loading saved analyses...</p>
          ) : savedAnalyses.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
              No analyses saved yet. Submit your first resume on the left to get started.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
              {savedAnalyses.map((item) => (
                <Link
                  key={item._id}
                  to={`/resumes/${item._id}`}
                  className="group block rounded-xl border border-slate-200 p-3.5 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{item.title}</p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {item.companyName || item.originalFileName}
                      </p>
                    </div>
                    <Badge tone={getScoreTone(item.analysis?.matchScore ?? 0)}>
                      {item.analysis?.matchScore ?? 0}%
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100">
                    <span className="text-[11px] text-slate-400">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, item._id)}
                        className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete analysis"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-600" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
};
