import { useEffect } from 'react';

// One toast at a time, announced to screen readers. Optional action (e.g. Undo).
export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(onClose, toast.action ? 5000 : 2200);
    return () => clearTimeout(id);
  }, [toast, onClose]);

  return (
    <div className="toast-region" role="status" aria-live="polite">
      {toast && (
        <div className="toast" key={toast.id}>
          <span>{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action.run();
                onClose();
              }}
            >
              {toast.action.label}
            </button>
          )}
          <span className="toast-timer" style={{ animationDuration: toast.action ? '5s' : '2.2s' }} />
        </div>
      )}
    </div>
  );
}
