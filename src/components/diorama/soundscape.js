export function createDioramaSoundscape() {
  let ctx = null;
  let masterGain = null;
  let isEnabled = false;
  let isLoaded = false;
  let isLoading = false;
  let isDisposed = false;
  let inView = true;
  let tabVisible = true;
  let lastFlapAt = 0;
  let noiseBuffer = null;

  const loops = {};
  let splashBuffer = null;

  const ensureContextAndLoad = async () => {
    if (isDisposed || isLoaded || isLoading) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    isLoading = true;
    try {
      if (!ctx) {
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0;
        masterGain.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const files = {
        river: '/audio/river-ambient.mp3?v=2',
        birds: '/audio/forest-birds.mp3',
        gulls: '/audio/coastal-gulls.mp3',
        timber: '/audio/timber-build.mp3?v=2',
        leaf: '/audio/leaf-rustle.mp3',
        oar: '/audio/oar-row.mp3',
        splash: '/audio/fish-splash.mp3',
      };

      const decoded = {};
      await Promise.all(
        Object.entries(files).map(async ([key, url]) => {
          const res = await fetch(url);
          const arr = await res.arrayBuffer();
          decoded[key] = await ctx.decodeAudioData(arr);
        })
      );

      if (isDisposed) return;

      const staticPan = { river: 0, birds: -0.1, gulls: -0.24, timber: 0.34, leaf: 0.08, oar: -0.15 };
      ['river', 'birds', 'gulls', 'timber', 'leaf', 'oar'].forEach((key) => {
        const gain = ctx.createGain();
        gain.gain.value = 0;

        const src = ctx.createBufferSource();
        src.buffer = decoded[key];
        src.loop = true;
        src.connect(gain);

        if (typeof ctx.createStereoPanner === 'function') {
          const panner = ctx.createStereoPanner();
          panner.pan.value = staticPan[key] || 0;
          gain.connect(panner);
          panner.connect(masterGain);
        } else {
          gain.connect(masterGain);
        }
        src.start(0);

        loops[key] = { src, gain };
      });

      splashBuffer = decoded.splash;
      const nb = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.22), ctx.sampleRate);
      const chData = nb.getChannelData(0);
      for (let i = 0; i < chData.length; i += 1) {
        const env = Math.sin((i / chData.length) * Math.PI);
        chData[i] = (Math.random() * 2 - 1) * env * env;
      }
      noiseBuffer = nb;
      isLoaded = true;
    } catch {
    } finally {
      isLoading = false;
    }
  };

  const triggerSplash = (volume = 0.34, pan = 0) => {
    if (!ctx || !masterGain || !splashBuffer || !isEnabled || !inView || !tabVisible) return;
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = splashBuffer;
    gain.gain.value = volume;
    src.connect(gain);
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      gain.connect(panner);
      panner.connect(masterGain);
    } else {
      gain.connect(masterGain);
    }
    src.start(0);
  };

  const triggerWingFlap = (volume = 0.28, pan = 0) => {
    if (!ctx || !masterGain || !noiseBuffer || !isEnabled || !inView || !tabVisible) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 260;
    filter.Q.value = 1.1;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter);
    filter.connect(gain);
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      gain.connect(panner);
      panner.connect(masterGain);
    } else {
      gain.connect(masterGain);
    }
    src.start(0);
  };

  return {
    async setEnabled(next) {
      isEnabled = Boolean(next);
      if (isEnabled) {
        await ensureContextAndLoad();
        if (ctx && ctx.state === 'suspended') {
          try {
            await ctx.resume();
          } catch {
          }
        }
      }
      if (ctx && masterGain) {
        const targetMaster = isEnabled && inView && tabVisible ? 0.85 : 0;
        masterGain.gain.setTargetAtTime(targetMaster, ctx.currentTime, 0.25);
      }
      return isEnabled;
    },

    setFocusState(nextInView, nextTabVisible) {
      inView = nextInView;
      tabVisible = nextTabVisible;
      if (ctx && masterGain) {
        const targetMaster = isEnabled && inView && tabVisible ? 0.85 : 0;
        masterGain.gain.setTargetAtTime(targetMaster, ctx.currentTime, 0.22);
      }
    },

    update(p, buildProgress, _elapsed, spatial = {}) {
      if (!isLoaded || !ctx || !masterGain || !isEnabled || !inView || !tabVisible) return;

      const {
        fishSplashed = false,
        fishDist = 999,
        fishPan = 0,
        nearestEgretDist = 999,
        egretPan = 0,
      } = spatial;
      const now = ctx.currentTime;
      const isBuilding = buildProgress > 0.01 && buildProgress < 0.90;

      const baseRiver = p < 0.72 ? 0.26 : 0.14;
      const riverVol = isBuilding ? 0.06 : baseRiver;
      const birdsVol = isBuilding
        ? 0.04
        : p < 0.40
          ? 0.46
          : Math.max(0.08, 0.46 - (p - 0.40) * 1.1);
      const gullsVol = isBuilding
        ? 0.06
        : p < 0.34
          ? 0.0
          : p < 0.84
            ? Math.min(0.45, (p - 0.34) * 1.3)
            : Math.max(0.14, 0.45 - (p - 0.84) * 1.8);
      const timberVol = isBuilding
        ? 1.18 * Math.sin(Math.min(1, (buildProgress - 0.01) / 0.89) * Math.PI * 0.82 + 0.18)
        : 0.0;

      const canopyBell =
        p >= 0.13 && p <= 0.28 ? Math.sin(((p - 0.13) / 0.15) * Math.PI) * 0.58 : 0.0;
      const bendLeafBell =
        p >= 0.65 && p <= 0.74 ? Math.sin(((p - 0.65) / 0.09) * Math.PI) * 0.40 : 0.0;
      const leafVol = isBuilding ? 0.0 : Math.max(canopyBell, bendLeafBell);

      const oarVol =
        p >= 0.41 && p <= 0.70 ? Math.sin(((p - 0.41) / 0.29) * Math.PI) * 0.54 : 0.0;

      if (loops.river) loops.river.gain.gain.setTargetAtTime(riverVol, now, 0.22);
      if (loops.birds) loops.birds.gain.gain.setTargetAtTime(birdsVol, now, 0.22);
      if (loops.gulls) loops.gulls.gain.gain.setTargetAtTime(gullsVol, now, 0.22);
      if (loops.timber) loops.timber.gain.gain.setTargetAtTime(timberVol, now, 0.12);
      if (loops.leaf) loops.leaf.gain.gain.setTargetAtTime(leafVol, now, 0.16);
      if (loops.oar) loops.oar.gain.gain.setTargetAtTime(oarVol, now, 0.22);

      if (fishSplashed && fishDist < 24.0) {
        const prox = Math.max(0, Math.min(1, 1 - (fishDist - 4.0) / 20.0));
        triggerSplash(0.32 + prox * 0.65, fishPan);
      }

      const clockSec = performance.now() * 0.001;
      if (nearestEgretDist < 17.0 && clockSec - lastFlapAt > 0.36) {
        const prox = Math.max(0, Math.min(1, 1 - (nearestEgretDist - 3.0) / 14.0));
        triggerWingFlap(0.12 + prox * 0.30, egretPan);
        lastFlapAt = clockSec;
      }
    },

    dispose() {
      isDisposed = true;
      Object.values(loops).forEach(({ src }) => {
        try {
          src.stop();
        } catch {
        }
      });
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
