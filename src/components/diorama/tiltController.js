
class OneEuroFilter {
  constructor(minCutoff = 0.85, beta = 0.045, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this.xPrev = null;
    this.dxPrev = 0;
  }

  static alpha(cutoff, dt) {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }

  reset(value = 0) {
    this.xPrev = value;
    this.dxPrev = 0;
  }

  filter(x, dt) {
    if (!Number.isFinite(x)) return this.xPrev ?? 0;
    const safeDt = Math.min(0.05, Math.max(0.008, dt || 0.016));
    if (this.xPrev === null) {
      this.xPrev = x;
      this.dxPrev = 0;
      return x;
    }
    const dx = (x - this.xPrev) / safeDt;
    const aD = OneEuroFilter.alpha(this.dCutoff, safeDt);
    const dxHat = aD * dx + (1 - aD) * this.dxPrev;
    const cutoff = this.minCutoff + this.beta * Math.abs(dxHat);
    const aX = OneEuroFilter.alpha(cutoff, safeDt);
    const xHat = aX * x + (1 - aX) * this.xPrev;
    this.xPrev = xHat;
    this.dxPrev = dxHat;
    return xHat;
  }
}

function getScreenAngle() {
  if (typeof window === 'undefined') return 0;
  if (window.screen?.orientation && typeof window.screen.orientation.angle === 'number') {
    return window.screen.orientation.angle;
  }
  if (typeof window.orientation === 'number') {
    return window.orientation;
  }
  return 0;
}

function applyDeadzone(val, deadzone) {
  if (Math.abs(val) <= deadzone) return 0;
  return val - Math.sign(val) * deadzone;
}

export function needsIOSMotionPermission() {
  if (typeof window === 'undefined') return false;
  if (window.__lsTiltPermGranted) return false;
  const dmPerm =
    typeof window.DeviceMotionEvent !== 'undefined' &&
    typeof window.DeviceMotionEvent.requestPermission === 'function';
  const doPerm =
    typeof window.DeviceOrientationEvent !== 'undefined' &&
    typeof window.DeviceOrientationEvent.requestPermission === 'function';
  return dmPerm || doPerm;
}

export function requestTiltPermissionOnGesture() {
  if (typeof window === 'undefined') return;
  try {
    if (
      typeof window.DeviceMotionEvent !== 'undefined' &&
      typeof window.DeviceMotionEvent.requestPermission === 'function'
    ) {
      window.DeviceMotionEvent.requestPermission()
        .then((res) => {
          if (res === 'granted') window.__lsTiltPermGranted = true;
        })
        .catch(() => {});
    } else if (
      typeof window.DeviceOrientationEvent !== 'undefined' &&
      typeof window.DeviceOrientationEvent.requestPermission === 'function'
    ) {
      window.DeviceOrientationEvent.requestPermission()
        .then((res) => {
          if (res === 'granted') window.__lsTiltPermGranted = true;
        })
        .catch(() => {});
    }
  } catch {
  }
}

