// Bản dịch của mỗi điểm bản đồ nằm ngay trong waypoints.json, ở khối "en" của điểm đó
// (chỉ phần chữ: sub, name, tip, time, desc, chapters[].era/title/text/cap).
// Bản đồ dùng các hàm này khi tải điểm (services/waypointService.js).
import { overlay } from './overlay.js';

// Danh mục điểm giữ khoá tiếng Việt trong dữ liệu (CSS data-cat, icon, bộ lọc đều dựa vào khoá);
// bảng này chỉ để hiển thị nhãn (config/mapI18n.js).
export const WAYPOINT_CATEGORY_LABELS = {
  en: {
    'Di tích': 'Heritage',
    'Ẩm thực': 'Cuisine',
    'Thiên nhiên': 'Nature',
    'Check-in': 'Photo spots',
  },
};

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
