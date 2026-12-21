import { useCallback, useEffect, useRef, useState } from 'react';

const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

// One recogniser for the whole app. `target` says which field (or 'command') is listening.
export function useSpeechRecognition() {
  const recRef = useRef(null);
  const handlerRef = useRef(null);
  const [target, setTarget] = useState(null);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState(null);

  const stop = useCallback(() => {
    recRef.current?.stop();
  }, []);

  const start = useCallback(
    (nextTarget, lang, onFinal) => {
      if (!SR) {
        setError('unsupported');
        return;
      }
      recRef.current?.abort();

      const rec = new SR();
      rec.lang = lang;
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      handlerRef.current = onFinal;

      rec.onresult = (event) => {
        let text = '';
        let final = false;
        for (let i = event.resultIndex; i < event.results.length; i++) {
          text += event.results[i][0].transcript;
          if (event.results[i].isFinal) final = true;
        }
        setInterim(text);
        if (final) handlerRef.current?.(text.trim());
      };
      rec.onerror = (e) => {
        if (e.error !== 'aborted' && e.error !== 'no-speech') setError(e.error);
      };
      rec.onend = () => {
        setTarget(null);
        setInterim('');
      };

      recRef.current = rec;
      setError(null);
      setTarget(nextTarget);
      try {
        rec.start();
      } catch {
        setTarget(null);
      }
    },
    []
  );

  useEffect(() => () => recRef.current?.abort(), []);

  return { supported: !!SR, target, interim, error, start, stop };
}
