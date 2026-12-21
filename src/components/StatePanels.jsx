import { usePreferences } from '../context/PreferencesContext';

export function CardSkeleton() {
  const { t } = usePreferences();
  return (
    <div className="skeleton-card" role="status" aria-live="polite">
      <div className="sk-hero">
        <div className="orbit" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>
      <div className="sk-body">
        <p className="sk-label">{t.generating}</p>
        <div className="sk sk-line w30" />
        <div className="sk sk-line w80 tall" />
        <div className="sk sk-line" />
        <div className="sk sk-line w60" />
        <div className="sk-tags">
          <div className="sk sk-pill" />
          <div className="sk sk-pill" />
          <div className="sk sk-pill" />
        </div>
      </div>
    </div>
  );
}

export function EmptyState() {
  const { t } = usePreferences();
  return (
    <div className="empty">
      <div className="empty-stack" aria-hidden="true">
        <span className="ghost g1" />
        <span className="ghost g2" />
        <span className="ghost g3">✦</span>
      </div>
      <h2>{t.emptyTitle}</h2>
      <p>{t.emptyHint}</p>
    </div>
  );
}

export function ErrorState({ code, detail, onRetry }) {
  const { t } = usePreferences();
  return (
    <div className="error-state" role="alert">
      <span className="error-icon" aria-hidden="true">
        ⚡
      </span>
      <p>{t.errors[code] || t.errors.ai_failed}</p>
      {detail && <small className="error-detail">{detail}</small>}
      <button type="button" className="btn-soft" onClick={onRetry}>
        ↻ {t.regenerate}
      </button>
    </div>
  );
}
