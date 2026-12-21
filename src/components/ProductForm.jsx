import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { usePreferences } from '../context/PreferencesContext';
import { LANGUAGES } from '../i18n/languages';
import MicButton from './MicButton';

const CATEGORIES = [
  ['Electronics', '🎧'],
  ['Fashion', '👗'],
  ['Home & Kitchen', '🍳'],
  ['Beauty', '💄'],
  ['Sports & Fitness', '🏋️'],
  ['Books', '📚'],
  ['Toys', '🧸'],
  ['Groceries', '🥑'],
];

const TONES = [
  ['friendly', '😊'],
  ['professional', '💼'],
  ['playful', '🎉'],
  ['luxury', '💎'],
  ['minimal', '◻️'],
];

const SURPRISES = [
  ['Bamboo Toothbrush', 'Beauty'],
  ['Smart Water Bottle', 'Sports & Fitness'],
  ['Handloom Cotton Saree', 'Fashion'],
  ['Noise Cancelling Headphones', 'Electronics'],
  ['Cast Iron Tawa', 'Home & Kitchen'],
  ['Wooden Puzzle Cube', 'Toys'],
  ['Organic Darjeeling Tea', 'Groceries'],
  ['Pocket Poetry Journal', 'Books'],
];

const ProductForm = forwardRef(function ProductForm(
  { onGenerate, loading, voice, outputLang, setOutputLang },
  ref
) {
  const { t, feedback } = usePreferences();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [tone, setTone] = useState('friendly');
  const [touched, setTouched] = useState(false);
  const nameRef = useRef(null);
  const buttonRef = useRef(null);

  const nameError = touched && !name.trim();
  const categoryError = touched && !category.trim();

  function submit(values = { name, category }) {
    setTouched(true);
    const n = values.name.trim();
    const c = values.category.trim();
    if (!n || !c) {
      feedback('error');
      (!n ? nameRef.current : document.getElementById('pc-category'))?.focus();
      return;
    }
    const lang = LANGUAGES.find((l) => l.code === outputLang);
    onGenerate({ name: n, category: c, tone, language: lang?.label || 'English', langCode: outputLang });
  }

  function surprise() {
    const [n, c] = SURPRISES[Math.floor(Math.random() * SURPRISES.length)];
    setName(n);
    setCategory(c);
    feedback('tap');
    submit({ name: n, category: c });
  }

  // Lets voice commands and gestures drive the form.
  useImperativeHandle(ref, () => ({
    fill: (n, c) => {
      if (n) setName(n);
      if (c) setCategory(c);
    },
    submit: () => submit(),
    submitWith: (n, c) => submit({ name: n, category: c }),
    surprise,
    focus: () => nameRef.current?.focus(),
  }));

  function listen(field) {
    if (voice.target === field) return voice.stop();
    voice.start(field, outputLang, (text) => {
      const clean = text.replace(/[.।]$/, '');
      if (field === 'name') setName(clean.slice(0, 60));
      else setCategory(clean.slice(0, 40));
      feedback('tap');
    });
  }

  // Ripple that starts where the user clicked.
  function ripple(e) {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    btn.style.setProperty('--rx', `${e.clientX - rect.left}px`);
    btn.style.setProperty('--ry', `${e.clientY - rect.top}px`);
    btn.classList.remove('rippling');
    void btn.offsetWidth;
    btn.classList.add('rippling');
  }

  // Button leans slightly toward the pointer.
  function magnet(e) {
    const btn = buttonRef.current;
    const rect = btn.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) / rect.width;
    const y = (e.clientY - rect.top - rect.height / 2) / rect.height;
    btn.style.setProperty('--mx', `${x * 8}px`);
    btn.style.setProperty('--my', `${y * 6}px`);
  }

  return (
    <form
      id="pc-form"
      className="form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className={`field ${nameError ? 'has-error' : ''}`}>
        <label htmlFor="pc-name">{t.productName}</label>
        <div className="input-wrap">
          <input
            id="pc-name"
            ref={nameRef}
            value={voice.target === 'name' && voice.interim ? voice.interim : name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.productPlaceholder}
            maxLength={60}
            autoComplete="off"
            aria-invalid={nameError}
            aria-describedby={nameError ? 'pc-name-err' : undefined}
          />
          <MicButton
            active={voice.target === 'name'}
            onClick={() => listen('name')}
            label={`${t.speakField}: ${t.productName}`}
            disabled={!voice.supported}
          />
        </div>
        <div className="field-meta">
          {nameError ? (
            <span id="pc-name-err" className="field-error" role="alert">
              {t.nameRequired}
            </span>
          ) : (
            <span />
          )}
          <span className="counter">{name.length}/60</span>
        </div>
      </div>

      <div className={`field ${categoryError ? 'has-error' : ''}`}>
        <label htmlFor="pc-category">{t.category}</label>
        <div className="input-wrap">
          <input
            id="pc-category"
            value={voice.target === 'category' && voice.interim ? voice.interim : category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder={t.categoryPlaceholder}
            maxLength={40}
            autoComplete="off"
            aria-invalid={categoryError}
            aria-describedby={categoryError ? 'pc-cat-err' : undefined}
          />
          <MicButton
            active={voice.target === 'category'}
            onClick={() => listen('category')}
            label={`${t.speakField}: ${t.category}`}
            disabled={!voice.supported}
          />
        </div>
        <div className="chips" role="group" aria-label={t.category}>
          {CATEGORIES.map(([c, icon]) => (
            <button
              key={c}
              type="button"
              className={`chip ${category === c ? 'is-on' : ''}`}
              aria-pressed={category === c}
              onClick={() => {
                setCategory(c);
                feedback('tap');
              }}
            >
              <span aria-hidden="true">{icon}</span> {c}
            </button>
          ))}
        </div>
        {categoryError && (
          <span id="pc-cat-err" className="field-error" role="alert">
            {t.categoryRequired}
          </span>
        )}
      </div>

      <fieldset className="field">
        <legend>{t.tone}</legend>
        <div className="segmented">
          {TONES.map(([key, icon]) => (
            <label key={key} className={`seg ${tone === key ? 'is-on' : ''}`}>
              <input
                type="radio"
                name="tone"
                value={key}
                checked={tone === key}
                onChange={() => {
                  setTone(key);
                  feedback('tap');
                }}
              />
              <span aria-hidden="true">{icon}</span>
              {t.tones[key]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <label htmlFor="pc-lang">{t.outputLang}</label>
        <select id="pc-lang" value={outputLang} onChange={(e) => setOutputLang(e.target.value)}>
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.native} · {l.label}
            </option>
          ))}
        </select>
      </div>

      <div className="actions">
        <button
          ref={buttonRef}
          type="submit"
          className="btn-primary"
          disabled={loading}
          onPointerDown={ripple}
          onPointerMove={magnet}
          onPointerLeave={() => {
            buttonRef.current?.style.setProperty('--mx', '0px');
            buttonRef.current?.style.setProperty('--my', '0px');
          }}
        >
          <span className="btn-label">
            {loading ? (
              <>
                <span className="spinner" aria-hidden="true" /> {t.generating}
              </>
            ) : (
              <>
                <span className="sparkle" aria-hidden="true">✦</span> {t.generate}
              </>
            )}
          </span>
          <kbd className="kbd-hint" aria-hidden="true">
            Ctrl ↵
          </kbd>
        </button>
        <button type="button" className="btn-soft" onClick={surprise} disabled={loading}>
          🎲 {t.surprise}
        </button>
      </div>
    </form>
  );
});

export default ProductForm;
