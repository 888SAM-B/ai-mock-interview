import { Mic, MicOff, Radio, ShieldAlert } from 'lucide-react';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';

export const VoiceControlBar = ({
  isSupported,
  isListening,
  interimTranscript,
  error,
  permissionState,
  onStart,
  onStop,
  onClearError,
  disabled = false,
}) => {
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {isListening ? (
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
            </span>
          ) : (
            <Radio className="h-4 w-4 text-slate-400 shrink-0" />
          )}
          <div className="text-xs min-w-0">
            <span className="font-medium text-slate-800">
              {isListening ? 'Listening — speak clearly into your microphone' : 'Voice-to-Text Input'}
            </span>
            {!isSupported ? (
              <span className="block text-amber-700">
                Browser speech recognition unavailable (use Chrome, Edge, or Safari).
              </span>
            ) : permissionState === 'denied' ? (
              <span className="block text-rose-600">
                Microphone blocked in browser permissions.
              </span>
            ) : (
              <span className="block text-slate-500">
                Transcribed speech appends directly to the editable answer box.
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {permissionState === 'denied' ? (
            <Badge tone="rose">
              <ShieldAlert className="h-3 w-3" />
              Mic Blocked
            </Badge>
          ) : null}

          {isListening ? (
            <Button variant="danger" size="sm" icon={MicOff} onClick={onStop}>
              Stop Recording
            </Button>
          ) : (
            <Button
              variant="subtle"
              size="sm"
              icon={Mic}
              onClick={onStart}
              disabled={!isSupported || disabled}
            >
              Start Voice Input
            </Button>
          )}
        </div>
      </div>

      {isListening && interimTranscript ? (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-3.5 py-2 text-xs text-indigo-800 italic">
          <span className="font-semibold not-italic mr-1.5">Hearing:</span>
          {interimTranscript}
        </div>
      ) : null}

      {error ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
          <span>{error}</span>
          {onClearError ? (
            <button
              type="button"
              onClick={onClearError}
              className="text-amber-700 hover:underline font-medium cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
