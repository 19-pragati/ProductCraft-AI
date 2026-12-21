// Small multi-sensory feedback helpers: sound + vibration.
let ctx;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

const SOUNDS = {
  success: [
    [523, 0],
    [659, 0.08],
    [784, 0.16],
  ],
  tap: [[880, 0]],
  remove: [
    [440, 0],
    [330, 0.08],
  ],
  fav: [
    [660, 0],
    [990, 0.07],
  ],
  error: [
    [300, 0],
    [220, 0.12],
  ],
};

export function playSound(name, enabled) {
  if (!enabled) return;
  const ac = audio();
  if (!ac) return;
  const notes = SOUNDS[name] || SOUNDS.tap;
  const now = ac.currentTime;
  notes.forEach(([freq, at]) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now + at);
    gain.gain.exponentialRampToValueAtTime(0.08, now + at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + at + 0.18);
    osc.connect(gain).connect(ac.destination);
    osc.start(now + at);
    osc.stop(now + at + 0.2);
  });
}

const PATTERNS = { success: [12, 40, 12], tap: 8, remove: [20, 30, 20], fav: [10, 30, 30], error: 60 };

export function vibrate(name, enabled) {
  if (!enabled || !navigator.vibrate) return;
  try {
    navigator.vibrate(PATTERNS[name] || 8);
  } catch {
    /* ignore */
  }
}
