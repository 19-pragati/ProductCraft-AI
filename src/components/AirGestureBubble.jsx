import { GESTURE_ICONS } from '../hooks/useHandGestures';

// Small camera preview that shows which hand gesture is seen.
export default function AirGestureBubble({ air }) {
  const visible = air.status === 'on' || air.status === 'loading';
  return (
    <div className={`air-bubble ${visible ? 'is-visible' : ''}`} aria-hidden={!visible}>
      <video ref={air.videoRef} muted playsInline />
      <span className="air-label" aria-live="polite">
        {air.status === 'loading' ? '…' : GESTURE_ICONS[air.current] || '🖐️'}
      </span>
      {visible && (
        <button type="button" className="air-close" onClick={air.stop} aria-label="Turn off hand gestures">
          ✕
        </button>
      )}
    </div>
  );
}
