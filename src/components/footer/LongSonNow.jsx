import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nContext';
import {
  canChiOfYear,
  chiIndexOfYear,
  fmtClock,
  moonPhase,
  moonPosition,
  nextFestival,
  solarToLunar,
  sunPosition,
  sunTimes,
  vnDayStart,
  vnParts,
} from '../../shared/skyClock.js';
import {
  BIRD_PATH,
  BIRDS,
  BOAT,
  BRIDGE,
  GLITTER,
  LAMPS,
  LAYERS,
  REEDS,
  SAILBOAT,
  SHIMMER,
  STARS,
  TEAR_BOTTOM,
  TEAR_TOP,
  VIEW,
  mixRgb,
  moonLitPath,
  paletteAt,
  rgbCss,
  riseLineAt,
} from './nowScene.js';
import '../../styles/footer-now.css';

// Footer · "Long Sơn lúc này".
// Ô cửa nhìn về đảo đúng giờ thật: trời, mặt trời, trăng (đúng pha), sao, đèn cầu Chà Và tính theo
// giờ Việt Nam và toạ độ Long Sơn (shared/skyClock.js). Ghi chú viết tay cho biết giờ, ngày âm lịch
// và số ngày tới lễ gần nhất (SITE_FOOTER.festivals). Thước 24 giờ cho kéo xem các giờ khác trong ngày.
// Cập nhật mỗi phút, chỉ khi footer ở gần màn hình và tab đang mở. Mọi thay đổi theo phút hoặc theo
// thước ghi thẳng vào biến CSS và thuộc tính SVG; React chỉ dựng lại khi sang ngày mới.

// Kiểm thử: ?lsNow=2026-12-23T17:30 (giờ Việt Nam) cho đồng hồ chạy tiếp từ mốc đó.
const NOW_OFFSET = (() => {
  if (typeof window === 'undefined') return 0;
  const raw = new URLSearchParams(window.location.search).get('lsNow');
  const m = raw && raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{1,2}):(\d{2}))?$/);
  if (!m) return 0;
  const target = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 12), +(m[5] ?? 0)) - 7 * 3600000;
  return target - Date.now();
})();
const nowMs = () => Date.now() + NOW_OFFSET;

const MOON_R = 14;
const MINUTES = 1440;
const HOUR_TICKS = Array.from({ length: 25 }, (_, h) => h);
const HOUR_LABELS = [0, 6, 12, 18, 24];

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const pct = (minute) => `${((minute / MINUTES) * 100).toFixed(3)}%`;

function dayInfo(ms, festivals) {
  const p = vnParts(ms);
  const start = vnDayStart(p.y, p.m, p.d);
  const { rise, set } = sunTimes(start);
  return {
    key: `${p.y}-${p.m}-${p.d}`,
    ymd: `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`,
    start,
    lunar: solarToLunar(p.d, p.m, p.y),
    rise: rise == null ? null : (rise - start) / 60000,
    set: set == null ? null : (set - start) / 60000,
    festival: nextFestival(p.y, p.m, p.d, festivals),
  };
}

function ordinal(n, t) {
  const m100 = n % 100;
  const m10 = n % 10;
  let key = 'now.ordN';
  if (m100 < 11 || m100 > 13) {
    if (m10 === 1) key = 'now.ord1';
    else if (m10 === 2) key = 'now.ord2';
    else if (m10 === 3) key = 'now.ord3';
  }
  return `${n}${t(key)}`;
}

function lunarDateText(lunar, t) {
  const dayKey = lunar.day === 15 ? 'now.dayFull' : lunar.day <= 10 ? 'now.dayEarly' : 'now.dayPlain';
  const monthName = t(`now.month${lunar.month}`);
  return t('now.lunarDate', {
    day: t(dayKey, { n: ordinal(lunar.day, t) }),
    month: lunar.leap ? t('now.leapMonth', { month: monthName }) : monthName,
    year: canChiOfYear(lunar.year),
    animal: t(`now.chi${chiIndexOfYear(lunar.year)}`),
  });
}

