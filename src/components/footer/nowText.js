// Đồng hồ, ngày âm lịch và ngày lễ của ô "Long Sơn lúc này". Dùng ở chân trang (LongSonNow.jsx) và trang
// tổng quan của trang quản trị (src/admin/Home.jsx). t là hàm dịch của i18n.
import { canChiOfYear, chiIndexOfYear, nextFestival, solarToLunar, sunTimes, vnDayStart, vnParts } from '../../shared/skyClock.js';

// Kiểm thử: ?lsNow=2026-12-23T17:30 (giờ Việt Nam) cho đồng hồ chạy tiếp từ mốc đó.
const NOW_OFFSET = (() => {
  if (typeof window === 'undefined') return 0;
  const raw = new URLSearchParams(window.location.search).get('lsNow');
  const m = raw && raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{1,2}):(\d{2}))?$/);
  if (!m) return 0;
  const target = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 12), +(m[5] ?? 0)) - 7 * 3600000;
  return target - Date.now();
})();
export const nowMs = () => Date.now() + NOW_OFFSET;

export function dayInfo(ms, festivals) {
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

export function lunarDateText(lunar, t) {
  const dayKey = lunar.day === 15 ? 'now.dayFull' : lunar.day <= 10 ? 'now.dayEarly' : 'now.dayPlain';
  const monthName = t(`now.month${lunar.month}`);
  return t('now.lunarDate', {
    day: t(dayKey, { n: ordinal(lunar.day, t) }),
    month: lunar.leap ? t('now.leapMonth', { month: monthName }) : monthName,
    year: canChiOfYear(lunar.year),
    animal: t(`now.chi${chiIndexOfYear(lunar.year)}`),
  });
}

export function festivalText(festival, festivals, t) {
  const f = festival && festivals[festival.index];
  if (!f?.name) return ''; // trong khung xem thử, ngày lễ vừa thêm chưa có tên
  const vars = {
    n: festival.days,
    name: f.name,
    date: t('now.festivalDate', { day: ordinal(f.lunarDay, t), month: ordinal(f.lunarMonth, t) }),
  };
  if (festival.days === 0) return t('now.festivalToday', vars);
  if (festival.days === 1) return t('now.festivalTomorrow', vars);
  return t('now.festivalIn', vars);
}
