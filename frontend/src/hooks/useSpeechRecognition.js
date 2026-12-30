import { useCallback, useEffect, useRef, useState } from 'react';

const getSpeechRecognitionConstructor = () => {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

/**
 * Custom React hook wrapping the Web Speech API with microphone permission handling,
 * interim live transcript streaming, and clean final-segment callbacks for manual editing.
 */
export const useSpeechRecognition = ({ onFinalTranscript, lang = 'en-US' } = {}) => {
  const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
  const isSupported = Boolean(SpeechRecognitionCtor);

  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState('');
  const [permissionState, setPermissionState] = useState('prompt'); // prompt | granted | denied

  const recognitionRef = useRef(null);
  const manualStopRef = useRef(false);
  const onFinalRef = useRef(onFinalTranscript);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  // Query microphone permission status if browser supports Permissions API
  useEffect(() => {
    if (!navigator?.permissions?.query) return;
    let statusObj = null;
    navigator.permissions
      .query({ name: 'microphone' })
      .then((res) => {
        statusObj = res;
        setPermissionState(res.state);
        res.onchange = () => setPermissionState(res.state);
      })
      .catch(() => {
        // Silently ignore on browsers that do not expose microphone permission query
      });
    return () => {
      if (statusObj) statusObj.onchange = null;
    };
  }, []);

  const stop = useCallback(() => {
    manualStopRef.current = true;
    setInterimTranscript('');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
    }
    setIsListening(false);
  }, []);

  const start = useCallback(async () => {
    setError('');
    if (!isSupported) {
      setError(
        'Voice-to-text is not supported in this browser. Please use Chrome, Edge, or Safari, or type your answer manually.'
      );
      return false;
    }

    // Proactively request mic permission so errors are crystal clear
    if (navigator?.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
        setPermissionState('granted');
      } catch (permErr) {
        setPermissionState('denied');
        const msg =
          permErr?.name === 'NotAllowedError'
            ? 'Microphone access was denied. Enable microphone permissions in your browser settings to use voice input.'
            : permErr?.name === 'NotFoundError'
            ? 'No microphone was detected on this device.'
            : 'Unable to access microphone. Check your device settings.';
        setError(msg);
        return false;
      }
    }

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }

      const recognition = new SpeechRecognitionCtor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = lang;

      manualStopRef.current = false;

      recognition.onstart = () => {
        setIsListening(true);
        setError('');
      };

      recognition.onresult = (event) => {
        let interim = '';
        let finalChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result[0]?.transcript || '';
          if (result.isFinal) {
            finalChunk += `${text} `;
          } else {
            interim += text;
          }
        }
        setInterimTranscript(interim.trim());
        if (finalChunk.trim() && typeof onFinalRef.current === 'function') {
          onFinalRef.current(finalChunk.trim());
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'aborted' || event.error === 'no-speech') {
          return;
        }
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setPermissionState('denied');
          setError('Microphone permission was blocked. Allow mic access in your browser bar and try again.');
        } else if (event.error === 'network') {
          setError('Speech recognition network error. Check your connection or type your answer manually.');
        } else {
          setError(`Voice recognition error: ${event.error}. You can continue typing manually.`);
        }
        setIsListening(false);
        setInterimTranscript('');
      };

      recognition.onend = () => {
        setInterimTranscript('');
        if (!manualStopRef.current && recognitionRef.current === recognition) {
          // Keep UI cleanly stopped after browser auto-ends long pauses
          setIsListening(false);
        } else {
          setIsListening(false);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
      return true;
    } catch {
      setError('Could not start speech recognition. Please try again or type manually.');
      setIsListening(false);
      return false;
    }
  }, [isSupported, lang, SpeechRecognitionCtor]);

  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    interimTranscript,
    error,
    permissionState,
    clearError: () => setError(''),
    start,
    stop,
  };
};
