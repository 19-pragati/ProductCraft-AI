import { useEffect, useRef } from 'react';

const isTyping = (el) =>
  el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);

// map: { 'mod+enter': fn, '?': fn, 'r': fn, ... }
// Single keys are ignored while typing, so shortcuts never eat letters.
export function useKeyboardShortcuts(map) {
  const ref = useRef(map);
  ref.current = map;

  useEffect(() => {
    function onKey(e) {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
      const combo = `${mod ? 'mod+' : ''}${e.altKey ? 'alt+' : ''}${key}`;
      const handler = ref.current[combo];
      if (!handler) return;
      // Let open dialogs handle their own keys (Esc closes them natively).
      if (document.querySelector('dialog[open]')) return;
      if (!mod && key !== 'escape' && isTyping(document.activeElement)) return;
      if (key !== 'escape') e.preventDefault();
      handler(e);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
