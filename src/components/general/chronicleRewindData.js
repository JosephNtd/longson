/**
 * Dữ liệu biên niên & trắc địa cho Cặp Trang 03 (Chuyển tiếp từ Ấn bản Chương 01 → Lịch sử 1900)
 * Đồng bộ tập trung (Single Source of Truth) từ `generalInfo.formationLowPoly.beats` trong Admin CMS.
 * Năm bắt đầu tự động lấy theo năm thực tế (2026, 2027, 2028...).
 */

export const DEFAULT_HISTORY_END_YEAR = 1900;
export const DEFAULT_HISTORY_LAST_YEAR = 1929;
export const CHRONICLE_START_YEAR = Math.max(2026, new Date().getFullYear());

/**
 * Câu dẫn chữ viết tay Charm tách sẵn thành 3 dòng cân đối để mở dòng (line reveal)
 * mượt mà, không bị cắt chữ hay nhảy dòng trên các màn hình desktop.
 */
export const CHRONICLE_QUOTE_LINES = {
  vi: [
    'Để hiểu vì sao xã đảo vẫn giữ được nhịp sống chậm',
    'giữa ba nhánh sông, hãy lật ngược dòng thời gian',
    'về thuở rừng đước hoang vu.',
  ],
  en: [
    'To understand why this island still keeps its unhurried tide',
    'between three rivers, turn the page back to when',
    'mangrove roots first met human footsteps.',
  ],
};

/**
 * Tách danh sách năm 4 chữ số từ chuỗi `beat.era` (ví dụ "Trước 1900" -> [1900], "1910 – 1929" -> [1910, 1929]).
 */
function extractYears(eraText) {
  if (typeof eraText !== 'string') return [];
  const matches = eraText.match(/\b(1[0-9]{3}|20[0-9]{2})\b/g);
  return matches ? matches.map((m) => Number(m)) : [];
}

/**
 * Tạo toàn bộ mô hình thước trắc địa (3 neo thật: Năm hiện tại → Mốc kết Lịch sử → Mốc khởi Lịch sử)
 * và danh sách điểm nhảy trực tiếp xuống từng trang `FormationHistory` từ chính `beats` của DB Admin.
 */
export function buildChronicleModelFromBeats(beats, isEn) {
  const safeBeats = Array.isArray(beats) ? beats : [];
  const firstBeat = safeBeats[0] || null;
  const lastBeat = safeBeats.length > 1 ? safeBeats[safeBeats.length - 1] : null;

  const firstYears = extractYears(firstBeat?.era);
  const lastYears = extractYears(lastBeat?.era);

  const endYear = firstYears.length ? Math.min(...firstYears) : DEFAULT_HISTORY_END_YEAR;
  const rawLastYear = lastYears.length ? Math.max(...lastYears) : DEFAULT_HISTORY_LAST_YEAR;
  const lastHistoryYear =
    rawLastYear > endYear && rawLastYear < CHRONICLE_START_YEAR - 5
      ? rawLastYear
      : DEFAULT_HISTORY_LAST_YEAR;

  const span = Math.max(10, CHRONICLE_START_YEAR - endYear);
  const yearToPercent = (year) => {
    const clamped = Math.max(endYear, Math.min(CHRONICLE_START_YEAR, year));
    return ((CHRONICLE_START_YEAR - clamped) / span) * 100;
  };

  // 3 neo thời gian thật (không còn mốc cứng 1990 / 1950 tách rời DB)
  const milestones = [
    {
      id: 'm-now',
      year: CHRONICLE_START_YEAR,
      pos: 0,
      tag: isEn ? 'Contemporary estuary' : 'Cửa sông hôm nay',
      whisper: isEn
        ? 'Chà Và Bridge links both shores; oyster rafts drift across three rivers'
        : 'Cầu Chà Và nối đôi bờ, làng bè hàu lặng lẽ giữa ba nhánh sông',
    },
    {
      id: lastBeat?.id || 'm-last-history',
      year: lastHistoryYear,
      pos: yearToPercent(lastHistoryYear),
      tag: lastBeat?.era || (isEn ? '1910 – 1929' : '1910 – 1929'),
      whisper:
        lastBeat?.title ||
        (isEn
          ? 'The Nhà Lớn complex completed in ironwood and yin-yang clay tiles'
          : 'Hoàn thiện quần thể Nhà Lớn Long Sơn'),
    },
    {
      id: firstBeat?.id || 'm-origin',
      year: endYear,
      pos: 100,
      tag: firstBeat?.era || (isEn ? 'Before 1900' : 'Trước năm 1900'),
      whisper:
        firstBeat?.title ||
        (isEn
          ? 'Untamed mangrove island between three rivers'
          : 'Đảo đước hoang vu giữa ba nhánh sông'),
    },
  ];

  // 55 vạch chia thước trắc địa mịn: mỗi neo chỉ gắn đúng 1 vạch chính duy nhất
  const majorIndices = new Set(milestones.map((m) => Math.round((m.pos / 100) * 54)));
  const graduations = Array.from({ length: 55 }, (_, index) => {
    const ratio = index / 54;
    return {
      index,
      pos: ratio * 100,
      kind: majorIndices.has(index) ? 'major' : index % 6 === 0 ? 'medium' : 'minor',
    };
  });

  // 4 điểm nhảy đọc trực tiếp từ `beats` trong DB Admin
  const count = safeBeats.length;
  const stops = safeBeats.map((beat, idx) => {
    const rawProgress = count > 1 ? idx / (count - 1) : 0;
    const beatProgress = Math.max(0.04, Math.min(0.94, rawProgress * 0.9 + 0.04));
    return {
      id: beat.id || `stop-${idx}`,
      era: beat.era || '',
      label: beat.title || '',
      beatProgress,
    };
  });

  return {
    startYear: CHRONICLE_START_YEAR,
    endYear,
    span,
    milestones,
    graduations,
    stops,
    yearToPercent,
  };
}

/**
 * Tìm mốc gần nhất trên thước với một năm bất kỳ.
 */
export function resolveMilestoneForYear(year, milestones) {
  if (!milestones || !milestones.length) return null;
  let best = milestones[0];
  let bestDist = Infinity;
  for (let i = 0; i < milestones.length; i += 1) {
    const m = milestones[i];
    const dist = Math.abs(m.year - year);
    if (dist < bestDist) {
      bestDist = dist;
      best = m;
    }
  }
  return best;
}