function festivalText(festival, festivals, t) {
  const f = festival && festivals[festival.index];
  if (!f) return '';
  const vars = {
    n: festival.days,
    name: f.name,
    date: t('now.festivalDate', { day: ordinal(f.lunarDay, t), month: ordinal(f.lunarMonth, t) }),
  };
  if (festival.days === 0) return t('now.festivalToday', vars);
  if (festival.days === 1) return t('now.festivalTomorrow', vars);
  return t('now.festivalIn', vars);
}

function SunMark({ rising }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M3 11.6a5 5 0 0 1 10 0" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M1.5 13.6h13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path
        d={rising ? 'M8 6.4V1.8M6.1 3.7 8 1.8l1.9 1.9' : 'M8 1.8v4.6M6.1 4.5 8 6.4l1.9-1.9'}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Phần tranh không đổi theo giờ: dựng một lần.
const NowScene = memo(function NowScene({ svgRef, sunRef, moonRef, moonLitRef, moonHaloRef, moonDarkRef, glitterRef, hglowRef }) {
  return (
    <svg
      ref={svgRef}
      className="now-scene"
      viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
      preserveAspectRatio="xMidYMax slice"
      focusable="false"
    >
      <defs>
        <linearGradient id="now-sky-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="now-st-sky0" />
          <stop offset="0.62" className="now-st-sky1" />
          <stop offset="1" className="now-st-sky2" />
        </linearGradient>
        <linearGradient id="now-far-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.25" className="now-st-far" />
          <stop offset="1" className="now-st-farmist" />
        </linearGradient>
        <linearGradient id="now-water-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="now-st-water0" />
          <stop offset="1" className="now-st-water1" />
        </linearGradient>
        <radialGradient id="now-sun-halo">
          <stop offset="0" className="now-st-sun" stopOpacity="0.55" />
          <stop offset="1" className="now-st-sun" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="now-hglow-grad">
          <stop offset="0" className="now-st-sun" stopOpacity="0.62" />
          <stop offset="1" className="now-st-sun" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="now-moon-halo">
          <stop offset="0" stopColor="#F5EEDB" stopOpacity="0.42" />
          <stop offset="0.35" stopColor="#F5EEDB" stopOpacity="0.14" />
          <stop offset="1" stopColor="#F5EEDB" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="now-lamp-grad">
          <stop offset="0" stopColor="#FFD996" stopOpacity="0.85" />
          <stop offset="1" stopColor="#FFD996" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="now-streak-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFD996" stopOpacity="0.8" />
          <stop offset="1" stopColor="#FFD996" stopOpacity="0" />
        </linearGradient>
        {/* bóng mềm quanh mép mỗi lớp giấy */}
        <filter id="now-cut" x="-2%" y="-14%" width="104%" height="128%" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="-1.2" stdDeviation="2.4" floodColor="#0B0906" floodOpacity="0.3" />
        </filter>
      </defs>

      <rect className="now-sky" width={VIEW.w} height={VIEW.horizon + 1} fill="url(#now-sky-grad)" />
      <g ref={hglowRef}>
        <ellipse className="now-hglow" cx="0" cy={VIEW.horizon} rx="470" ry="96" fill="url(#now-hglow-grad)" />
      </g>

      <g className="now-stars">
        {STARS.map((s, i) => (
          <circle
            key={i}
            className="now-star"
            cx={s.x}
            cy={s.y}
            r={s.r}
            style={{ animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s` }}
          />
        ))}
      </g>

      <g ref={sunRef} className="now-sun">
        <circle r="56" fill="url(#now-sun-halo)" />
        <circle r="17" className="now-sun__disc" />
      </g>

      <g ref={moonRef} className="now-moon">
        <circle ref={moonHaloRef} r="48" fill="url(#now-moon-halo)" />
        <circle ref={moonDarkRef} r={MOON_R} className="now-moon__dark" />
        <path ref={moonLitRef} className="now-moon__lit" d={moonLitPath(MOON_R, 180)} />
      </g>

      <g className="now-birds-track">
        <g transform="translate(0 196)">
          {BIRDS.map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
              <path className="now-bird" d={BIRD_PATH} style={{ animationDelay: `${-i * 0.23}s` }} />
            </g>
          ))}
        </g>
      </g>

      <path className="now-l-distant" d={LAYERS.distant} />
      <path d={LAYERS.nuiNua} fill="url(#now-far-grad)" filter="url(#now-cut)" />
      <path className="now-l-hill" d={LAYERS.hill} filter="url(#now-cut)" />

      <g filter="url(#now-cut)">
        <path className="now-shore" d={LAYERS.temple.palms} />
        <path className="now-wall" d={LAYERS.temple.walls} />
        <path className="now-shade" d={LAYERS.temple.eaveShade} />
        <path className="now-win-dark" d={LAYERS.temple.windows} />
        <path className="now-roof" d={LAYERS.temple.roofs} />
        <path className="now-roof" d={LAYERS.temple.ridges} />
      </g>
      <path className="now-lights now-light" d={LAYERS.temple.windows} />

      <rect y={VIEW.horizon - 0.5} width={VIEW.w} height={VIEW.h - VIEW.horizon + 0.5} fill="url(#now-water-grad)" />
      <path className="now-horizon-line" d={`M0,${VIEW.horizon + 0.5}H${VIEW.w}`} />
      <g className="now-shimmers">
        {SHIMMER.map((s, i) => (
          <path
            key={i}
            className="now-shimmer"
            d={`M${s.x},${s.y}h${s.len}`}
            style={{ strokeWidth: s.w, opacity: s.o, animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s` }}
          />
        ))}
      </g>
      <g ref={glitterRef} className="now-glitter">
        {GLITTER.map((g, i) => (
          <rect
            key={i}
            x={g.x}
            y={g.y}
            width={g.w}
            height={g.h}
            rx="0.6"
            style={{ '--now-glint': g.o, animationDelay: `${g.delay}s` }}
          />
        ))}
      </g>
      <g className="now-streaks">
        {LAMPS.map((l, i) => (
          <rect
            key={i}
            className="now-streak"
            x={l.hx - 1.2}
            y="309"
            width="2.4"
            height="42"
            fill="url(#now-streak-grad)"
            style={{ animationDelay: `${-i * 0.37}s` }}
          />
        ))}
      </g>

      <g filter="url(#now-cut)">
        <path className="now-shore" d={LAYERS.shore} />
        <path className="now-shore" d={LAYERS.nipa} />
        <path className="now-near" d={LAYERS.water.shapes} />
      </g>
      <g className="now-lights">
        <path className="now-light" d={LAYERS.water.lights} />
        {LAYERS.village.map((v, i) => (
          <circle key={i} className="now-light" cx={v.x} cy={v.y} r={v.r} />
        ))}
      </g>

      <g className="now-sail-track">
        <path className="now-near now-far-boat" d={SAILBOAT} transform="translate(0 310) scale(0.5)" />
      </g>

      <g filter="url(#now-cut)">
        <path className="now-near" d={BRIDGE.deck} />
        <path className="now-near-line now-rail" d={BRIDGE.rail} />
        <path className="now-near-line now-posts" d={BRIDGE.posts} />
        {LAMPS.map((l, i) => (
          <path key={i} className="now-near-line now-lamp-post" d={l.post} />
        ))}
      </g>
      {LAMPS.map((l, i) => (
        <g key={i} transform={`translate(${l.hx} ${l.hy})`}>
          <circle className="now-lamp-glow" r="12" fill="url(#now-lamp-grad)" />
          <circle className="now-lamp" r="1.9" />
        </g>
      ))}

      <g className="now-boat-track">
        <g transform="translate(0 336)">
          <g className="now-boat-bob">
            <path className="now-near" d={BOAT.hull} />
            <path className="now-near" d={BOAT.canopy} />
            <path className="now-near" d={BOAT.rower} />
            <path className="now-near-line now-oar" d={BOAT.oar} />
            <circle className="now-lamp-glow" cx="-17" cy="-7" r="9" fill="url(#now-lamp-grad)" />
            <circle className="now-lamp now-lights" cx="-17" cy="-7" r="1.6" />
          </g>
        </g>
      </g>

      <path className="now-fore" d={REEDS} />
    </svg>
  );
});

const LongSonNow = memo(function LongSonNow({ festivals = [] }) {
  const { t } = useI18n();

  const rootRef = useRef(null);
  const svgRef = useRef(null);
  const sunRef = useRef(null);
  const moonRef = useRef(null);
  const moonLitRef = useRef(null);
  const moonHaloRef = useRef(null);
  const moonDarkRef = useRef(null);
  const glitterRef = useRef(null);
  const hglowRef = useRef(null);
  const timeRef = useRef(null);
  const inputRef = useRef(null);
  const nowMarkRef = useRef(null);
  const resetRef = useRef(null);

  const festivalsRef = useRef(festivals);
  festivalsRef.current = festivals;

  const [day, setDay] = useState(() => dayInfo(nowMs(), festivals));
  const dayRef = useRef(day);
  dayRef.current = day;

  const initialMinute = useMemo(() => vnParts(nowMs()).minute, []);
  const tRef = useRef(t);
  tRef.current = t;

  useLayoutEffect(() => {
    const root = rootRef.current;
    const svg = svgRef.current;
    const input = inputRef.current;
    const reset = resetRef.current;
    if (!root || !svg || !input) return undefined;

    // Vùng tranh đang hiện (preserveAspectRatio slice cắt hai bên hoặc phía trên).
    const box = { x0: 0, w: VIEW.w, yTop: 0, h: VIEW.h };
    const measure = () => {
      const r = svg.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      const scale = Math.max(r.width / VIEW.w, r.height / VIEW.h);
      box.w = r.width / scale;
      box.h = r.height / scale;
      box.x0 = (VIEW.w - box.w) / 2;
      box.yTop = VIEW.h - box.h;
    };

    // Thiên thể lên tranh: góc giờ → chiều ngang (mọc bên trái, lặn bên phải), độ cao → chiều dọc,
    // tính từ sống núi ở chỗ đó (riseLineAt) lên tới gần mép trên vùng đang hiện.
    const project = (ha, alt) => {
      const x = box.x0 + box.w * (0.5 + 0.4 * (ha / 100));
      const base = riseLineAt(x) + 4;
      const top = Math.min(base - 40, box.yTop + box.h * 0.17);
      const y = base - (base - top) * Math.max(-0.4, Math.min(1.05, alt / 72));
      return [x, y];
    };

    const written = {};
    const setVar = (name, value) => {
      if (written[name] === value) return;
      written[name] = value;
      root.style.setProperty(name, value);
    };

    const paint = (ms) => {
      const sun = sunPosition(ms);
      const moon = moonPosition(ms);
      const phase = moonPhase(ms);
      const pal = paletteAt(sun.alt, sun.ha < 0);
      for (const name of Object.keys(pal.colors)) setVar(`--now-${name}`, rgbCss(pal.colors[name]));
      setVar('--now-glow', pal.glow.toFixed(3));
      setVar('--now-birds', pal.birds.toFixed(3));
      setVar('--now-hglow', pal.hglow.toFixed(3));

      const [sx, sy] = project(sun.ha, sun.alt);
      const sunVis = clamp01((sun.alt + 2) / 3);
      sunRef.current.setAttribute('transform', `translate(${sx.toFixed(1)} ${sy.toFixed(1)})`);
      sunRef.current.style.opacity = sunVis.toFixed(3);
      const gx = Math.min(box.x0 + box.w, Math.max(box.x0, sx));
      hglowRef.current.setAttribute('transform', `translate(${gx.toFixed(1)} 0)`);

      // Trăng: phía sáng quay về phía mặt trời (kể cả khi mặt trời đã lặn).
      const [mx, my] = project(moon.ha, moon.alt);
      const dark = clamp01((6 - sun.alt) / 14);
      const moonVis = clamp01((moon.alt + 1.5) / 3) * (0.55 + 0.45 * dark);
      const angle = (Math.atan2(sy - my, sx - mx) * 180) / Math.PI;
      moonRef.current.setAttribute('transform', `translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${angle.toFixed(1)})`);
      moonRef.current.style.opacity = moonVis.toFixed(3);
      moonLitRef.current.setAttribute('d', moonLitPath(MOON_R, phase.elong));
      moonHaloRef.current.style.opacity = (dark * phase.illum).toFixed(3);
      moonDarkRef.current.style.opacity = (0.2 * dark).toFixed(3);
      setVar('--now-moon', rgbCss(mixRgb([245, 238, 219], pal.colors.sky1, 0.45 * (1 - dark))));
      setVar('--now-stars', (pal.stars * (1 - 0.35 * phase.illum * clamp01(moon.alt / 20))).toFixed(3));

      // Vệt sáng trên mặt nước: dưới mặt trời khi còn ngày, dưới trăng khi tối.
      let glitterX = sx;
      let glitter = 0;
      if (sun.alt > -1) {
        glitter = sunVis * clamp01(1 - sun.alt / 45) * 0.9;
      } else if (moon.alt > 0) {
        glitterX = mx;
        glitter = moonVis * phase.illum * dark * 0.85;
      }
      glitterRef.current.setAttribute('transform', `translate(${glitterX.toFixed(1)} 0)`);
      glitterRef.current.style.opacity = glitter.toFixed(3);
    };

    // Thuộc tính datetime do đây ghi (không để React render): khi sang ngày mới React dựng lại,
    // nếu nó giữ datetime thì sẽ ghi đè bằng phút lúc mở trang.
    const showMinute = (minute) => {
      const text = fmtClock(minute);
      const stamp = `${dayRef.current.ymd}T${text}+07:00`;
      const el = timeRef.current;
      if (el) {
        if (el.textContent !== text) el.textContent = text;
        if (el.getAttribute('datetime') !== stamp) el.setAttribute('datetime', stamp);
      }
      input.setAttribute('aria-valuetext', tRef.current('now.valueText', { time: text }));
    };

    let previewMinute = null;
    let current = nowMs();

    const live = () => {
      const ms = nowMs();
      const p = vnParts(ms);
      if (`${p.y}-${p.m}-${p.d}` !== dayRef.current.key) {
        const info = dayInfo(ms, festivalsRef.current);
        dayRef.current = info;
        setDay(info);
      }
      if (nowMarkRef.current) nowMarkRef.current.style.left = pct(p.minute);
      if (previewMinute !== null) return;
      current = ms;
      paint(ms);
      showMinute(p.minute);
      input.value = String(p.minute);
    };

    let raf = 0;
    const paintPreview = () => {
      raf = 0;
      if (previewMinute === null) return;
      current = dayRef.current.start + previewMinute * 60000;
      paint(current);
      showMinute(previewMinute);
    };
    const onInput = () => {
      previewMinute = Number(input.value);
      root.classList.add('is-preview');
      if (!raf) raf = window.requestAnimationFrame(paintPreview);
    };
    const backToNow = () => {
      if (previewMinute === null) return;
      previewMinute = null;
      root.classList.remove('is-preview');
      live();
    };
    // Mũi tên nhảy 15 phút (giữ Shift: 1 giờ) thay vì 1 phút; Esc về lúc này.
    const onKey = (e) => {
      let v = Number(input.value);
      const step = e.shiftKey ? 60 : 15;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') v += step;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') v -= step;
      else if (e.key === 'Escape' && previewMinute !== null) {
        e.preventDefault();
        backToNow();
        return;
      } else return;
      e.preventDefault();
      input.value = String(Math.max(0, Math.min(MINUTES - 1, v)));
      onInput();
    };
    // Nút ẩn đi ngay sau khi bấm: trả focus về thước để người dùng bàn phím không bị rơi focus.
    const onReset = () => {
      backToNow();
      input.focus({ preventScroll: true });
    };
    input.addEventListener('input', onInput);
    input.addEventListener('keydown', onKey);
    reset?.addEventListener('click', onReset);

    // Chỉ chạy đồng hồ khi footer ở gần màn hình và tab đang mở.
    let timer = 0;
    let inView = false;
    const stop = () => {
      window.clearTimeout(timer);
      timer = 0;
    };
    const schedule = () => {
      stop();
      timer = window.setTimeout(() => {
        live();
        schedule();
      }, 60000 - (nowMs() % 60000) + 40);
    };
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[entries.length - 1].isIntersecting;
        root.classList.toggle('is-offscreen', !inView);
        if (!inView) {
          stop();
          backToNow();
        } else if (!document.hidden) {
          live();
          schedule();
        }
      },
      { rootMargin: '240px 0px' }
    );
    io.observe(root);
    const onVisibility = () => {
      if (document.hidden) stop();
      else if (inView) {
        live();
        schedule();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const ro = new ResizeObserver(() => {
      measure();
      paint(current);
    });
    ro.observe(svg);

    measure();
    live();

    return () => {
      io.disconnect();
      ro.disconnect();
      stop();
      if (raf) window.cancelAnimationFrame(raf);
      input.removeEventListener('input', onInput);
      input.removeEventListener('keydown', onKey);
      reset?.removeEventListener('click', onReset);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Giờ mọc lặn làm tròn tới phút gần nhất như các bảng lịch (06:04:59 → 06:05); đồng hồ thì cắt giây.
  const rise = day.rise != null ? fmtClock(Math.round(day.rise)) : null;
  const set = day.set != null ? fmtClock(Math.round(day.set)) : null;
  const festivalLine = festivalText(day.festival, festivals, t);

  return (
    <section ref={rootRef} className="now is-offscreen" aria-label={t('now.label')}>
      <div className="now__bar">
        <div className="now__bar-inner">
          <div className="now-note">
            <p className="now-note__kicker">
              <span className="now-note__dot" aria-hidden="true" />
              <span className="now-note__live">{t('now.kicker')}</span>
              <span className="now-note__preview">{t('now.previewKicker')}</span>
            </p>
            <p className="now-note__main">
              <time ref={timeRef} className="now-note__time">
                {fmtClock(initialMinute)}
              </time>
              {' '}
              <span className="now-note__sep" aria-hidden="true">·</span>{' '}
              <span className="now-note__lunar">{lunarDateText(day.lunar, t)}</span>
            </p>
            {festivalLine && <p className="now-note__sub">{festivalLine}</p>}
          </div>

          <div className="now-ruler">
            <div className="now-ruler__track" aria-hidden="true">
              {day.rise != null && day.set != null && (
                <span className="now-ruler__day" style={{ left: pct(day.rise), width: pct(day.set - day.rise) }} />
              )}
              {HOUR_TICKS.map((h) => (
                <span key={h} className={`now-ruler__tick${h % 6 === 0 ? ' is-major' : ''}`} style={{ left: pct(h * 60) }} />
              ))}
              {HOUR_LABELS.map((h) => (
                <span
                  key={h}
                  className={`now-ruler__hour${h === 0 ? ' is-start' : h === 24 ? ' is-end' : ''}`}
                  style={{ left: pct(h * 60) }}
                >
                  {String(h).padStart(2, '0')}
                </span>
              ))}
              {rise && (
                <span className="now-ruler__sun" style={{ left: pct(day.rise) }}>
                  <SunMark rising />
                  {rise}
                </span>
              )}
              {set && (
                <span className="now-ruler__sun" style={{ left: pct(day.set) }}>
                  <SunMark />
                  {set}
                </span>
              )}
              <span ref={nowMarkRef} className="now-ruler__now" style={{ left: pct(initialMinute) }} />
            </div>
            <input
              ref={inputRef}
              className="now-ruler__input"
              type="range"
              min="0"
              max={MINUTES - 1}
              step="1"
              defaultValue={initialMinute}
              aria-label={t('now.scrubLabel')}
            />
            <div className="now-ruler__foot">
              <span className="now-ruler__hint" aria-hidden="true">
                {t('now.scrubHint')}
              </span>
              <button ref={resetRef} type="button" className="now-ruler__reset">
                {t('now.backToNow')}
              </button>
            </div>
            {rise && set && <span className="now-sr">{t('now.sunTimes', { rise, set })}</span>}
          </div>
        </div>
      </div>

      <div className="now-window" aria-hidden="true">
        <NowScene
          svgRef={svgRef}
          sunRef={sunRef}
          moonRef={moonRef}
          moonLitRef={moonLitRef}
          moonHaloRef={moonHaloRef}
          moonDarkRef={moonDarkRef}
          glitterRef={glitterRef}
          hglowRef={hglowRef}
        />
        <div className="now-grain" />
        <svg className="now-tear now-tear--top" viewBox="0 0 1600 40" preserveAspectRatio="none" focusable="false">
          <path className="now-tear__fiber" d={TEAR_TOP.fiber} />
          <path className="now-tear__paper" d={TEAR_TOP.paper} />
        </svg>
        <svg className="now-tear now-tear--bottom" viewBox="0 0 1600 40" preserveAspectRatio="none" focusable="false">
          <path className="now-tear__fiber" d={TEAR_BOTTOM.fiber} />
          <path className="now-tear__paper" d={TEAR_BOTTOM.paper} />
        </svg>
      </div>
    </section>
  );
});

export default LongSonNow;
