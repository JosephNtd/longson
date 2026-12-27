import { useCallback, useEffect, useRef, useState } from 'react';
import {
  NIGHT_AMBIENCE_LAYERS,
  SCENE_AMBIENCE,
  SFX_CONFIG,
} from './constants';

export function usePaperAudio(sceneIdxRef, todRef, calmModeRef) {
  const [soundOn, setSoundOn] = useState(true);
  const soundOnRef = useRef(true);
  const [volume, setVolumeState] = useState(0.85);
  const volumeRef = useRef(0.85);
  const ambiencePoolRef = useRef(new Map());
  const sfxPoolRef = useRef({});
  const lastFishSfxRef = useRef(0);
  const audioCtxRef = useRef(null);
  const fadeRafRef = useRef(0);
  const fadeTargetsRef = useRef(new Map());

  const withAudioCtx = useCallback((fn) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx
          .resume()
          .then(() => {
            if (audioCtxRef.current === ctx && ctx.state === 'running') {
              fn(ctx);
            }
          })
          .catch(() => {});
      } else if (ctx.state === 'running') {
        fn(ctx);
      }
    } catch {
      // Ignore Web Audio errors on restricted devices
    }
  }, []);

  const playWingFlaps = useCallback(
    ({ count = 5, interval = 0.26, baseGain = 0.22, fadeOut = true } = {}) => {
      if (!soundOnRef.current || calmModeRef?.current || document.hidden) return;
      withAudioCtx((ctx) => {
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
      });
    },
    [calmModeRef, withAudioCtx]
  );

  const playPaperPopupSequence = useCallback(() => {
    if (!soundOnRef.current || calmModeRef?.current || document.hidden) return;
    withAudioCtx((ctx) => {
      const now = ctx.currentTime;
      const dur = 0.24;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;

      // 3 nhịp bật giấy bìa (Lầu Cấm -> Nhà Hội/Khách -> Cổng Tam Quan & Tường rào)
      const beats = [
        { delay: 0.02, freq: 1150, gain: 0.14, thud: 135 },
        { delay: 0.35, freq: 1320, gain: 0.16, thud: 155 },
        { delay: 0.72, freq: 980, gain: 0.18, thud: 120 },
      ];

      beats.forEach(({ delay, freq, gain, thud }) => {
        const t = now + delay;
        // Tiếng sột soạt giấy bìa lật mở
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.setValueAtTime(1.4, t);
        bp.frequency.setValueAtTime(freq * 0.65, t);
        bp.frequency.exponentialRampToValueAtTime(freq * 1.45, t + 0.08);
        bp.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(gain, t + 0.045);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        src.connect(bp);
        bp.connect(g);
        g.connect(ctx.destination);
        src.start(t);
        src.stop(t + dur + 0.02);

        // Tiếng "bụp" nhẹ khi nếp giấy đứng khựng lại
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(thud, t + 0.12);
        osc.frequency.exponentialRampToValueAtTime(52, t + 0.22);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0.0001, t + 0.11);
        og.gain.linearRampToValueAtTime(gain * 0.65, t + 0.13);
        og.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        osc.connect(og);
        og.connect(ctx.destination);
        osc.start(t + 0.11);
        osc.stop(t + 0.26);
      });

      // Chuỗi tiếng "kịch - kịch - kịch" như đặt từng đoạn gạch tường rào nối dài từ Cổng Tam Quan (0.82s → 1.56s)
      const brickCount = 7;
      for (let i = 0; i < brickCount; i += 1) {
        const bt = now + 0.84 + i * 0.105;
        const vol = 0.11 * (1 - i * 0.06);

        // Nhịp gõ gạch/đất nung gọn chắc
        const bOsc = ctx.createOscillator();
        bOsc.type = 'triangle';
        const basePitch = 340 + (i % 3) * 32 - i * 10;
        bOsc.frequency.setValueAtTime(basePitch, bt);
        bOsc.frequency.exponentialRampToValueAtTime(115, bt + 0.048);

        const bGain = ctx.createGain();
        bGain.gain.setValueAtTime(0.0001, bt);
        bGain.gain.linearRampToValueAtTime(vol, bt + 0.005);
        bGain.gain.exponentialRampToValueAtTime(0.0001, bt + 0.06);

        bOsc.connect(bGain);
        bGain.connect(ctx.destination);
        bOsc.start(bt);
        bOsc.stop(bt + 0.065);

        // Một thoáng sạn gạch/giấy khô sắc mảnh
        const bSrc = ctx.createBufferSource();
        bSrc.buffer = buf;
        const bFilter = ctx.createBiquadFilter();
        bFilter.type = 'bandpass';
        bFilter.Q.setValueAtTime(2.6, bt);
        bFilter.frequency.setValueAtTime(1850 + (i % 2) * 240, bt);

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.0001, bt);
        nGain.gain.linearRampToValueAtTime(vol * 0.65, bt + 0.004);
        nGain.gain.exponentialRampToValueAtTime(0.0001, bt + 0.036);

        bSrc.connect(bFilter);
        bFilter.connect(nGain);
        nGain.connect(ctx.destination);
        bSrc.start(bt);
        bSrc.stop(bt + 0.045);
      }
    });
  }, [calmModeRef, withAudioCtx]);

  const playPaperFoldDownSequence = useCallback(() => {
    if (!soundOnRef.current || calmModeRef?.current || document.hidden) return;
    withAudioCtx((ctx) => {
      const now = ctx.currentTime;
      const dur = 0.2;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;

      // 3 nhịp gập giấy thu gọn ngược từ ngoài vào trong (Tường & Cổng → Nhà Hội → Lầu Cấm)
      [
        { delay: 0.02, fStart: 1380, fEnd: 480, gain: 0.12 },
        { delay: 0.14, fStart: 1180, fEnd: 420, gain: 0.11 },
        { delay: 0.26, fStart: 960, fEnd: 360, gain: 0.10 },
      ].forEach(({ delay, fStart, fEnd, gain }) => {
        const t = now + delay;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.setValueAtTime(1.5, t);
        bp.frequency.setValueAtTime(fStart, t);
        bp.frequency.exponentialRampToValueAtTime(fEnd, t + dur);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(gain, t + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        src.connect(bp);
        bp.connect(g);
        g.connect(ctx.destination);
        src.start(t);
        src.stop(t + dur + 0.02);
      });
    });
  }, [calmModeRef, withAudioCtx]);

  const playPaperStageOpen = useCallback(
    (variant = 'estuary') => {
      if (!soundOnRef.current || calmModeRef?.current || document.hidden) return;
      const pageEl = sfxPoolRef.current.pageTurn;
      if (pageEl) {
        try {
          pageEl.volume = 0.22;
          pageEl.currentTime = 0;
          const p = pageEl.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch {
          // Ignore autoplay restriction
        }
      }

      withAudioCtx((ctx) => {
        const now = ctx.currentTime;
        // 2. Chuỗi 5 nốt Ngũ cung Nam Bộ giả lập tiếng gảy Đàn Tranh / ống tre ấm áp khớp 5 nhịp Pop-Up
        const notes =
          variant === 'fleet'
            ? [
                { delay: 0.04, freq: 329.63, dur: 0.95, gain: 0.058 }, // E4
                { delay: 0.16, freq: 392.0, dur: 0.95, gain: 0.062 },  // G4
                { delay: 0.28, freq: 440.0, dur: 1.0, gain: 0.066 },   // A4
                { delay: 0.4, freq: 493.88, dur: 1.05, gain: 0.07 },   // B4
                { delay: 0.53, freq: 659.25, dur: 1.45, gain: 0.075 }, // E5
              ]
            : [
                { delay: 0.04, freq: 293.66, dur: 0.95, gain: 0.056 }, // D4
                { delay: 0.17, freq: 329.63, dur: 0.95, gain: 0.06 },  // E4
                { delay: 0.3, freq: 392.0, dur: 1.0, gain: 0.064 },    // G4
                { delay: 0.43, freq: 440.0, dur: 1.05, gain: 0.068 },  // A4
                { delay: 0.57, freq: 587.33, dur: 1.45, gain: 0.074 }, // D5
              ];

        notes.forEach(({ delay, freq, dur, gain }) => {
          const t = now + delay;

          // Bộ lọc lowpass tự dịu xuống theo độ ngân dây đàn (tạo âm sắc tơ ấm, không chói điện tử)
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(Math.min(2800, freq * 5.2), t);
          lp.frequency.exponentialRampToValueAtTime(Math.max(520, freq * 1.6), t + dur * 0.72);
          lp.Q.setValueAtTime(0.9, t);

          const masterG = ctx.createGain();
          masterG.gain.setValueAtTime(0.0001, t);
          masterG.gain.linearRampToValueAtTime(gain, t + 0.009);
          masterG.gain.exponentialRampToValueAtTime(0.0001, t + dur);

          // Sóng chính (sine ấm) + pha nhẹ triangle cho độ gảy dây
          const osc1 = ctx.createOscillator();
          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(freq, t);

          const osc2 = ctx.createOscillator();
          osc2.type = 'triangle';
          osc2.frequency.setValueAtTime(freq, t);
          const triG = ctx.createGain();
          triG.gain.setValueAtTime(0.32, t);

          // Hòa âm bậc 2 ngân ngắn tạo ánh trong trẻo đặc trưng Đàn Tranh
          const harm = ctx.createOscillator();
          harm.type = 'sine';
          harm.frequency.setValueAtTime(freq * 2, t);
          const harmG = ctx.createGain();
          harmG.gain.setValueAtTime(0.2, t);
          harmG.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.42);

          osc1.connect(lp);
          osc2.connect(triG);
          triG.connect(lp);
          harm.connect(harmG);
          harmG.connect(lp);
          lp.connect(masterG);
          masterG.connect(ctx.destination);

          osc1.start(t);
          osc2.start(t);
          harm.start(t);
          osc1.stop(t + dur + 0.04);
          osc2.stop(t + dur + 0.04);
          harm.stop(t + dur * 0.46);
        });
      });
    },
    [calmModeRef, withAudioCtx]
  );

  const playTempleChime = useCallback(() => {
    if (!soundOnRef.current || document.hidden) return;
    withAudioCtx((ctx) => {
      const now = ctx.currentTime;
      // Tiếng chuông đồng / khánh cổ rất êm và trầm ấm khi chạm vào Nhà Lớn
      [
        { freq: 392, gain: 0.08, dur: 1.45 },
        { freq: 786, gain: 0.032, dur: 0.95 },
        { freq: 1178, gain: 0.014, dur: 0.55 },
      ].forEach(({ freq, gain, dur }) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(gain, now + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.03);
      });
    });
  }, [withAudioCtx]);

  const playButotaiOpen = useCallback(() => {
    if (!soundOnRef.current || calmModeRef?.current || document.hidden) return;
    withAudioCtx((ctx) => {
      const now = ctx.currentTime;
      const master = volumeRef.current;

      // 1. Crisp wooden hyoshigi / brass latch unclick (0.00s & 0.14s)
      [
        { delay: 0.0, freq: 860, endFreq: 310, dur: 0.07, gain: 0.12 * master },
        { delay: 0.14, freq: 1120, endFreq: 420, dur: 0.06, gain: 0.09 * master },
      ].forEach(({ delay, freq, endFreq, dur, gain }) => {
        const t = now + delay;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(gain, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      });

      // 2. Soft dry wooden door swing whoosh (0.32s -> 1.15s)
      const dur = 0.85;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const tSwing = now + 0.32;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.8, tSwing);
      bp.frequency.setValueAtTime(240, tSwing);
      bp.frequency.exponentialRampToValueAtTime(520, tSwing + 0.35);
      bp.frequency.exponentialRampToValueAtTime(180, tSwing + dur);
      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.0001, tSwing);
      wg.gain.linearRampToValueAtTime(0.09 * master, tSwing + 0.16);
      wg.gain.exponentialRampToValueAtTime(0.0001, tSwing + dur);
      src.connect(bp);
      bp.connect(wg);
      wg.connect(ctx.destination);
      src.start(tSwing);
      src.stop(tSwing + dur + 0.02);
    });
  }, [calmModeRef, withAudioCtx]);

  const playSfx = useCallback((key, vol = 0.45, rateJitter = 0) => {
    const el = sfxPoolRef.current[key];
    if (!soundOnRef.current || !el) return;
    try {
      el.volume = Math.max(0, Math.min(1, vol * volumeRef.current));
      el.playbackRate = rateJitter > 0 ? 1 + (Math.random() * 2 - 1) * rateJitter : 1;
      el.currentTime = 0;
      const p = el.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      // Autoplay blocked before first gesture
    }
  }, []);

  const playSaltRake = useCallback((speed = 1) => {
    if (!soundOnRef.current || document.hidden) return;
    const clamped = Math.max(0.5, Math.min(2.2, speed));
    withAudioCtx((ctx) => {
      const now = ctx.currentTime;
      const master = volumeRef.current;
      const dur = 0.24 / Math.sqrt(clamped);
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (Math.random() > 0.35 ? 1 : 0.25);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(2900 + clamped * 480, now);
      hp.frequency.exponentialRampToValueAtTime(4200 + clamped * 520, now + dur);
      hp.Q.setValueAtTime(1.6, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(Math.min(0.16, 0.085 * clamped) * master, now + 0.035);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(hp);
      hp.connect(g);
      g.connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.02);
    });
  }, [withAudioCtx]);

  const playWindGust = useCallback((intensity = 1) => {
    if (!soundOnRef.current || document.hidden) return;
    const k = Math.max(0.45, Math.min(1.9, intensity));
    withAudioCtx((ctx) => {
      const now = ctx.currentTime;
      const master = volumeRef.current;
      const dur = 0.65 + k * 0.16;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.35, now);
      bp.frequency.setValueAtTime(240 + k * 60, now);
      bp.frequency.exponentialRampToValueAtTime(520 + k * 220, now + 0.24);
      bp.frequency.exponentialRampToValueAtTime(195, now + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(Math.min(0.18, 0.11 * k) * master, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.02);
    });
  }, [withAudioCtx]);

  // Cozy evening wood-ember crackle when stoking the Act III stilt-house hearth
  const playHearthCrackle = useCallback(() => {
    if (!soundOnRef.current || document.hidden) return;
    withAudioCtx((ctx) => {
      const now = ctx.currentTime;
      const master = volumeRef.current;
      const dur = 0.52;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        const spark = Math.random() > 0.986 ? (Math.random() * 2 - 1) * 0.95 : (Math.random() * 2 - 1) * 0.12;
        data[i] = spark;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1850, now);
      bp.Q.setValueAtTime(0.9, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.12 * master, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.02);
    });
  }, [withAudioCtx]);

  // Authentic low ceremonial communal drum (Trống cái Nhà Lớn — Đạo Ông Trần, 1910–1929)
  const playVillageDrum = useCallback(() => {
    if (!soundOnRef.current || document.hidden) return;
    withAudioCtx((ctx) => {
      const now = ctx.currentTime;
      const master = volumeRef.current;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(64, now + 0.34);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.24 * master, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.72);

      // Crisp skin-slap transient
      const dur = 0.06;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, now);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.14 * master, now);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(lp);
      lp.connect(sg);
      sg.connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.01);
    });
  }, [withAudioCtx]);

  const playCardSlide = useCallback(() => {
    if (!soundOnRef.current || calmModeRef?.current || document.hidden) return;
    withAudioCtx((ctx) => {
      const now = ctx.currentTime;
      const master = volumeRef.current;
      const dur = 0.34;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.8, now);
      bp.frequency.setValueAtTime(420, now);
      bp.frequency.exponentialRampToValueAtTime(980, now + dur * 0.72);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.09 * master, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.02);
    });
  }, [calmModeRef, withAudioCtx]);

  const pentatonicIdxRef = useRef(0);
  const playPentatonicTouch = useCallback(() => {
    if (!soundOnRef.current || document.hidden) return;
    const scale = [293.66, 329.63, 392.0, 440.0, 587.33, 659.25];
    const freq = scale[pentatonicIdxRef.current % scale.length];
    pentatonicIdxRef.current += 1;
    withAudioCtx((ctx) => {
      const now = ctx.currentTime;
      const master = volumeRef.current;
      const dur = 0.85;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(freq * 4.2, now);
      lp.frequency.exponentialRampToValueAtTime(freq * 1.5, now + dur * 0.7);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.052 * master, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    });
  }, [withAudioCtx]);

  const playFishSplash = useCallback(
    (vol) => {
      const nowMs = performance.now();
      if (document.hidden || nowMs - lastFishSfxRef.current <= 1200) return;
      lastFishSfxRef.current = nowMs;
      playSfx('fish', vol, 0.12);
    },
    [playSfx]
  );

  const runCrossfade = useCallback(() => {
    if (fadeRafRef.current) return;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.08, Math.max(0.001, (now - last) / 1000));
      last = now;
      const rate = dt / 0.72;
      let anyPending = false;
      const pool = ambiencePoolRef.current;
      const targets = fadeTargetsRef.current;

      pool.forEach((el, src) => {
        const target = targets.get(src) ?? 0;
        const cur = Number.isFinite(el.volume) ? el.volume : 0;
        const diff = target - cur;
        if (Math.abs(diff) <= 0.006) {
          el.volume = Math.max(0, Math.min(1, target));
          if (target <= 0 && !el.paused) el.pause();
        } else {
          const nextVol = Math.max(0, Math.min(1, cur + Math.sign(diff) * Math.min(Math.abs(diff), rate * 0.25 + Math.abs(diff) * 0.14)));
          el.volume = nextVol;
          anyPending = true;
        }
      });

      if (anyPending) {
        fadeRafRef.current = window.requestAnimationFrame(step);
      } else {
        fadeRafRef.current = 0;
      }
    };
    fadeRafRef.current = window.requestAnimationFrame(step);
  }, []);

  const syncAmbience = useCallback(
    (activeScene, enabled, activeTod = todRef.current) => {
      const pool = ambiencePoolRef.current;
      if (!pool.size) return;

      const targets = fadeTargetsRef.current;
      if (!enabled || document.hidden) {
        pool.forEach((el, src) => {
          targets.set(src, 0);
          if (!enabled) {
            el.volume = 0;
            el.pause();
          }
        });
        if (enabled && document.hidden) {
          pool.forEach((el) => el.pause());
        }
        return;
      }

      const activeSpecs =
        activeTod === 'night'
          ? NIGHT_AMBIENCE_LAYERS
          : [SCENE_AMBIENCE[activeScene] || SCENE_AMBIENCE[0]];

      const volScale = (calmModeRef?.current ? 0.65 : 1) * volumeRef.current;
      const wanted = new Map(activeSpecs.map((s) => [s.src, s.volume * volScale]));

      pool.forEach((el, src) => {
        if (!wanted.has(src)) {
          targets.set(src, 0);
          return;
        }
        const targetVol = wanted.get(src);
        targets.set(src, targetVol);
        if (el.paused) {
          el.volume = 0.001;
          const p = el.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      });

      runCrossfade();
    },
    [todRef, calmModeRef, runCrossfade]
  );

  const setVolume = useCallback(
    (rawVal) => {
      const next = Math.max(0, Math.min(1, Number(rawVal) || 0));
      volumeRef.current = next;
      setVolumeState(next);
      if (next === 0 && soundOnRef.current) {
        soundOnRef.current = false;
        setSoundOn(false);
        syncAmbience(sceneIdxRef.current, false, todRef.current);
      } else if (next > 0) {
        if (!soundOnRef.current) {
          soundOnRef.current = true;
          setSoundOn(true);
        }
        syncAmbience(sceneIdxRef.current, true, todRef.current);
      }
    },
    [sceneIdxRef, todRef, syncAmbience]
  );

  const toggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      soundOnRef.current = next;
      if (next && volumeRef.current <= 0.02) {
        volumeRef.current = 0.75;
        setVolumeState(0.75);
      }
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
      el.preload = 'metadata';
      el.volume = 0;
      pool.set(src, el);
    });
    ambiencePoolRef.current = pool;

    const sfx = {};
    Object.entries(SFX_CONFIG).forEach(([key, src]) => {
      const el = new Audio(src);
      el.preload = 'metadata';
      sfx[key] = el;
    });
    sfxPoolRef.current = sfx;

    syncAmbience(sceneIdxRef.current, soundOnRef.current, todRef.current);

    const removeUnlock = () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };

    const unlock = (e) => {
      if (e?.target?.closest?.('[data-sound-toggle="true"]')) {
        removeUnlock();
        return;
      }
      if (soundOnRef.current) {
        syncAmbience(sceneIdxRef.current, true, todRef.current);
      }
      removeUnlock();
    };

    const onVisibility = () => {
      if (document.hidden) {
        pool.forEach((el) => el.pause());
      } else if (soundOnRef.current) {
        syncAmbience(sceneIdxRef.current, true, todRef.current);
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      removeUnlock();
      document.removeEventListener('visibilitychange', onVisibility);
      if (fadeRafRef.current) {
        window.cancelAnimationFrame(fadeRafRef.current);
        fadeRafRef.current = 0;
      }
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
    volume,
    setVolume,
    toggleSound,
    syncAmbience,
    playSfx,
    playFishSplash,
    playWingFlaps,
    playPaperPopupSequence,
    playPaperFoldDownSequence,
    playPaperStageOpen,
    playTempleChime,
    playButotaiOpen,
    playSaltRake,
    playWindGust,
    playHearthCrackle,
    playVillageDrum,
    playCardSlide,
    playPentatonicTouch,
  };
}
