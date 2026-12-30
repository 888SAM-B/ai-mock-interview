import { useEffect, useRef, useState } from 'react';

const GOOGLE_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

const loadGoogleScript = () => {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve(window.google);
      return;
    }
    const existing = document.querySelector(`script[src="${GOOGLE_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google));
      existing.addEventListener('error', reject);
      return;
    }
    const script = document.createElement('script');
    script.src = GOOGLE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = reject;
    document.head.appendChild(script);
  });
};

export const GoogleSignInButton = ({ onCredential, onError, enabled }) => {
  const containerRef = useRef(null);
  const [scriptError, setScriptError] = useState(false);
  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  const isAvailable = Boolean(enabled && clientId);

  useEffect(() => {
    if (!isAvailable || !containerRef.current) return;
    let cancelled = false;

    loadGoogleScript()
      .then((google) => {
        if (cancelled || !google?.accounts?.id || !containerRef.current) return;
        google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response?.credential) {
              onCredential?.(response.credential);
            } else {
              onError?.('Google Sign-In did not return a valid credential.');
            }
          },
        });
        containerRef.current.innerHTML = '';
        google.accounts.id.renderButton(containerRef.current, {
          theme: 'outline',
          size: 'large',
          width: containerRef.current.offsetWidth || 320,
          text: 'continue_with',
          shape: 'pill',
        });
      })
      .catch(() => {
        if (!cancelled) setScriptError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [isAvailable, clientId, onCredential, onError]);

  if (!isAvailable) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-2.5 text-center text-xs text-slate-500">
        Google Sign-In activates once <code className="font-mono text-slate-700">GOOGLE_CLIENT_ID</code> and{' '}
        <code className="font-mono text-slate-700">VITE_GOOGLE_CLIENT_ID</code> are configured.
      </div>
    );
  }

  if (scriptError) {
    return (
      <p className="text-xs text-center text-rose-600">
        Could not load Google Identity Services. Please check your network or use email sign-in.
      </p>
    );
  }

  return <div ref={containerRef} className="w-full flex justify-center min-h-[44px]" />;
};
