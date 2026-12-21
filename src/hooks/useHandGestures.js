import { useCallback, useEffect, useRef, useState } from 'react';

// Camera hand gestures with MediaPipe. Loaded only when the user turns it on,
// so the main bundle stays small.
const VERSION = '0.10.14';
const CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}`;
const MODEL =
  'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task';

const HOLD_MS = 500; // gesture must be held this long
const COOLDOWN_MS = 1500; // pause between two actions

export function useHandGestures(onGesture) {
  const [status, setStatus] = useState('off'); // off | loading | on | denied | failed
  const [current, setCurrent] = useState(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const recognizerRef = useRef(null);
  const rafRef = useRef(0);
  const cbRef = useRef(onGesture);
  cbRef.current = onGesture;

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCurrent(null);
    setStatus('off');
  }, []);

  const start = useCallback(async () => {
    setStatus('loading');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' },
      });
      streamRef.current = stream;

      if (!recognizerRef.current) {
        const vision = await import(/* @vite-ignore */ `${CDN}/vision_bundle.mjs`);
        const files = await vision.FilesetResolver.forVisionTasks(`${CDN}/wasm`);
        recognizerRef.current = await vision.GestureRecognizer.createFromOptions(files, {
          baseOptions: { modelAssetPath: MODEL, delegate: 'GPU' },
          runningMode: 'VIDEO',
          numHands: 1,
        });
      }

      const video = videoRef.current;
      video.srcObject = stream;
      await video.play();
      setStatus('on');

      let held = { name: null, since: 0 };
      let lastFired = 0;
      let lastTime = -1;

      const loop = () => {
        if (!streamRef.current) return;
        if (video.readyState >= 2 && video.currentTime !== lastTime) {
          lastTime = video.currentTime;
          const now = performance.now();
          const result = recognizerRef.current.recognizeForVideo(video, now);
          const top = result.gestures?.[0]?.[0];
          const name = top && top.score > 0.6 && top.categoryName !== 'None' ? top.categoryName : null;

          if (name !== held.name) held = { name, since: now };
          setCurrent(name);

          if (name && now - held.since > HOLD_MS && now - lastFired > COOLDOWN_MS) {
            lastFired = now;
            cbRef.current?.(name);
          }
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      loop();
    } catch (e) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setStatus(e?.name === 'NotAllowedError' ? 'denied' : 'failed');
    }
  }, []);

  useEffect(() => stop, [stop]);

  return { status, current, videoRef, start, stop };
}

export const GESTURE_ICONS = {
  Thumb_Up: '👍',
  Thumb_Down: '👎',
  Victory: '✌️',
  Open_Palm: '✋',
  Closed_Fist: '✊',
  Pointing_Up: '☝️',
  ILoveYou: '🤟',
};
