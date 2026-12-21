import { usePreferences } from '../context/PreferencesContext';
import { paletteFor } from '../utils/visuals';

// History strip. Arrow keys move between cards (roving tabindex).
export default function CardDeck({ cards, currentId, onSelect }) {
  const { t, feedback } = usePreferences();
  if (cards.length < 2) return null;

  function onKeyDown(e, index) {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    e.stopPropagation();
    const next = cards[index + dir];
    if (next) {
      onSelect(next.id);
      document.getElementById(`deck-${next.id}`)?.focus();
    }
  }

  return (
    <section className="deck" aria-label={t.history}>
      <h2 className="deck-title">
        {t.history} <span className="count">{cards.length}</span>
      </h2>
      <div className="deck-row" role="listbox" aria-label={t.history}>
        {cards.map((c, i) => {
          const [c1, c2] = paletteFor(c.category);
          const on = c.id === currentId;
          return (
            <button
              key={c.id}
              id={`deck-${c.id}`}
              type="button"
              role="option"
              aria-selected={on}
              tabIndex={on || (!currentId && i === 0) ? 0 : -1}
              className={`mini ${on ? 'is-on' : ''}`}
              style={{ '--c1': c1, '--c2': c2, '--i': i }}
              onClick={() => {
                onSelect(c.id);
                feedback('tap');
              }}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              <span className="mini-emoji" aria-hidden="true">
                {c.emoji || '✨'}
              </span>
              <span className="mini-text">
                <strong>{c.name}</strong>
                <small>{c.category}</small>
              </span>
              {c.fav && (
                <span className="mini-fav" aria-label={t.favorite}>
                  ♥
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
