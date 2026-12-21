import { Fragment, forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { usePreferences } from '../context/PreferencesContext';
import { findLanguage } from '../i18n/languages';
import { useTypewriter } from '../hooks/useTypewriter';
import { paletteFor } from '../utils/visuals';

const SWIPE_DISTANCE = 110;
const LONG_PRESS_MS = 600;
const DOUBLE_TAP_MS = 300;

const ProductCard = forwardRef(function ProductCard(
  { card, speech, onFav, onRemove, onEdit, onRegenerate, notify },
  ref
) {
  const { t, prefs, feedback } = usePreferences();
  const [flipped, setFlipped] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);
  const [drag, setDrag] = useState({ dx: 0, active: false, leaving: null });
  const shellRef = useRef(null);
  const frontRef = useRef(null);
  const gesture = useRef({ x: 0, y: 0, t: 0, lastTap: 0, timer: 0, moved: false, down: false });

  const animate = !prefs.reduceMotion;
  const lang = findLanguage(card.langCode);
  const description = useTypewriter(card.description, { enabled: animate && !card.edited, key: card.id });
  const [c1, c2, c3] = paletteFor(card.category);

  useEffect(() => {
    setFlipped(false);
    setEditing(false);
    setDrag({ dx: 0, active: false, leaving: null });
  }, [card.id]);

  const spokenText = `${card.title}. ${card.description}. ${card.highlights?.join(', ') || ''}`;

  function toggleRead() {
    if (speech.speaking) speech.cancel();
    else speech.speak(spokenText, card.langCode || 'en-IN');
  }

  async function copy() {
    const text = `${card.title}\n\n${card.description}\n\n${(card.highlights || []).map((h) => `• ${h}`).join('\n')}\n\nTags: ${card.keywords.join(', ')}`;
    try {
      await navigator.clipboard.writeText(text);
      notify(t.copied);
      feedback('tap');
    } catch {
      /* clipboard blocked */
    }
  }

  async function download() {
    if (!frontRef.current) return;
    try {
      const url = await toPng(frontRef.current, {
        pixelRatio: 2,
        filter: (node) => !node.classList?.contains('card-actions'),
      });
      const a = document.createElement('a');
      a.href = url;
      a.download = `${card.name.replace(/[^\w\s-]/g, '').trim() || 'product'}-card.png`;
      a.click();
      feedback('success');
    } catch {
      notify('Could not create the image.');
    }
  }

  async function share() {
    const text = `${card.title}\n${card.description}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: card.title, text });
      } catch {
        /* user cancelled */
      }
    } else copy();
  }

  function flip() {
    setFlipped((f) => !f);
    feedback('tap');
  }

  function startEdit() {
    setDraft({ title: card.title, description: card.description, keywords: card.keywords.join(', ') });
    setEditing(true);
    setFlipped(true);
  }

  function saveEdit(e) {
    e.preventDefault();
    onEdit(card.id, {
      title: draft.title.trim() || card.title,
      description: draft.description.trim() || card.description,
      keywords: draft.keywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean)
        .slice(0, 8),
    });
    setEditing(false);
    setFlipped(false);
    feedback('success');
  }

  function swipeAway(direction) {
    if (direction === 'right') {
      onFav(card.id);
      setDrag({ dx: 0, active: false, leaving: null });
      return;
    }
    feedback('remove');
    if (!animate) return onRemove(card.id);
    setDrag({ dx: -600, active: false, leaving: 'left' });
    setTimeout(() => onRemove(card.id), 260);
  }

  // Lets keyboard, voice and hand gestures reach the card.
  useImperativeHandle(ref, () => ({ flip, toggleRead, copy, download, swipeAway, startEdit }));

  // ---- Pointer gestures: drag-to-swipe, double tap, long press, tilt ----
  const isControl = (el) => el.closest('button, a, input, textarea, select, label');

  function onPointerDown(e) {
    if (isControl(e.target) || editing) return;
    const g = gesture.current;
    Object.assign(g, { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, down: true });
    e.currentTarget.setPointerCapture?.(e.pointerId);
    clearTimeout(g.timer);
    g.timer = setTimeout(() => {
      if (!g.moved && g.down) {
        g.down = false;
        feedback('tap');
        toggleRead();
      }
    }, LONG_PRESS_MS);
  }

  function onPointerMove(e) {
    const g = gesture.current;
    const shell = shellRef.current;
    if (!g.down) {
      // Hover tilt for mouse users
      if (e.pointerType === 'mouse' && animate && shell) {
        const r = shell.getBoundingClientRect();
        shell.style.setProperty('--tilt-x', `${((e.clientY - r.top) / r.height - 0.5) * -10}deg`);
        shell.style.setProperty('--tilt-y', `${((e.clientX - r.left) / r.width - 0.5) * 12}deg`);
        shell.style.setProperty('--glare-x', `${((e.clientX - r.left) / r.width) * 100}%`);
        shell.style.setProperty('--glare-y', `${((e.clientY - r.top) / r.height) * 100}%`);
      }
      return;
    }
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.moved && Math.hypot(dx, dy) > 8) {
      g.moved = true;
      clearTimeout(g.timer);
    }
    if (g.moved && Math.abs(dx) > Math.abs(dy)) setDrag({ dx, active: true, leaving: null });
  }

  function onPointerUp(e) {
    const g = gesture.current;
    clearTimeout(g.timer);
    if (!g.down) return;
    g.down = false;
    const dx = e.clientX - g.x;

    if (g.moved) {
      if (dx > SWIPE_DISTANCE) swipeAway('right');
      else if (dx < -SWIPE_DISTANCE) swipeAway('left');
      else setDrag({ dx: 0, active: false, leaving: null });
      return;
    }
    const now = performance.now();
    if (now - g.lastTap < DOUBLE_TAP_MS) {
      g.lastTap = 0;
      flip();
    } else g.lastTap = now;
  }

  function resetTilt() {
    const shell = shellRef.current;
    shell?.style.setProperty('--tilt-x', '0deg');
    shell?.style.setProperty('--tilt-y', '0deg');
  }

  const swipeHintSide = drag.dx > 40 ? 'right' : drag.dx < -40 ? 'left' : null;

  return (
    <div
      className={`card-shell ${drag.active ? 'is-dragging' : ''} ${drag.leaving ? 'is-leaving' : ''}`}
      ref={shellRef}
      style={{
        '--dx': `${drag.dx}px`,
        '--rot': `${drag.dx / 18}deg`,
        '--c1': c1,
        '--c2': c2,
        '--c3': c3,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        gesture.current.down = false;
        setDrag({ dx: 0, active: false, leaving: null });
      }}
      onPointerLeave={resetTilt}
    >
      {swipeHintSide && (
        <div className={`swipe-stamp stamp-${swipeHintSide}`} aria-hidden="true">
          {swipeHintSide === 'right' ? '♥' : '✕'}
        </div>
      )}

      <div className={`card-3d ${flipped ? 'is-flipped' : ''}`}>
        {/* ---------- FRONT ---------- */}
        <article
          className="card-face card-front"
          ref={frontRef}
          lang={lang.code}
          dir={lang.rtl ? 'rtl' : 'ltr'}
          inert={flipped ? '' : undefined}
          aria-label={card.title}
        >
          <div className="card-hero">
            <div className="hero-blob b1" />
            <div className="hero-blob b2" />
            <span className="hero-emoji" aria-hidden="true">
              {card.emoji || '✨'}
            </span>
            <span className="badge">{card.category}</span>
            {card.fav && (
              <span className="fav-flag" aria-label={t.favorite}>
                ♥
              </span>
            )}
            <span className="glare" aria-hidden="true" />
          </div>

          <div className="card-content">
            <p className="eyebrow">{card.name}</p>
            <h2 className="card-title">
              {card.title.split(' ').map((w, i) => (
                <Fragment key={`${card.id}-${i}`}>
                  <span className="word" style={{ '--i': i }}>
                    {w}
                  </span>{' '}
                </Fragment>
              ))}
            </h2>
            <p className="card-desc">
              {description}
              {description.length < card.description.length && <span className="caret" aria-hidden="true" />}
            </p>
            {/* full text for screen readers while the typewriter runs */}
            <span className="sr-only">{card.description}</span>

            {card.highlights?.length > 0 && (
              <ul className="highlights" aria-label={t.highlights}>
                {card.highlights.map((h, i) => (
                  <li key={`${h}-${i}`} style={{ '--i': i }}>
                    {h}
                  </li>
                ))}
              </ul>
            )}

            <ul className="tags">
              {card.keywords.map((k, i) => (
                <li key={`${k}-${i}`} className="tag" style={{ '--i': i }}>
                  #{k}
                </li>
              ))}
            </ul>
          </div>

          <div className="card-actions" role="toolbar" aria-label="Card actions">
            <IconBtn label={speech.speaking ? t.stop : t.readAloud} onClick={toggleRead} active={speech.speaking}>
              {speech.speaking ? '⏹' : '🔊'}
            </IconBtn>
            <IconBtn label={card.fav ? t.unfavorite : t.favorite} onClick={() => onFav(card.id)} active={card.fav}>
              {card.fav ? '♥' : '♡'}
            </IconBtn>
            <IconBtn label={t.copy} onClick={copy}>
              ⧉
            </IconBtn>
            <IconBtn label={t.download} onClick={download}>
              ⤓
            </IconBtn>
            <IconBtn label={t.share} onClick={share}>
              ↗
            </IconBtn>
            <IconBtn label={t.regenerate} onClick={onRegenerate}>
              ↻
            </IconBtn>
            <IconBtn label={t.flip} onClick={flip}>
              ⟲
            </IconBtn>
          </div>
        </article>

        {/* ---------- BACK ---------- */}
        <div className="card-face card-back" inert={flipped ? undefined : ''}>
          {editing && draft ? (
            <form className="edit-form" onSubmit={saveEdit}>
              <h3>{t.edit}</h3>
              <label>
                Title
                <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              </label>
              <label>
                Description
                <textarea
                  rows={4}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
              </label>
              <label>
                Tags
                <input value={draft.keywords} onChange={(e) => setDraft({ ...draft, keywords: e.target.value })} />
              </label>
              <div className="edit-actions">
                <button type="button" className="btn-soft" onClick={() => setEditing(false)}>
                  {t.cancel}
                </button>
                <button type="submit" className="btn-primary small">
                  <span className="btn-label">{t.save}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="back-info">
              <h3>{t.backTitle}</h3>
              <dl>
                <dt>{t.productName}</dt>
                <dd>{card.name}</dd>
                <dt>{t.category}</dt>
                <dd>{card.category}</dd>
                <dt>{t.tone}</dt>
                <dd>{t.tones[card.tone] || card.tone}</dd>
                <dt>{t.outputLang}</dt>
                <dd>{lang.native}</dd>
                <dt>{t.source}</dt>
                <dd>{card.source === 'gemini' ? 'Google Gemini' : t.demo}</dd>
                <dt>{t.time}</dt>
                <dd>{(card.ms / 1000).toFixed(1)}s</dd>
              </dl>
              <div className="edit-actions">
                <button type="button" className="btn-soft" onClick={startEdit}>
                  ✎ {t.edit}
                </button>
                <button type="button" className="btn-soft" onClick={flip}>
                  ⟲ {t.flip}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

function IconBtn({ label, onClick, children, active }) {
  return (
    <button
      type="button"
      className={`icon-btn ${active ? 'is-on' : ''}`}
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active ?? undefined}
    >
      <span aria-hidden="true">{children}</span>
    </button>
  );
}

export default ProductCard;
