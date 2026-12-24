import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nContext';
import {
  canChiOfYear,
  chiIndexOfYear,
  fmtClock,
  nextFestival,
  solarToLunar,
  sunTimes,
  vnDayStart,
  vnParts,
} from '../../shared/skyClock.js';
import NowScene from './NowScene.jsx';
import { TEAR_BOTTOM, TEAR_TOP } from './nowScene.js';
import { createStage } from './nowStage.js';
import '../../styles/footer-now.css';

// Footer · "Long Sơn lúc này".
// Ô cửa nhìn về đảo đúng giờ thật: trời, mặt trời, trăng (đúng pha), sao, đèn trên đảo tính theo giờ
// Việt Nam và toạ độ Long Sơn (shared/skyClock.js). Ghi chú viết tay cho biết giờ, ngày âm lịch và số
// ngày tới lễ gần nhất (SITE_FOOTER.festivals). Thước 24 giờ cho kéo xem các giờ khác trong ngày.
// Một con tàu chạy qua lại trên sông, sóng sau lái hiện thành lời hẹn (SITE_FOOTER.shipMessage).
// Tranh: NowScene.jsx, NowShip.jsx (hình), nowStage.js (màu, tàu, khung nhìn), nowMotion.js (chuyển động
// lặp đều). Giờ cập nhật mỗi phút khi footer ở gần màn hình; tàu và mọi chuyển động chỉ chạy khi ô tranh
// nằm trong màn hình; tab ẩn thì dừng hết. Mọi thay đổi ghi thẳng vào DOM; React chỉ dựng lại khi sang
// ngày mới.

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

const MINUTES = 1440;
const HOUR_TICKS = Array.from({ length: 25 }, (_, h) => h);
const HOUR_LABELS = [0, 6, 12, 18, 24];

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

// Lời hẹn tách thành từng chữ cái: line là dòng, at là vị trí trong dòng (đơn vị UTF-16, để đo
// toạ độ bằng getStartPositionOfChar). Intl.Segmenter giữ nguyên dấu tiếng Việt.
const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('vi', { granularity: 'grapheme' }) : null;
function splitMessage(lines) {
  const out = [];
  lines.forEach((text, line) => {
    const parts = segmenter ? [...segmenter.segment(text)].map((p) => p.segment) : Array.from(text);
    let at = 0;
    for (const ch of parts) {
      if (ch.trim()) out.push({ id: out.length, line, at, text: ch });
      at += ch.length;
    }
  });
  return out;
}

const NO_LINES = [];

const LongSonNow = memo(function LongSonNow({ festivals = [], message = NO_LINES }) {
  const { t } = useI18n();

  const rootRef = useRef(null);
  const windowRef = useRef(null);
  const sceneRefs = useRef({}).current;
  const timeRef = useRef(null);
  const inputRef = useRef(null);
  const nowMarkRef = useRef(null);
  const resetRef = useRef(null);

  const letters = useMemo(() => splitMessage(message), [message]);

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
    const win = windowRef.current;
    const input = inputRef.current;
    const reset = resetRef.current;
    if (!root || !win || !input || !sceneRefs.ground) return undefined;

    const stage = createStage({
      root,
      win,
      refs: sceneRefs,
      lines: message,
      letters: letters.map((l) => ({ ...l, el: sceneRefs[`letter${l.id}`] })),
      reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
    const { paint } = stage;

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

    // Con tàu chỉ chạy khi ô tranh đang nằm trong màn hình.
    let sceneInView = false;
    const sail = () => stage.run(sceneInView && !document.hidden);
    const sceneIo = new IntersectionObserver(
      (entries) => {
        sceneInView = entries[entries.length - 1].isIntersecting;
        sail();
      },
      { rootMargin: '0px 0px -10% 0px' }
    );
    sceneIo.observe(win);
    document.addEventListener('visibilitychange', sail);

    const ro = new ResizeObserver(() => {
      stage.resize();
      paint(current);
    });
    ro.observe(win);

    live();

    return () => {
      io.disconnect();
      sceneIo.disconnect();
      ro.disconnect();
      stage.destroy();
      stop();
      if (raf) window.cancelAnimationFrame(raf);
      input.removeEventListener('input', onInput);
      input.removeEventListener('keydown', onKey);
      reset?.removeEventListener('click', onReset);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('visibilitychange', sail);
    };
  }, [letters, message, sceneRefs]);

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

      {message.length > 0 && <p className="now-sr">{message.join(' ')}</p>}
      <div ref={windowRef} className="now-window" aria-hidden="true">
        <NowScene refs={sceneRefs} message={letters} />
        <div className="now-grain" />
        <svg className="now-tear now-tear--top" viewBox="0 0 1600 40" preserveAspectRatio="none" focusable="false">
          <path className="now-tear__fiber" d={TEAR_TOP.fiber} />
          <path className="now-tear__paper" d={TEAR_TOP.paper} />
        </svg>
        <svg className="now-tear now-tear--bottom" viewBox="0 0 1600 40" preserveAspectRatio="none" focusable="false">
          <path className="now-tear__fiber" d={TEAR_BOTTOM.fiber} />
          <path className="now-tear__paper" d={TEAR_BOTTOM.paper} />
        </svg>
        <span className="now-pan-hint">{t('now.panHint')}</span>
      </div>
    </section>
  );
});

export default LongSonNow;
