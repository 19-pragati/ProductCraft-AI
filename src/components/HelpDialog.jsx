import { usePreferences } from '../context/PreferencesContext';
import Dialog from './Dialog';

const KEYS = [
  [['Ctrl', 'Enter'], 'Generate'],
  [['/'], 'Jump to product name'],
  [['V'], 'Voice command'],
  [['R'], 'Read card aloud'],
  [['F'], 'Flip card'],
  [['L'], 'Favourite'],
  [['C'], 'Copy text'],
  [['E'], 'Edit card'],
  [['←', '→'], 'Previous / next card'],
  [['Del'], 'Remove card'],
  [['Ctrl', 'Z'], 'Undo remove'],
  [[','], 'Comfort settings'],
  [['?'], 'This help'],
  [['Esc'], 'Stop / close'],
];

const TOUCH = [
  ['👉', 'Swipe right', 'Favourite'],
  ['👈', 'Swipe left', 'Remove (with undo)'],
  ['👆👆', 'Double-tap', 'Flip to see details'],
  ['✋⏱', 'Long-press', 'Read aloud'],
  ['🖱', 'Hover (mouse)', '3D tilt'],
];

const AIR = [
  ['✌️', 'Generate'],
  ['👍', 'Favourite'],
  ['👎', 'Remove'],
  ['☝️', 'Flip card'],
  ['✋', 'Read aloud'],
  ['✊', 'Stop reading'],
  ['🤟', 'Surprise me'],
];

const VOICE = [
  '“wireless earbuds in electronics”',
  '“generate” / “banao”',
  '“read” / “padho”',
  '“next”, “previous”, “flip”',
  '“favourite”, “delete”, “copy”',
  '“dark mode”, “light mode”',
];

export default function HelpDialog({ open, onClose }) {
  const { t } = usePreferences();
  return (
    <Dialog open={open} onClose={onClose} title={t.help}>
      <div className="help-grid">
        <section>
          <h3>⌨️ Keyboard</h3>
          <ul className="key-list">
            {KEYS.map(([keys, label]) => (
              <li key={label}>
                <span>
                  {keys.map((k) => (
                    <kbd key={k}>{k}</kbd>
                  ))}
                </span>
                {label}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3>👆 Touch & mouse</h3>
          <ul className="gesture-list">
            {TOUCH.map(([icon, g, a]) => (
              <li key={g}>
                <span className="g-icon" aria-hidden="true">
                  {icon}
                </span>
                <span>
                  <strong>{g}</strong> {a}
                </span>
              </li>
            ))}
          </ul>
          <h3>🎙️ Voice (16 languages)</h3>
          <ul className="voice-list">
            {VOICE.map((v) => (
              <li key={v}>{v}</li>
            ))}
          </ul>
        </section>
        <section>
          <h3>🖐️ Hand gestures</h3>
          <p className="muted">Turn on in Comfort settings. Hold a gesture for half a second.</p>
          <ul className="gesture-list">
            {AIR.map(([icon, a]) => (
              <li key={a}>
                <span className="g-icon" aria-hidden="true">
                  {icon}
                </span>
                {a}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Dialog>
  );
}
