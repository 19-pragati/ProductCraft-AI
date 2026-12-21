import { usePreferences } from '../context/PreferencesContext';
import { UI_LANGS } from '../i18n/strings';
import Dialog from './Dialog';

function Toggle({ label, checked, onChange, hint }) {
  return (
    <label className="toggle">
      <span className="toggle-text">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-thumb" />
      </span>
    </label>
  );
}

export default function SettingsPanel({ open, onClose, air }) {
  const { prefs, update, t } = usePreferences();

  const airHint =
    air.status === 'loading'
      ? t.airLoading
      : air.status === 'denied'
        ? t.airDenied
        : air.status === 'failed'
          ? t.airFailed
          : '👍 ✌️ ✋ ☝️ 👎';

  return (
    <Dialog open={open} onClose={onClose} title={t.settings} variant="drawer">
      <div className="settings">
        <div className="setting-group">
          <span className="group-label">{t.uiLang}</span>
          <div className="segmented">
            {UI_LANGS.map((l) => (
              <label key={l.code} className={`seg ${prefs.uiLang === l.code ? 'is-on' : ''}`}>
                <input
                  type="radio"
                  name="ui-lang"
                  checked={prefs.uiLang === l.code}
                  onChange={() => update({ uiLang: l.code })}
                />
                {l.label}
              </label>
            ))}
          </div>
        </div>

        <div className="setting-group">
          <span className="group-label">{t.theme}</span>
          <div className="segmented">
            {[
              ['light', '☀️', t.light],
              ['dark', '🌙', t.dark],
              ['system', '🖥️', t.system],
            ].map(([v, icon, label]) => (
              <label key={v} className={`seg ${prefs.theme === v ? 'is-on' : ''}`}>
                <input type="radio" name="theme" checked={prefs.theme === v} onChange={() => update({ theme: v })} />
                <span aria-hidden="true">{icon}</span> {label}
              </label>
            ))}
          </div>
        </div>

        <div className="setting-group">
          <label className="group-label" htmlFor="font-scale">
            {t.textSize} <output>{Math.round(prefs.fontScale * 100)}%</output>
          </label>
          <div className="range-row">
            <span aria-hidden="true" style={{ fontSize: '0.8rem' }}>
              A
            </span>
            <input
              id="font-scale"
              type="range"
              min="0.9"
              max="1.4"
              step="0.05"
              value={prefs.fontScale}
              onChange={(e) => update({ fontScale: Number(e.target.value) })}
            />
            <span aria-hidden="true" style={{ fontSize: '1.3rem' }}>
              A
            </span>
          </div>
        </div>

        <Toggle label={t.contrast} checked={prefs.contrast} onChange={(v) => update({ contrast: v })} />
        <Toggle label={t.motion} checked={prefs.reduceMotion} onChange={(v) => update({ reduceMotion: v })} />
        <Toggle
          label={t.readableFont}
          hint="Atkinson Hyperlegible"
          checked={prefs.readableFont}
          onChange={(v) => update({ readableFont: v })}
        />
        <Toggle label={t.sound} checked={prefs.sound} onChange={(v) => update({ sound: v })} />
        <Toggle label={t.haptics} checked={prefs.haptics} onChange={(v) => update({ haptics: v })} />
        <Toggle
          label={t.airGestures}
          hint={airHint}
          checked={air.status === 'on' || air.status === 'loading'}
          onChange={(v) => (v ? air.start() : air.stop())}
        />
      </div>
    </Dialog>
  );
}