export function createTiltController({ onStatusChange } = {}) {
  const rollFilter = new OneEuroFilter(0.9, 0.05, 1.0);
  const pitchFilter = new OneEuroFilter(0.8, 0.04, 1.0);

  let status = 'unsupported';
  let listening = false;
  let hasMotionSample = false;
  let hasAnySample = false;
  let probeTimer = 0;

  const CALIB_SAMPLES = 6;
  let calibCount = 0;
  let calibRollSum = 0;
  let calibPitchSum = 0;
  let baseRoll = 0;
  let basePitch = 0;
  let calibrated = false;

  let rawRoll = 0;
  let rawPitch = 0;
  let lastSampleTs = 0;

  let outX = 0;
  let outY = 0;
  let smoothedX = 0;
  let smoothedY = 0;

  const DEADZONE_RAD = 0.024; // ~1.4 deg kills hand micro-tremor
  const MAX_ROLL_RAD = 0.42;  // ~24 deg full comfortable left/right tilt
  const MAX_PITCH_RAD = 0.31; // ~18 deg full comfortable forward/back tilt

  const setStatus = (next) => {
    if (status !== next) {
      status = next;
      if (typeof onStatusChange === 'function') onStatusChange(next);
    }
  };

  const resetCalibration = () => {
    calibCount = 0;
    calibRollSum = 0;
    calibPitchSum = 0;
    calibrated = false;
    rollFilter.reset(0);
    pitchFilter.reset(0);
    outX = 0;
    outY = 0;
  };

  const pushSample = (rollRad, pitchRad) => {
    if (!Number.isFinite(rollRad) || !Number.isFinite(pitchRad)) return;
    hasAnySample = true;
    rawRoll = rollRad;
    rawPitch = pitchRad;
    lastSampleTs = performance.now();

    if (!calibrated) {
      calibRollSum += rollRad;
      calibPitchSum += pitchRad;
      calibCount += 1;
      if (calibCount >= CALIB_SAMPLES) {
        baseRoll = calibRollSum / calibCount;
        basePitch = calibPitchSum / calibCount;
        calibrated = true;
      }
    }
  };

  const onDeviceMotion = (e) => {
    const g = e.accelerationIncludingGravity;
    if (!g || g.x === null || g.y === null || g.z === null) return;
    const gx = g.x;
    const gy = g.y;
    const gz = g.z;
    const mag = Math.hypot(gx, gy, gz);
    if (mag < 2.0) return; // Ignore near-zero freefall / invalid sensor frames

    hasMotionSample = true;

    const angle = getScreenAngle();
    let sx = gx;
    let sy = gy;
    if (angle === 90) {
      sx = -gy;
      sy = gx;
    } else if (angle === -90 || angle === 270) {
      sx = gy;
      sy = -gx;
    } else if (angle === 180) {
      sx = -gx;
      sy = -gy;
    }

    const rollRad = Math.atan2(sx, Math.hypot(sy, gz));
    const pitchRad = Math.atan2(gz, Math.hypot(sx, sy));
    pushSample(rollRad, pitchRad);
  };

  const onDeviceOrientation = (e) => {
    if (hasMotionSample) return;
    if (typeof e.gamma !== 'number' || typeof e.beta !== 'number') return;

    const betaRad = (e.beta * Math.PI) / 180;
    const gammaRad = (e.gamma * Math.PI) / 180;

    const verticalGuard = Math.max(0.22, Math.abs(Math.cos(betaRad)));
    const rollRad = gammaRad * verticalGuard;
    const pitchRad = Math.max(-1.2, Math.min(1.2, betaRad - Math.PI * 0.25));
    pushSample(rollRad, pitchRad);
  };

  const onOrientationChange = () => {
    resetCalibration();
  };

  const attachListeners = () => {
    if (listening || typeof window === 'undefined') return;
    listening = true;
    hasMotionSample = false;
    hasAnySample = false;
    resetCalibration();
    window.addEventListener('devicemotion', onDeviceMotion, { passive: true });
    window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });
    window.addEventListener('orientationchange', onOrientationChange, { passive: true });
    setStatus('active');

    window.clearTimeout(probeTimer);
    probeTimer = window.setTimeout(() => {
      if (!hasAnySample && status === 'active') {
        detachListeners();
        setStatus('unsupported');
      }
    }, 1600);
  };

  const detachListeners = () => {
    window.clearTimeout(probeTimer);
    if (!listening || typeof window === 'undefined') return;
    listening = false;
    window.removeEventListener('devicemotion', onDeviceMotion);
    window.removeEventListener('deviceorientation', onDeviceOrientation);
    window.removeEventListener('orientationchange', onOrientationChange);
  };

  const init = () => {
    if (typeof window === 'undefined') return;
    const hasSensorApi =
      typeof window.DeviceMotionEvent !== 'undefined' ||
      typeof window.DeviceOrientationEvent !== 'undefined';
    if (!hasSensorApi) {
      setStatus('unsupported');
      return;
    }
    if (needsIOSMotionPermission()) {
      setStatus('prompt');
      return;
    }
    attachListeners();
  };

  const enableFromGesture = async () => {
    if (typeof window === 'undefined') return false;
    try {
      if (
        typeof window.DeviceMotionEvent !== 'undefined' &&
        typeof window.DeviceMotionEvent.requestPermission === 'function'
      ) {
        const res = await window.DeviceMotionEvent.requestPermission();
        if (res !== 'granted') {
          setStatus('denied');
          return false;
        }
      } else if (
        typeof window.DeviceOrientationEvent !== 'undefined' &&
        typeof window.DeviceOrientationEvent.requestPermission === 'function'
      ) {
        const res = await window.DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') {
          setStatus('denied');
          return false;
        }
      }
      attachListeners();
      return true;
    } catch {
      setStatus('denied');
      return false;
    }
  };

  const toggle = async () => {
    if (status === 'active') {
      detachListeners();
      setStatus('paused');
      return false;
    }
    if (status === 'prompt' || status === 'denied') {
      return enableFromGesture();
    }
    if (status === 'paused') {
      attachListeners();
      return true;
    }
    return false;
  };

  const recenter = () => {
    if (status === 'active') {
      resetCalibration();
    }
  };

  const update = (dt) => {
    const safeDt = Math.min(0.05, Math.max(0.008, dt || 0.016));
    const isLive = status === 'active' && calibrated && performance.now() - lastSampleTs < 1200;

    if (isLive) {
      const driftRate = 0.045 * safeDt;
      baseRoll += (rawRoll - baseRoll) * driftRate;
      basePitch += (rawPitch - basePitch) * driftRate;

      const dRoll = applyDeadzone(rawRoll - baseRoll, DEADZONE_RAD);
      const dPitch = applyDeadzone(rawPitch - basePitch, DEADZONE_RAD);

      const filtRoll = rollFilter.filter(dRoll, safeDt);
      const filtPitch = pitchFilter.filter(dPitch, safeDt);

      outX = Math.tanh(filtRoll / MAX_ROLL_RAD);
      outY = Math.tanh(filtPitch / MAX_PITCH_RAD);
    } else {
      outX = 0;
      outY = 0;
    }

    const lerp = Math.min(1, safeDt * 7.5);
    smoothedX += (outX - smoothedX) * lerp;
    smoothedY += (outY - smoothedY) * lerp;

    return {
      x: smoothedX,
      y: smoothedY,
      active: isLive,
    };
  };

  const dispose = () => {
    detachListeners();
  };

  return {
    init,
    toggle,
    recenter,
    update,
    dispose,
    getStatus: () => status,
  };
}
