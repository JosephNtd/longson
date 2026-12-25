import { useCallback, useEffect, useRef, useState } from 'react';
import {
  NIGHT_AMBIENCE_LAYERS,
  SCENE_AMBIENCE,
  SFX_CONFIG,
} from './constants';

export function usePaperAudio(sceneIdxRef, todRef, calmModeRef) {
  const [soundOn, setSoundOn] = useState(true);
  const soundOnRef = useRef(true);
  const ambiencePoolRef = useRef(new Map());
  const sfxPoolRef = useRef({});
  const lastFishSfxRef = useRef(0);
  const audioCtxRef = useRef(null);

  const playWingFlaps = useCallback(
    ({ count = 5, interval = 0.26, baseGain = 0.22, fadeOut = true } = {}) => {
      if (!soundOnRef.current || calmModeRef?.current || document.hidden) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }

        const now = ctx.currentTime;
        const puffDur = 0.22;
        const bufLen = Math.floor(ctx.sampleRate * puffDur);
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let j = 0; j < bufLen; j += 1) {
          data[j] = Math.random() * 2 - 1;
        }

        for (let i = 0; i < count; i += 1) {
          const t = now + i * interval;
          const src = ctx.createBufferSource();
          src.buffer = buf;

          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.Q.setValueAtTime(1.15, t);
          filter.frequency.setValueAtTime(280, t);
          filter.frequency.exponentialRampToValueAtTime(640, t + 0.08);
          filter.frequency.exponentialRampToValueAtTime(220, t + puffDur);

          const gain = ctx.createGain();
          const peak = fadeOut
            ? baseGain * Math.pow(0.76, i)
            : baseGain * (0.65 + (i / Math.max(1, count - 1)) * 0.35);
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.linearRampToValueAtTime(peak, t + 0.055);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + puffDur);

          src.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          src.start(t);
          src.stop(t + puffDur + 0.02);
        }
      } catch {
        // Ignore Web Audio errors on restricted devices
      }
    },
    [calmModeRef]
  );

  const playSfx = useCallback((key, vol = 0.45) => {
    const el = sfxPoolRef.current[key];
    if (!soundOnRef.current || !el) return;
    try {
      el.volume = vol;
      el.currentTime = 0;
      const p = el.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      // Autoplay blocked before first gesture
    }
  }, []);

  const playFishSplash = useCallback(
    (vol) => {
      const nowMs = performance.now();
      if (document.hidden || nowMs - lastFishSfxRef.current <= 1200) return;
      lastFishSfxRef.current = nowMs;
      playSfx('fish', vol);
    },
    [playSfx]
  );

  const syncAmbience = useCallback(
    (activeScene, enabled, activeTod = todRef.current) => {
      const pool = ambiencePoolRef.current;
      if (!pool.size) return;

      if (!enabled) {
        pool.forEach((el) => el.pause());
        return;
      }

      const activeSpecs =
        activeTod === 'night'
          ? NIGHT_AMBIENCE_LAYERS
          : [SCENE_AMBIENCE[activeScene] || SCENE_AMBIENCE[0]];

      const volScale = calmModeRef?.current ? 0.65 : 1;
      const wanted = new Map(activeSpecs.map((s) => [s.src, s.volume * volScale]));

      pool.forEach((el, src) => {
        if (!wanted.has(src)) {
          el.pause();
          return;
        }
        el.volume = wanted.get(src);
        const p = el.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      });
    },
    [todRef, calmModeRef]
  );

  const toggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      soundOnRef.current = next;
      syncAmbience(sceneIdxRef.current, next, todRef.current);
      return next;
    });
  }, [sceneIdxRef, todRef, syncAmbience]);

  useEffect(() => {
    const pool = new Map();
    const allAmbience = [...SCENE_AMBIENCE, ...NIGHT_AMBIENCE_LAYERS];

    allAmbience.forEach(({ src }) => {
      if (pool.has(src)) return;
      const el = new Audio(src);
      el.loop = true;
      el.preload = 'auto';
      pool.set(src, el);
    });
    ambiencePoolRef.current = pool;

    const sfx = {};
    Object.entries(SFX_CONFIG).forEach(([key, src]) => {
      const el = new Audio(src);
      el.preload = 'auto';
      sfx[key] = el;
    });
    sfxPoolRef.current = sfx;

    syncAmbience(sceneIdxRef.current, soundOnRef.current, todRef.current);

    const unlock = () => {
      syncAmbience(sceneIdxRef.current, soundOnRef.current, todRef.current);
      window.removeEventListener('pointerdown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlock);
      pool.forEach((el) => {
        el.pause();
        el.src = '';
      });
      Object.values(sfx).forEach((el) => {
        el.pause();
        el.src = '';
      });
      ambiencePoolRef.current = new Map();
      sfxPoolRef.current = {};
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [sceneIdxRef, todRef, syncAmbience]);

  return {
    soundOn,
    soundOnRef,
    toggleSound,
    syncAmbience,
    playSfx,
    playFishSplash,
    playWingFlaps,
  };
}
