import { useRef, useState } from 'react';
import { FileCheck2, UploadCloud, X } from 'lucide-react';

const formatFileSize = (bytes) => {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const ResumeDropzone = ({ file, onFileSelect, maxSizeMb = 5, error }) => {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleCandidate = (candidate) => {
    if (!candidate) return;
    if (candidate.type !== 'application/pdf' && !candidate.name.toLowerCase().endsWith('.pdf')) {
      onFileSelect(null, 'Only PDF resume files (.pdf) are supported.');
      return;
    }
    if (candidate.size > maxSizeMb * 1024 * 1024) {
      onFileSelect(null, `File exceeds the ${maxSizeMb} MB limit.`);
      return;
    }
    onFileSelect(candidate, '');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    handleCandidate(dropped);
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-slate-700">Resume PDF</label>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-all cursor-pointer ${
          dragging
            ? 'border-indigo-500 bg-indigo-50/70'
            : file
            ? 'border-emerald-300 bg-emerald-50/40'
            : error
            ? 'border-rose-300 bg-rose-50/40'
            : 'border-slate-200 bg-slate-50/60 hover:border-indigo-300 hover:bg-indigo-50/30'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => handleCandidate(e.target.files?.[0])}
        />

        {file ? (
          <div className="flex items-center gap-4 w-full max-w-md justify-between bg-white rounded-xl border border-emerald-200 px-4 py-3 shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <FileCheck2 className="h-5 w-5" />
              </div>
              <div className="text-left min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">{file.name}</p>
                <p className="text-xs text-slate-500">{formatFileSize(file.size)} · PDF Ready</p>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onFileSelect(null, '');
                if (inputRef.current) inputRef.current.value = '';
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
              aria-label="Remove file"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            <div className="h-12 w-12 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-center text-indigo-600 mb-3">
              <UploadCloud className="h-6 w-6" />
            </div>
            <p className="text-sm font-medium text-slate-800">
              Drop your PDF resume here, or <span className="text-indigo-600 underline underline-offset-2">browse</span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Text-based PDF up to {maxSizeMb} MB · Parsed privately on the server
            </p>
          </>
        )}
      </div>
      {error ? <p className="text-xs text-rose-600">{error}</p> : null}
    </div>
  );
};
