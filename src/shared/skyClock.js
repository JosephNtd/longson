// Đồng hồ trời của Long Sơn: vị trí mặt trời, mặt trăng, giờ mọc lặn và lịch âm Việt Nam.
// Dùng cho footer "Long Sơn lúc này" (components/footer/LongSonNow.jsx).
//
// Mọi phép tính chạy trong trình duyệt, không gọi API, không nói gì về thời tiết.
// Độ chính xác đủ cho tranh vẽ, không dùng làm lịch thiên văn. Đo trong 2026–2027 so với thuật toán
// đầy đủ hơn (NOAA cho mặt trời, Meeus ch. 47 cho mặt trăng), xem nhật ký 23/12/2026, phiên 6:
// - mặt trời: công thức rút gọn của Niên giám Thiên văn (Astronomical Almanac); giờ mọc lặn lệch
//   dưới 3 giây so với NOAA (chưa đối chiếu với số liệu quan sát);
// - mặt trăng: các số hạng lớn nhất của chuỗi Meeus, có trừ thị sai.
// Lịch âm theo thuật toán của Hồ Ngọc Đức, múi giờ +7. Đã đối chiếu 7 ngày Tết 2020–2028.

export const LONG_SON = { lat: 10.45, lng: 107.11 };

const TZ = 7; // giờ Việt Nam
const HOUR_MS = 3600000;
const DAY_MS = 86400000;
const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

const norm360 = (x) => ((x % 360) + 360) % 360;
const norm180 = (x) => {
  const v = norm360(x);
  return v > 180 ? v - 360 : v;
};
const julian = (ms) => ms / DAY_MS + 2440587.5;

// ---------- giờ Việt Nam ----------

export function vnParts(ms) {
  const d = new Date(ms + TZ * HOUR_MS);
  return {
    y: d.getUTCFullYear(),
    m: d.getUTCMonth() + 1,
    d: d.getUTCDate(),
    minute: d.getUTCHours() * 60 + d.getUTCMinutes(),
  };
}

// 0 giờ (giờ Việt Nam) của một ngày dương lịch, tính bằng ms.
export const vnDayStart = (y, m, d) => Date.UTC(y, m - 1, d) - TZ * HOUR_MS;

export const fmtClock = (minute) => {
  const total = Math.floor(minute);
  const h = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
};

// ---------- mặt trời, mặt trăng ----------

// Toạ độ xích đạo (độ) → độ cao trên chân trời và góc giờ (âm: chưa qua kinh tuyến, tức còn ở
// phía đông; dương: đã qua, đang xuống về phía tây).
function horizontal(ra, dec, ms) {
  const n = julian(ms) - 2451545.0;
  const gmst = norm360(280.46061837 + 360.98564736629 * n);
  const ha = norm180(gmst + LONG_SON.lng - ra);
  const lat = LONG_SON.lat * RAD;
  const sinAlt =
    Math.sin(lat) * Math.sin(dec * RAD) + Math.cos(lat) * Math.cos(dec * RAD) * Math.cos(ha * RAD);
  return { alt: Math.asin(sinAlt) * DEG, ha };
}

function eclipticToEquatorial(lambda, beta, n) {
  const eps = (23.439 - 0.0000004 * n) * RAD;
  const lr = lambda * RAD;
  const br = beta * RAD;
  const ra = norm360(
    Math.atan2(Math.sin(lr) * Math.cos(eps) - Math.tan(br) * Math.sin(eps), Math.cos(lr)) * DEG
  );
  const dec = Math.asin(Math.sin(br) * Math.cos(eps) + Math.cos(br) * Math.sin(eps) * Math.sin(lr)) * DEG;
  return { ra, dec };
}

