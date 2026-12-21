import { useEffect, useState } from 'react';

// Reveals text a few characters at a time. Shows it all at once when motion is reduced.
export function useTypewriter(text, { enabled = true, speed = 14, key } = {}) {
  const [shown, setShown] = useState(enabled ? '' : text);

  useEffect(() => {
    if (!enabled || !text) {
      setShown(text || '');
      return;
    }
    const chars = [...text];
    let i = 0;
    setShown('');
    const id = setInterval(() => {
      i += 2;
      setShown(chars.slice(0, i).join(''));
      if (i >= chars.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
    // `key` restarts the effect when a different card is shown
  }, [text, enabled, speed, key]);

  return shown;
}
