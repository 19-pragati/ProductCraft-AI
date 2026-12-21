import { useCallback, useEffect, useRef, useState } from 'react';
import { usePreferences } from './context/PreferencesContext';
import { useProductGenerator } from './hooks/useProductGenerator';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useHandGestures } from './hooks/useHandGestures';
import { parseVoice } from './utils/voiceCommands';
import { paletteFor } from './utils/visuals';
import { load, save } from './utils/storage';
import ProductForm from './components/ProductForm';
import ProductCard from './components/ProductCard';
import CardDeck from './components/CardDeck';
import MicButton from './components/MicButton';
import Toast from './components/Toast';
import Confetti from './components/Confetti';
import SettingsPanel from './components/SettingsPanel';
import HelpDialog from './components/HelpDialog';
import AirGestureBubble from './components/AirGestureBubble';
import { CardSkeleton, EmptyState, ErrorState } from './components/StatePanels';

const DEFAULT_OUTPUT = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN' };

export default function App() {
  const { t, prefs, update, feedback, resolvedTheme } = usePreferences();
  const gen = useProductGenerator();
  const voice = useSpeechRecognition();
  const speech = useSpeechSynthesis();
  const [outputLang, setOutputLangState] = useState(() => load('pc:outLang', DEFAULT_OUTPUT[prefs.uiLang]));
  const [toast, setToast] = useState(null);
  const [burst, setBurst] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [heard, setHeard] = useState('');
  const [announce, setAnnounce] = useState('');
  const formRef = useRef(null);
  const cardRef = useRef(null);
  const stageRef = useRef(null);
  const demoNoticeShown = useRef(false);

  const setOutputLang = (code) => {
    setOutputLangState(code);
    save('pc:outLang', code);
  };

  const notify = useCallback((message, action) => setToast({ id: Date.now(), message, action }), []);
  const closeToast = useCallback(() => setToast(null), []);

  const loading = gen.status === 'loading';
  const current = gen.current;

  async function handleGenerate(input) {
    speech.cancel();
    const card = await gen.generate(input);
    if (card) {
      feedback('success');
      if (!prefs.reduceMotion) setBurst((b) => b + 1);
      // On small screens the card sits above the form, so bring it into view.
      if (window.innerWidth < 900) {
        stageRef.current?.scrollIntoView({ behavior: prefs.reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
      setAnnounce(`${card.title}. ${card.description}`);
      if (card.source === 'demo' && !demoNoticeShown.current) {
        demoNoticeShown.current = true;
        notify(t.demo);
      }
    } else feedback('error');
  }

  function regenerate() {
    const src = current || gen.lastInput;
    if (!src) return formRef.current?.submit();
    handleGenerate({
      name: src.name,
      category: src.category,
      tone: src.tone,
      language: src.language,
      langCode: src.langCode,
    });
  }

  function toggleFav(id = current?.id) {
    if (!id) return;
    const card = gen.cards.find((c) => c.id === id);
    gen.toggleFav(id);
    feedback('fav');
    if (card && !card.fav) notify(t.savedFav);
  }

  function remove(id = current?.id) {
    if (!id) return;
    speech.cancel();
    gen.remove(id);
    notify(t.removed, { label: t.undo, run: gen.undo });
  }

  // ---------- Voice commands ----------
  function runVoice(text) {
    setHeard(text);
    const cmd = parseVoice(text);
    switch (cmd.type) {
      case 'fill':
        formRef.current?.fill(cmd.name, cmd.category);
        if (cmd.generate) formRef.current?.submitWith(cmd.name, cmd.category);
        else notify(`✓ ${cmd.name} · ${cmd.category}`);
        break;
      case 'generate':
        formRef.current?.submit();
        break;
      case 'read':
        cardRef.current?.toggleRead();
        break;
      case 'stop':
        speech.cancel();
        break;
      case 'fav':
        toggleFav();
        break;
      case 'remove':
        remove();
        break;
      case 'next':
        gen.step(1);
        break;
      case 'prev':
        gen.step(-1);
        break;
      case 'flip':
        cardRef.current?.flip();
        break;
      case 'copy':
        cardRef.current?.copy();
        break;
      case 'surprise':
        formRef.current?.surprise();
        break;
      case 'dark':
        update({ theme: 'dark' });
        break;
      case 'light':
        update({ theme: 'light' });
        break;
      case 'help':
        setHelpOpen(true);
        break;
      default:
        notify(`🤔 “${text}”`);
    }
  }

  function toggleVoiceCommand() {
    if (!voice.supported) return notify(t.voiceUnsupported);
    if (voice.target === 'command') return voice.stop();
    speech.cancel();
    feedback('tap');
    voice.start('command', outputLang, runVoice);
  }

  // ---------- Hand gestures ----------
  const air = useHandGestures((name) => {
    feedback('tap');
    const actions = {
      Victory: () => formRef.current?.submit(),
      Thumb_Up: () => toggleFav(),
      Thumb_Down: () => remove(),
      Pointing_Up: () => cardRef.current?.flip(),
      Open_Palm: () => cardRef.current?.toggleRead(),
      Closed_Fist: () => speech.cancel(),
      ILoveYou: () => formRef.current?.surprise(),
    };
    actions[name]?.();
  });

  // ---------- Keyboard ----------
  const withCard = (fn) => () => current && fn();
  useKeyboardShortcuts({
    'mod+enter': () => formRef.current?.submit(),
    '/': () => formRef.current?.focus(),
    v: toggleVoiceCommand,
    r: withCard(() => cardRef.current?.toggleRead()),
    f: withCard(() => cardRef.current?.flip()),
    l: withCard(() => toggleFav()),
    c: withCard(() => cardRef.current?.copy()),
    e: withCard(() => cardRef.current?.startEdit()),
    arrowright: () => gen.step(1),
    arrowleft: () => gen.step(-1),
    delete: withCard(() => remove()),
    'mod+z': () => gen.trash && gen.undo(),
    '?': () => setHelpOpen(true),
    ',': () => setSettingsOpen(true),
    escape: () => {
      speech.cancel();
      voice.stop();
    },
  });

  // Soft spotlight that follows the pointer across the page.
  useEffect(() => {
    if (prefs.reduceMotion) return;
    let raf = 0;
    const onMove = (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--spot-x', `${e.clientX}px`);
        document.documentElement.style.setProperty('--spot-y', `${e.clientY}px`);
      });
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [prefs.reduceMotion]);

  const palette = paletteFor(current?.category || 'x');

  return (
    <>
      <a className="skip-link" href="#pc-name">
        {t.skip}
      </a>
      <div className="aurora" aria-hidden="true">
        <span className="a1" />
        <span className="a2" />
        <span className="a3" />
        <span className="spot" />
      </div>

      <div className="app">
        <header className="topbar">
          <div className="brand">
            <img src="/favicon.svg" alt="" width="36" height="36" />
            <div>
              <h1>
                ProductCraft <span className="grad">AI</span>
              </h1>
              <p>{t.tagline}</p>
            </div>
          </div>

          <div className="top-actions">
            <div className={`voice-pill ${voice.target === 'command' ? 'is-live' : ''}`}>
              <MicButton
                size="lg"
                active={voice.target === 'command'}
                onClick={toggleVoiceCommand}
                label={t.voiceCommand}
              />
              <span className="voice-text" aria-live="polite">
                {voice.target === 'command' ? voice.interim || t.listening : heard ? `“${heard}”` : t.voiceCommand}
              </span>
              {voice.target === 'command' && (
                <span className="eq" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
              )}
            </div>
            <button
              type="button"
              className="icon-btn round"
              onClick={() => update({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })}
              aria-label={resolvedTheme === 'dark' ? t.light : t.dark}
              title={resolvedTheme === 'dark' ? t.light : t.dark}
            >
              <span aria-hidden="true">{resolvedTheme === 'dark' ? '☀️' : '🌙'}</span>
            </button>
            <button
              type="button"
              className="icon-btn round"
              onClick={() => setHelpOpen(true)}
              aria-label={t.help}
              title={`${t.help} (?)`}
            >
              <span aria-hidden="true">?</span>
            </button>
            <button
              type="button"
              className="icon-btn round"
              onClick={() => setSettingsOpen(true)}
              aria-label={t.settings}
              title={`${t.settings} (,)`}
            >
              <span aria-hidden="true">⚙</span>
            </button>
          </div>
        </header>

        <main className="layout">
          <section className="panel form-panel" aria-label={t.generate}>
            <ProductForm
              ref={formRef}
              onGenerate={handleGenerate}
              loading={loading}
              voice={voice}
              outputLang={outputLang}
              setOutputLang={setOutputLang}
            />
          </section>

          <section className="stage" ref={stageRef}>
            <Confetti fire={burst} colors={[...palette, '#ffffff', '#facc15']} />
            {loading && <CardSkeleton />}
            {!loading && gen.status === 'error' && <ErrorState code={gen.error} detail={gen.errorDetail} onRetry={regenerate} />}
            {!loading && gen.status !== 'error' && current && (
              <>
                <ProductCard
                  key={current.id}
                  ref={cardRef}
                  card={current}
                  speech={speech}
                  onFav={toggleFav}
                  onRemove={remove}
                  onEdit={gen.edit}
                  onRegenerate={regenerate}
                  notify={notify}
                />
                <p className="swipe-hint">{t.swipeHint}</p>
              </>
            )}
            {!loading && gen.status !== 'error' && !current && <EmptyState />}
          </section>
        </main>

        <CardDeck cards={gen.cards} currentId={gen.currentId} onSelect={gen.select} />

        <footer className="footer">
          <span>React · Vite · Google Gemini · Web Speech · MediaPipe</span>
          <span>
            <kbd>?</kbd> {t.help}
          </span>
        </footer>
      </div>

      <div className="sr-only" aria-live="polite">
        {announce}
      </div>
      <Toast toast={toast} onClose={closeToast} />
      <AirGestureBubble air={air} />
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} air={air} />
      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );
}