export function sunPosition(ms) {
  const n = julian(ms) - 2451545.0;
  const L = norm360(280.46 + 0.9856474 * n);
  const g = norm360(357.528 + 0.9856003 * n) * RAD;
  const lambda = norm360(L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
  const { ra, dec } = eclipticToEquatorial(lambda, 0, n);
  return { ...horizontal(ra, dec, ms), lambda };
}

// Các số hạng lớn nhất của chuỗi Meeus (Astronomical Algorithms, ch. 47). alt là độ cao nhìn từ
// mặt đất (đã trừ thị sai, tới ~1° khi trăng sát chân trời), chưa tính khúc xạ.
export function moonPosition(ms) {
  const n = julian(ms) - 2451545.0;
  const L = 218.316 + 13.176396 * n; // kinh độ trung bình
  const M = (134.963 + 13.064993 * n) * RAD; // dị thường trung bình của trăng
  const F = (93.272 + 13.22935 * n) * RAD; // góc tới điểm nút
  const D = (297.85 + 12.190749 * n) * RAD; // độ giãn trung bình trăng − mặt trời
  const Ms = (357.529 + 0.98560028 * n) * RAD; // dị thường trung bình của mặt trời
  const lambda = norm360(
    L +
      6.289 * Math.sin(M) +
      1.274 * Math.sin(2 * D - M) +
      0.658 * Math.sin(2 * D) +
      0.214 * Math.sin(2 * M) -
      0.186 * Math.sin(Ms) -
      0.114 * Math.sin(2 * F)
  );
  const beta =
    5.128 * Math.sin(F) + 0.281 * Math.sin(M + F) + 0.278 * Math.sin(M - F) + 0.173 * Math.sin(2 * D - F);
  const parallax =
    0.9508 + 0.0518 * Math.cos(M) + 0.0095 * Math.cos(2 * D - M) + 0.0078 * Math.cos(2 * D) + 0.0028 * Math.cos(2 * M);
  const { ra, dec } = eclipticToEquatorial(lambda, beta, n);
  const pos = horizontal(ra, dec, ms);
  return { alt: pos.alt - parallax * Math.cos(pos.alt * RAD), ha: pos.ha, lambda, beta };
}

// Pha trăng theo góc li giác giữa trăng và mặt trời: 0° trăng non, 180° trăng tròn.
// illum: phần đĩa được chiếu sáng (0..1). waxing: trăng đang tròn dần (nửa đầu tháng âm).
export function moonPhase(ms) {
  const s = sunPosition(ms);
  const m = moonPosition(ms);
  const d = norm360(m.lambda - s.lambda);
  const cosE = Math.cos(m.beta * RAD) * Math.cos(d * RAD);
  const elong = Math.acos(Math.max(-1, Math.min(1, cosE))) * DEG;
  return { elong, illum: (1 - Math.cos(elong * RAD)) / 2, waxing: d < 180 };
}

// Giờ mặt trời mọc và lặn trong một ngày (dayStart: 0 giờ Việt Nam, ms).
// Mép trên đĩa mặt trời chạm chân trời khi tâm ở −0,833° (đã tính khúc xạ khí quyển).
export function sunTimes(dayStart) {
  const H0 = -0.833;
  const f = (ms) => sunPosition(ms).alt - H0;
  const step = 10 * 60000;
  let rise = null;
  let set = null;
  let prevT = dayStart;
  let prevV = f(prevT);
  for (let t = dayStart + step; t <= dayStart + DAY_MS; t += step) {
    const v = f(t);
    if (prevV < 0 !== v < 0) {
      let a = prevT;
      let b = t;
      let va = prevV;
      for (let i = 0; i < 12; i++) {
        const mid = (a + b) / 2;
        const vm = f(mid);
        if (va < 0 === vm < 0) {
          a = mid;
          va = vm;
        } else {
          b = mid;
        }
      }
      if (prevV < 0) rise = (a + b) / 2;
      else set = (a + b) / 2;
    }
    prevT = t;
    prevV = v;
  }
  return { rise, set };
}

// ---------- lịch âm (Hồ Ngọc Đức) ----------

const INT = Math.floor;

export function jdFromDate(dd, mm, yy) {
  const a = INT((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
  if (jd < 2299161) jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
  return jd;
}

function jdToDate(jd) {
  let b;
  let c;
  if (jd > 2299160) {
    const a = jd + 32044;
    b = INT((4 * a + 3) / 146097);
    c = a - INT((b * 146097) / 4);
  } else {
    b = 0;
    c = jd + 32082;
  }
  const d = INT((4 * c + 3) / 1461);
  const e = c - INT((1461 * d) / 4);
  const m = INT((5 * e + 2) / 153);
  return [e - INT((153 * m + 2) / 5) + 1, m + 3 - 12 * INT(m / 10), b * 100 + d - 4800 + INT(m / 10)];
}

// Ngày (số ngày Julius) có điểm sóc thứ k, tính theo múi giờ +7.
function getNewMoonDay(k) {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = RAD;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const deltat =
    T < -11
      ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
      : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return INT(Jd1 + C1 - deltat + 0.5 + TZ / 24);
}

// Kinh độ mặt trời lúc 0 giờ của ngày jdn, quy về 12 cung (0..11).
function getSunLongitude(jdn) {
  const T = (jdn - 2451545.5 - TZ / 24) / 36525;
  const T2 = T * T;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(RAD * M);
  DL += (0.019993 - 0.000101 * T) * Math.sin(RAD * 2 * M) + 0.00029 * Math.sin(RAD * 3 * M);
  let L = (L0 + DL) * RAD;
  L -= Math.PI * 2 * INT(L / (Math.PI * 2));
  return INT((L / Math.PI) * 6);
}

// Ngày bắt đầu tháng 11 âm lịch (tháng có đông chí) của năm dương lịch yy.
function getLunarMonth11(yy) {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = INT(off / 29.530588853);
  let nm = getNewMoonDay(k);
  if (getSunLongitude(nm) >= 9) nm = getNewMoonDay(k - 1);
  return nm;
}

function getLeapMonthOffset(a11) {
  const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last;
  let i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i));
  do {
    last = arc;
    i++;
    arc = getSunLongitude(getNewMoonDay(k + i));
  } while (arc !== last && i < 14);
  return i - 1;
}

export function solarToLunar(dd, mm, yy) {
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = INT((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1);
  if (monthStart > dayNumber) monthStart = getNewMoonDay(k);
  let a11 = getLunarMonth11(yy);
  let b11 = a11;
  let year;
  if (a11 >= monthStart) {
    year = yy;
    a11 = getLunarMonth11(yy - 1);
  } else {
    year = yy + 1;
    b11 = getLunarMonth11(yy + 1);
  }
  const day = dayNumber - monthStart + 1;
  const diff = INT((monthStart - a11) / 29);
  let leap = false;
  let month = diff + 11;
  if (b11 - a11 > 365) {
    const leapDiff = getLeapMonthOffset(a11);
    if (diff >= leapDiff) {
      month = diff + 10;
      if (diff === leapDiff) leap = true;
    }
  }
  if (month > 12) month -= 12;
  if (month >= 11 && diff < 4) year -= 1;
  return { day, month, year, leap };
}

// Đổi ngày âm (tháng thường) sang dương lịch: [ngày, tháng, năm].
export function lunarToSolar(lunarDay, lunarMonth, lunarYear) {
  let a11;
  let b11;
  if (lunarMonth < 11) {
    a11 = getLunarMonth11(lunarYear - 1);
    b11 = getLunarMonth11(lunarYear);
  } else {
    a11 = getLunarMonth11(lunarYear);
    b11 = getLunarMonth11(lunarYear + 1);
  }
  const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  let off = lunarMonth - 11;
  if (off < 0) off += 12;
  if (b11 - a11 > 365 && off >= getLeapMonthOffset(a11)) off += 1;
  return jdToDate(getNewMoonDay(k + off) + lunarDay - 1);
}

// Tên can chi của năm âm lịch: tên riêng, hai ngôn ngữ viết như nhau.
const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];

// Khoảng trắng không ngắt dòng: "Bính Ngọ" không bị tách ra hai dòng.
export const canChiOfYear = (y) => `${CAN[(y + 6) % 10]}\u00A0${CHI[(y + 8) % 12]}`;
export const chiIndexOfYear = (y) => (y + 8) % 12;

// Lễ âm lịch gần nhất kể từ hôm nay (tính cả hôm nay).
// festivals: [{ lunarDay, lunarMonth }] → { index, days } hoặc null.
export function nextFestival(y, m, d, festivals) {
  if (!festivals?.length) return null;
  const today = jdFromDate(d, m, y);
  const { year } = solarToLunar(d, m, y);
  let best = null;
  festivals.forEach((f, index) => {
    if (!f?.lunarDay || !f?.lunarMonth) return;
    for (const ly of [year, year + 1]) {
      const [sd, sm, sy] = lunarToSolar(f.lunarDay, f.lunarMonth, ly);
      const days = jdFromDate(sd, sm, sy) - today;
      if (days >= 0) {
        if (!best || days < best.days) best = { index, days };
        break;
      }
    }
  });
  return best;
}
