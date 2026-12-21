export default function MicButton({ active, onClick, label, disabled, size = 'sm' }) {
  return (
    <button
      type="button"
      className={`mic mic-${size} ${active ? 'is-listening' : ''}`}
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      title={label}
      disabled={disabled}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Z" />
        <path d="M19 11a7 7 0 0 1-14 0M12 18v3" fill="none" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {active && <span className="mic-rings" aria-hidden="true" />}
    </button>
  );
}
