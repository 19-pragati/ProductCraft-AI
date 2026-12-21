import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { load, save } from '../utils/storage';
import { STRINGS, UI_LANGS } from '../i18n/strings';
import { playSound, vibrate } from '../utils/feedback';

const PreferencesContext = createContext(null);

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const guessUiLang = () => {
  const nav = (navigator.language || 'en').slice(0, 2);
  return UI_LANGS.some((l) => l.code === nav) ? nav : 'en';
};

const DEFAULTS = {
  theme: 'system', // light | dark | system
  contrast: false,
  fontScale: 1,
  reduceMotion: prefersReducedMotion(),
  readableFont: false,
  sound: true,
  haptics: true,
  uiLang: guessUiLang(),
};

export function PreferencesProvider({ children }) {
  const [prefs, setPrefs] = useState(() => ({ ...DEFAULTS, ...load('pc:prefs', {}) }));
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
  );

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => save('pc:prefs', prefs), [prefs]);

  const resolvedTheme = prefs.theme === 'system' ? (systemDark ? 'dark' : 'light') : prefs.theme;

  // Reflect preferences on <html> so plain CSS can react to them.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.contrast = prefs.contrast ? 'high' : 'normal';
    root.dataset.motion = prefs.reduceMotion ? 'reduced' : 'full';
    root.dataset.font = prefs.readableFont ? 'readable' : 'default';
    root.style.setProperty('--font-scale', prefs.fontScale);
    root.lang = prefs.uiLang;
  }, [prefs, resolvedTheme]);

  const update = useCallback((patch) => setPrefs((p) => ({ ...p, ...patch })), []);

  const t = STRINGS[prefs.uiLang] || STRINGS.en;

  const feedback = useCallback(
    (name) => {
      playSound(name, prefs.sound);
      vibrate(name, prefs.haptics);
    },
    [prefs.sound, prefs.haptics]
  );

  const value = useMemo(
    () => ({ prefs, update, t, resolvedTheme, feedback }),
    [prefs, update, t, resolvedTheme, feedback]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used inside PreferencesProvider');
  return ctx;
}
