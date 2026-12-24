// Bản dịch của mỗi điểm bản đồ nằm ngay trong src/content/waypoints.json, ở khối "en" của điểm đó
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

export function localizeWaypoint(wp, lang = 'vi') {
  if (!wp || typeof wp !== 'object') return wp;
  const { en, ...base } = wp;
  return lang === 'en' ? overlay(base, en) : base;
}
