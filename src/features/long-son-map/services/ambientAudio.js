export function createAmbientAudio() {
  let ctx = null;
  let masterGain = null;
  let surfGain = null;
  let forestGain = null;
  let surfFilter = null;
  let noiseNodes = [];
  let lfoNode = null;
  let birdTimer = null;
  let chimeTimer = null;
  let active = false;

  const spatial = {
    water: 0.75,
    forest: 0.25,
    temple: 0.0,
    altitude: 0.65,
  };

  let lastRippleSoundAt = 0;
  let lastSpatialPushAt = 0;
  let lastSurfGainTarget = -1;
  let lastSurfFreqTarget = -1;
  let lastForestGainTarget = -1;

  function disconnectOnEnd(osc, ...nodes) {
    osc.onended = () => {
      try { osc.disconnect(); } catch (_) {}
      for (const n of nodes) {
        try { n.disconnect(); } catch (_) {}
      }
      osc.onended = null;
    };
  }

  function scheduleParamTarget(param, target, now, timeConstant) {
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.setTargetAtTime(target, now, timeConstant);
  }

  function scheduleBirdChirp() {
    if (!active || !ctx || !masterGain) return;
    const baseDelay = spatial.forest > 0.45 ? 3200 : 5400;
    const delayMs = baseDelay + Math.random() * 5200;
    birdTimer = setTimeout(() => {
      if (!active || !ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const forestBoost = 0.35 + spatial.forest * 0.95;
      const chirps = Math.random() > 0.35 ? 2 : 1;
      for (let i = 0; i < chirps; i++) {
        const t0 = now + i * (0.14 + Math.random() * 0.05);
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const baseF = 2300 + Math.random() * 950;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseF, t0);
        osc.frequency.exponentialRampToValueAtTime(baseF * 1.26, t0 + 0.055);
        osc.frequency.exponentialRampToValueAtTime(baseF * 0.91, t0 + 0.12);
        const peak = 0.026 * forestBoost * spatial.altitude;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(Math.max(0.002, peak), t0 + 0.022);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
        osc.connect(g);
        g.connect(masterGain);
        disconnectOnEnd(osc, g);
        osc.start(t0);
        osc.stop(t0 + 0.14);
      }
      scheduleBirdChirp();
    }, delayMs);
  }

  function scheduleTempleChime() {
    if (!active || !ctx || !masterGain) return;
    const delayMs = 6200 + Math.random() * 6800;
    chimeTimer = setTimeout(() => {
      if (!active || !ctx || ctx.state !== 'running') return;
      if (spatial.temple > 0.25) {
        const now = ctx.currentTime;
        const notes = [587.33, 659.25, 880.0, 987.77];
        const freq = notes[Math.floor(Math.random() * notes.length)];
        const peak = 0.022 * spatial.temple;

        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const g = ctx.createGain();
        osc1.type = 'sine';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(freq, now);
        osc2.frequency.setValueAtTime(freq * 2.01, now);

        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);

        const g2 = ctx.createGain();
        g2.gain.value = 0.22;

        osc1.connect(g);
        osc2.connect(g2);
        g2.connect(g);
        g.connect(masterGain);
        disconnectOnEnd(osc1, g);
        disconnectOnEnd(osc2, g2);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 2.35);
        osc2.stop(now + 2.35);
      }
      scheduleTempleChime();
    }, delayMs);
  }

  function initGraph() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(ctx.destination);

    const sr = ctx.sampleRate;
    const len = sr * 4;
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.96300 * b1 + white * 0.2965164;
      b2 = 0.57000 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
    }

    const surfSrc = ctx.createBufferSource();
    surfSrc.buffer = buf;
    surfSrc.loop = true;

    surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 420;

    surfGain = ctx.createGain();
    surfGain.gain.value = 0.45;

    lfoNode = ctx.createOscillator();
    lfoNode.type = 'sine';
    lfoNode.frequency.value = 0.13;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.18;
    lfoNode.connect(lfoGain);
    lfoGain.connect(surfGain.gain);

    surfSrc.connect(surfFilter);
    surfFilter.connect(surfGain);
    surfGain.connect(masterGain);

    const forestSrc = ctx.createBufferSource();
    forestSrc.buffer = buf;
    forestSrc.loop = true;

    const forestFilter = ctx.createBiquadFilter();
    forestFilter.type = 'bandpass';
    forestFilter.frequency.value = 1080;
    forestFilter.Q.value = 1.4;

    forestGain = ctx.createGain();
    forestGain.gain.value = 0.12;

    forestSrc.connect(forestFilter);
    forestFilter.connect(forestGain);
    forestGain.connect(masterGain);

    surfSrc.start();
    forestSrc.start(0, 1.3);
    lfoNode.start();
    noiseNodes = [surfSrc, forestSrc];
    return true;
  }

  function updateSpatial(cam) {
    if (!cam) return;
    const dForest = Math.hypot(cam.x - 920, cam.y - 690);
    const forestW = Math.max(0, Math.min(1, 1 - (dForest - 120) / 360));

    const dTemple = Math.hypot(cam.x - 1182, cam.y - 657);
    const zoomIn = Math.max(0, Math.min(1, (cam.zoom - 2.0) / 2.2));
    const templeW = Math.max(0, Math.min(1, 1 - (dTemple - 70) / 220)) * zoomIn;

    const waterW = Math.max(0.25, Math.min(1, 1 - forestW * 0.65 - templeW * 0.45));
    const altW = 0.58 + 0.42 * Math.max(0, Math.min(1, (cam.zoom - 1.0) / 3.2));

    spatial.forest = forestW;
    spatial.temple = templeW;
    spatial.water = waterW;
    spatial.altitude = altW;

    if (!active || !ctx || ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - lastSpatialPushAt < 120) return;

    const nextSurfGain = 0.48 * waterW * altW;
    const nextSurfFreq = 340 + waterW * 180 + zoomIn * 90;
    const nextForestGain = 0.06 + 0.36 * forestW * altW;
    const changed =
      Math.abs(nextSurfGain - lastSurfGainTarget) > 0.004 ||
      Math.abs(nextSurfFreq - lastSurfFreqTarget) > 2.5 ||
      Math.abs(nextForestGain - lastForestGainTarget) > 0.004;
    if (!changed) return;

    lastSpatialPushAt = nowMs;
    lastSurfGainTarget = nextSurfGain;
    lastSurfFreqTarget = nextSurfFreq;
    lastForestGainTarget = nextForestGain;

    const now = ctx.currentTime;
    if (surfGain) {
      scheduleParamTarget(surfGain.gain, nextSurfGain, now, 0.35);
    }
    if (surfFilter) {
      scheduleParamTarget(surfFilter.frequency, nextSurfFreq, now, 0.35);
    }
    if (forestGain) {
      scheduleParamTarget(forestGain.gain, nextForestGain, now, 0.35);
    }
  }

  function playPinClick() {
    if (!active || !ctx || ctx.state !== 'running' || !masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.055);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc.connect(g);
    g.connect(masterGain);
    disconnectOnEnd(osc, g);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  function playWaterRipple() {
    if (!active || !ctx || ctx.state !== 'running' || !masterGain) return;
    const nowMs = performance.now();
    if (nowMs - lastRippleSoundAt < 380) return;
    lastRippleSoundAt = nowMs;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const f0 = 620 + Math.random() * 180;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 1.48, now + 0.065);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.022, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    osc.connect(g);
    g.connect(masterGain);
    disconnectOnEnd(osc, g);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  function playCompassTick() {
    if (!active || !ctx || ctx.state !== 'running' || !masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1580, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.028);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.028, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
    osc.connect(g);
    g.connect(masterGain);
    disconnectOnEnd(osc, g);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  function toggle() {
    if (!ctx && !initGraph()) return false;
    active = !active;
    const now = ctx.currentTime;
    if (active) {
      if (ctx.state === 'suspended') ctx.resume();
      lastSpatialPushAt = 0;
      lastSurfGainTarget = -1;
      lastSurfFreqTarget = -1;
      lastForestGainTarget = -1;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.linearRampToValueAtTime(0.24, now + 0.6);
      scheduleBirdChirp();
      scheduleTempleChime();
    } else {
      clearTimeout(birdTimer);
      clearTimeout(chimeTimer);
      birdTimer = null;
      chimeTimer = null;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    }
    return active;
  }

  function destroy() {
    active = false;
    clearTimeout(birdTimer);
    clearTimeout(chimeTimer);
    birdTimer = null;
    chimeTimer = null;
    try {
      noiseNodes.forEach((n) => { n.stop(); n.disconnect(); });
      lfoNode?.stop();
      lfoNode?.disconnect();
      masterGain?.disconnect();
      ctx?.close();
    } catch (_) {}
    noiseNodes = [];
    ctx = null;
    masterGain = null;
    surfGain = null;
    forestGain = null;
    surfFilter = null;
    lfoNode = null;
  }

  return {
    toggle,
    destroy,
    updateSpatial,
    playPinClick,
    playWaterRipple,
    playCompassTick,
    isActive: () => active,
  };
}
