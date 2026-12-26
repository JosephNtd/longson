// Từ điển giao diện của bản đồ (JS thuần, không phụ thuộc React để bản build chỉ-bản-đồ vẫn chạy).
// Chuỗi có "&amp;" được chèn vào template HTML; chuỗi gán bằng textContent thì viết "&" thường.
// Danh mục điểm (Di tích, Ẩm thực, Thiên nhiên, Check-in) vẫn là khoá tiếng Việt trong dữ liệu
// và CSS (data-cat); nhãn hiển thị lấy từ shared/waypointLocale.js.
import { WAYPOINT_CATEGORY_LABELS } from '../../../shared/waypointLocale.js';

const MAP_STRINGS = {
  vi: {
    bootKicker: 'Hải Đồ 3D Địa Hình',
    floatingKicker: 'Hải Đồ Du Lịch Xã Đảo',
    floatingTitleHtml: 'LONG SƠN &amp; VỊNH GÀNH RÁI',
    explorerTitle: 'Bay lên toàn cảnh (Esc)',
    explorerLabel: 'TOÀN CẢNH',
    tourTitle: 'Tự động đi qua từng địa điểm trên đảo',
    tourLabel: 'HÀNH TRÌNH',
    tourPause: 'TẠM DỪNG',
    tourTag: 'TỰ ĐỘNG · {i}/{n}',
    audioTitleHtml: 'Bật/tắt âm thanh sóng nước &amp; chim rừng',
    audioLabel: 'ÂM THANH',
    timeTitle: 'Đổi khung giờ ánh sáng trên đảo (00:00 – 24:00)',
    timeLabel: 'GIỜ',
    timeAuto: 'Tự động',
    timePeriods: { dawn: 'Bình minh', morning: 'Buổi sáng', noon: 'Giữa trưa', sunset: 'Hoàng hôn', night: 'Về đêm' },
    storyHide: 'Ẩn ghi chú',
    storyReadTitleHtml: 'Mở bài viết &amp; ảnh chi tiết',
    storyRead: 'Khám phá',
    storyNextTitle: 'Chuyển nhanh sang điểm tiếp theo',
    storyNextLabel: 'Điểm tiếp theo',
    compassTitle: 'Xoay về hướng Bắc (Giữ chuột phải để xoay 360°)',
    menuTitleHtml: 'Công cụ &amp; Lọc chủ đề',
    menuLabel: 'Mở công cụ bản đồ',
    orbitTitle: 'Chuyển chế độ 1 ngón: Kéo / Xoay 3D',
    orbitLabel: 'Bật tắt chế độ xoay 3D bằng 1 ngón',
    rotateLeft: 'Xoay nhẹ góc trái',
    rotateRight: 'Xoay nhẹ góc phải',
    zoomIn: 'Hạ độ cao (+)',
    zoomOut: 'Nâng độ cao (−)',
    hintDesktop: 'Kéo để bay · Cuộn để hạ độ cao · Chuột phải để xoay 360°',
    hintMobile: 'Kéo 1 ngón để bay · 2 ngón chụm/vuốt để xoay & nghiêng',
    orbitModeOn: 'Chế độ Xoay 3D: Vuốt 1 ngón để xoay & nghiêng',
    orbitModeOff: 'Chế độ Kéo bản đồ: Vuốt 1 ngón để di chuyển',
    outroKicker: 'CẢM ƠN BẠN ĐÃ ĐỒNG HÀNH',
    outroTitle: 'Hẹn một ngày ghé thăm Long Sơn',
    outroSub:
      'Cảm ơn bạn dành thời gian khám phá! Hy vọng chúng ta sẽ gặp lại nhau giữa khung cảnh sông nước vào một ngày không xa.',
    stageTitle: 'Bấm để xem ảnh lớn',
    prevPhoto: 'Ảnh trước',
    nextPhoto: 'Ảnh sau',
    zoomPill: 'Xem lớn',
    photoCaption: 'Ảnh địa điểm',
    gmaps: 'Chỉ đường Google Maps ↗',
    backToMap: '← Bản đồ',
    places: 'ĐỊA ĐIỂM',
    stopFallback: 'Điểm dừng',
    stopsCount: '{n} Điểm Dừng',
    prev: 'Trước',
    next: 'Tiếp',
    close: 'Đóng',
    dockTitle: 'Mở danh sách địa điểm',
    prevWp: 'Điểm trước (←)',
    nextWp: 'Điểm tiếp theo (→)',
    filter: 'LỌC',
    filterTitle: 'Mở bộ lọc chủ đề',
    explore: 'KHÁM PHÁ',
    all: 'Tất cả',
    storyFlow: 'Dòng câu chuyện',
    intro: 'Giới thiệu',
    overview: 'Tổng quan',
    bestTime: 'Thời điểm đẹp',
    tip: 'Gợi ý trải nghiệm',
    access: 'Cách di chuyển',
    practical: 'Thông tin thực dụng',
    gallery: 'Thư viện hình ảnh',
    dirs: ['Bắc', 'ĐB', 'Đông', 'ĐN', 'Nam', 'TN', 'Tây', 'TB'],
    categories: {},
    regions: {},
  },

  en: {
    bootKicker: '3D Terrain Chart',
    floatingKicker: 'Island Commune Travel Chart',
    floatingTitleHtml: 'LONG SƠN &amp; GÀNH RÁI BAY',
    explorerTitle: 'Fly up to the overview (Esc)',
    explorerLabel: 'OVERVIEW',
    tourTitle: 'Tour every place on the island automatically',
    tourLabel: 'JOURNEY',
    tourPause: 'PAUSE',
    tourTag: 'AUTO · {i}/{n}',
    audioTitleHtml: 'Turn the sound of water &amp; forest birds on or off',
    audioLabel: 'SOUND',
    timeTitle: 'Adjust island time of day (00:00 – 24:00)',
    timeLabel: 'TIME',
    timeAuto: 'Auto',
    timePeriods: { dawn: 'Dawn', morning: 'Morning', noon: 'Midday', sunset: 'Sunset', night: 'Night' },
    storyHide: 'Hide note',
    storyReadTitleHtml: 'Open the article &amp; detailed photos',
    storyRead: 'Explore',
    storyNextTitle: 'Skip to the next place',
    storyNextLabel: 'Next place',
    compassTitle: 'Turn back to north (hold the right mouse button to rotate 360°)',
    menuTitleHtml: 'Tools &amp; theme filter',
    menuLabel: 'Open map tools',
    orbitTitle: 'One-finger mode: pan / 3D rotate',
    orbitLabel: 'Toggle one-finger 3D rotation',
    rotateLeft: 'Rotate slightly left',
    rotateRight: 'Rotate slightly right',
    zoomIn: 'Lower the altitude (+)',
    zoomOut: 'Raise the altitude (−)',
    hintDesktop: 'Drag to fly · Scroll to descend · Right-click to rotate 360°',
    hintMobile: 'Drag with one finger to fly · Pinch or swipe with two fingers to rotate & tilt',
    orbitModeOn: '3D rotate mode: swipe with one finger to rotate & tilt',
    orbitModeOff: 'Pan mode: swipe with one finger to move the map',
    outroKicker: 'THANK YOU FOR JOINING THE JOURNEY',
    outroTitle: 'Come and visit Long Sơn one day',
    outroSub:
      'Thank you for taking the time to explore! We hope to meet you again among the rivers and waterways before long.',
    stageTitle: 'Click to see a larger photo',
    prevPhoto: 'Previous photo',
    nextPhoto: 'Next photo',
    zoomPill: 'Enlarge',
    photoCaption: 'Photo of the place',
    gmaps: 'Directions on Google Maps ↗',
    backToMap: '← Map',
    places: 'PLACES',
    stopFallback: 'Stop',
    stopsCount: '{n} Stops',
    prev: 'Previous',
    next: 'Next',
    close: 'Close',
    dockTitle: 'Open the list of places',
    prevWp: 'Previous place (←)',
    nextWp: 'Next place (→)',
    filter: 'FILTER',
    filterTitle: 'Open the theme filter',
    explore: 'EXPLORE',
    all: 'All',
    storyFlow: 'The story',
    intro: 'Introduction',
    overview: 'Overview',
    bestTime: 'Best time to visit',
    tip: 'Suggested experience',
    access: 'Getting there',
    practical: 'Practical information',
    gallery: 'Photo gallery',
    dirs: ['North', 'NE', 'East', 'SE', 'South', 'SW', 'West', 'NW'],
    categories: WAYPOINT_CATEGORY_LABELS.en,
    regions: {
      'Vịnh Gành Rái': 'Gành Rái Bay',
      'Sông Chà Và': 'Chà Và River',
      'Đảo Gò Găng': 'Gò Găng Island',
      'XÃ ĐẢO LONG SƠN': 'LONG SƠN ISLAND',
    },
  },
};

// Khoá "Tất cả" dùng nội bộ cho bộ lọc, không phụ thuộc ngôn ngữ hiển thị.
export const ALL_CATEGORIES = 'Tất cả';

export function createMapTranslator(lang = 'vi') {
  const table = MAP_STRINGS[lang] || MAP_STRINGS.vi;
  const fallback = MAP_STRINGS.vi;

  const t = (key, vars) => {
    let text = table[key] ?? fallback[key] ?? key;
    if (vars && typeof text === 'string') {
      text = text.replace(/\{(\w+)\}/g, (m, name) => (name in vars ? String(vars[name]) : m));
    }
    return text;
  };

  const catLabel = (cat) => {
    if (!cat) return '';
    if (cat === ALL_CATEGORIES) return t('all');
    return table.categories?.[cat] || cat;
  };

  const regionLabel = (text) => table.regions?.[text] || text;

  return { lang: MAP_STRINGS[lang] ? lang : 'vi', t, catLabel, regionLabel };
}
