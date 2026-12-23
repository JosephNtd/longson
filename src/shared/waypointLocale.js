// Bản dịch của mỗi điểm bản đồ nằm ngay trong waypoints.json, ở khối "en" của điểm đó
// (chỉ phần chữ: sub, name, tip, time, desc, chapters[].era/title/text/cap).
// Hàm này dùng chung cho bản đồ, khung chat phía trình duyệt và server chat.
import { overlay } from './overlay.js';

// Danh mục điểm giữ khoá tiếng Việt trong dữ liệu (CSS data-cat, icon, bộ lọc, chat đều dựa vào khoá);
// bảng này chỉ để hiển thị. Dùng chung cho bản đồ (config/mapI18n.js) và chat.
export const WAYPOINT_CATEGORY_LABELS = {
  en: {
    'Di tích': 'Heritage',
    'Ẩm thực': 'Cuisine',
    'Thiên nhiên': 'Nature',
    'Check-in': 'Photo spots',
  },
};

export function waypointCategoryLabel(cat, lang = 'vi') {
  return WAYPOINT_CATEGORY_LABELS[lang]?.[cat] || cat;
}

// Toạ độ trong dữ liệu ghi kiểu Việt: B (Bắc), N (Nam), Đ (Đông), T (Tây).
const COORD_LETTERS_EN = { B: 'N', N: 'S', Đ: 'E', T: 'W' };

export function localizeCoord(coord, lang) {
  if (lang !== 'en' || !coord) return coord;
  return String(coord).replace(/([″"'′])\s?([BNĐT])(?![\p{L}])/gu, (m, mark, letter) => `${mark}${COORD_LETTERS_EN[letter]}`);
}

export function localizeWaypoint(wp, lang = 'vi') {
  if (!wp || typeof wp !== 'object') return wp;
  const { en, ...base } = wp;
  if (lang !== 'en') return base;
  const merged = overlay(base, en);
  if (merged.coord) merged.coord = localizeCoord(merged.coord, lang);
  return merged;
}

export function localizeWaypoints(list, lang = 'vi') {
  return Array.isArray(list) ? list.map((wp) => localizeWaypoint(wp, lang)) : [];
}
