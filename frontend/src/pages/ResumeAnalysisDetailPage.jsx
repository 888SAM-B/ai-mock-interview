import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Mic, Trash2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/common/Button';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { Card } from '../components/common/Card';
import { AnalysisReportView } from '../components/resume/AnalysisReportView';
import { resumeApi } from '../api/resumeApi';
import { getApiErrorMessage } from '../api/axiosClient';

export const ResumeAnalysisDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await resumeApi.getById(id);
        if (active) setRecord(data);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Unable to load resume analysis.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleDownload = async () => {
    if (!record) return;
    setDownloading(true);
    try {
      await resumeApi.downloadFile(record._id, record.originalFileName || 'resume.pdf');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to download resume PDF.'));
    } finally {
      setDownloading(false);
    }
  };

  const handleDelete = async () => {
    if (!record) return;
    if (!window.confirm('Delete this resume analysis and its linked mock interviews?')) return;
    try {
      await resumeApi.remove(record._id);
      navigate('/resumes/analyze', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete resume analysis.'));
    }
  };

  return (
    <AppShell
      title={record?.title || 'Resume Analysis'}
      subtitle={
        record
          ? `${record.originalFileName} · Analyzed on ${new Date(record.analyzedAt || record.createdAt).toLocaleString()}`
          : ''
      }
      actions={
        record ? (
          <>
            <Link to="/resumes/analyze">
              <Button variant="ghost" icon={ArrowLeft}>
                Back
              </Button>
            </Link>
            <Button variant="secondary" icon={Download} loading={downloading} onClick={handleDownload}>
              Download PDF
            </Button>
            <Button variant="ghost" icon={Trash2} onClick={handleDelete} className="text-rose-600 hover:bg-rose-50">
              Delete
            </Button>
            <Link to={`/interviews/setup?resumeId=${record._id}`}>
              <Button icon={Mic}>Start Mock Interview</Button>
            </Link>
          </>
        ) : null
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading analysis report..." />
      ) : error ? (
        <ErrorBanner message={error} />
      ) : (
        <div className="space-y-6">
          <AnalysisReportView record={record} />

          <Card>
            <details className="group">
              <summary className="text-sm font-semibold text-slate-900 cursor-pointer list-none flex items-center justify-between">
                <span>View Submitted Job Description</span>
                <span className="text-xs text-indigo-600 group-open:hidden">Show</span>
                <span className="text-xs text-indigo-600 hidden group-open:inline">Hide</span>
              </summary>
              <p className="mt-4 text-xs text-slate-600 leading-relaxed whitespace-pre-wrap border-t border-slate-100 pt-4">
                {record.jobDescription}
              </p>
            </details>
          </Card>
        </div>
      )}
    </AppShell>
  );
};
