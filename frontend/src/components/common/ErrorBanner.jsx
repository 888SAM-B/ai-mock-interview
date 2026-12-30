import { AlertCircle, X } from 'lucide-react';

export const ErrorBanner = ({ message, onDismiss, className = '' }) => {
  if (!message) return null;
  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 ${className}`}
    >
      <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-rose-600" />
      <p className="flex-1 leading-relaxed">{message}</p>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="text-rose-500 hover:text-rose-700 cursor-pointer shrink-0"
          aria-label="Dismiss error"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
};
