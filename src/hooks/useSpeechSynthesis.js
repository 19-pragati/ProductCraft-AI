import { useCallback, useEffect, useState } from 'react';

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;

function pickVoice(lang) {
  const voices = synth?.getVoices() || [];
  const base = lang.slice(0, 2);
  return (
    voices.find((v) => v.lang === lang) ||
    voices.find((v) => v.lang?.replace('_', '-').startsWith(base)) ||
    null
  );
}

export function useSpeechSynthesis() {
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    // Some browsers load voices late.
    synth?.getVoices();
    return () => synth?.cancel();
  }, []);

  const speak = useCallback((text, lang = 'en-IN') => {
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const voice = pickVoice(lang);
    if (voice) u.voice = voice;
    u.rate = 1;
    u.onstart = () => setSpeaking(true);
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    synth.speak(u);
  }, []);

  const cancel = useCallback(() => {
    synth?.cancel();
    setSpeaking(false);
  }, []);

  return { supported: !!synth, speaking, speak, cancel };
}
