// Chữ giao diện viết cứng trong component (nút, nhãn, aria-label, câu dẫn...).
// Nội dung bài viết nằm ở src/data/longSonStory.js (tiếng Việt) và longSonStory.en.js (tiếng Anh).
// Bản đồ có từ điển riêng: src/features/long-son-map/config/mapI18n.js.
//
// Quy ước dịch (chi tiết: docs/phan-tich-chi-tiet.md, mục Song ngữ):
// - Giữ nguyên tên riêng có dấu: Long Sơn, Nhà Lớn, Ông Trần, Chà Và, Núi Nứa → "Nứa Mountain"...
// - Tiếng Anh dùng chính tả Anh–Anh (centre, flavour) cho khớp nút cờ Anh.
// Khoá thiếu ở tiếng Anh sẽ tự lấy bản tiếng Việt.
export const UI_STRINGS = {
  vi: {
    'lang.group': 'Ngôn ngữ',
    'lang.switchTo.vi': 'Chuyển sang tiếng Việt',
    'lang.switchTo.en': 'Chuyển sang tiếng Anh',

    'app.preloaderAlt': 'Biểu trưng xã đảo Long Sơn',
    'app.mapLoading': 'Đang mở bản đồ…',
    'app.backToTop': 'Về đầu trang',
    'app.mapLoadingStandalone': 'Đang mở bản đồ Long Sơn…',

    'nav.mainLabel': 'Điều hướng các chuyên mục chính',
    'nav.map': 'Bản đồ',
    'nav.openMenu': 'Mở mục lục',
    'nav.closeMenu': 'Đóng mục lục',
    'nav.sheetLabel': 'Mục lục xã đảo Long Sơn',

    'hero.label': 'Xã đảo Long Sơn',
    'hero.kicker': 'KHÁM PHÁ · TRẢI NGHIỆM · CẢM NHẬN',
    'hero.scriptSub': 'Hành trình giữa miền sông nước',
    'hero.desc': 'Nơi thiên nhiên, lịch sử và văn hóa hòa quyện, tạo nên một Long Sơn bình dị mà đầy sức sống.',
    'hero.ctaStart': 'Bắt đầu hành trình',
    'hero.ctaItineraryLine1': 'Gợi ý lịch trình',
    'hero.ctaItineraryLine2': '1 ngày trên đảo',
    'hero.polaroidTop': 'Nhà Lớn Long Sơn',
    'hero.polaroidBottom': 'Ghe buồm cửa biển',
    'hero.sealBottom': 'MIỀN SÔNG NƯỚC',
    'hero.scrollDesktop': 'Cuộn xuống để khám phá',
    'hero.scrollMobile': 'Vuốt lên để khám phá',
    'hero.bandKickerFallback': 'CHUYÊN MỤC',

    'general.label': 'Thông tin chung về xã đảo Long Sơn',
    'general.historyLabel': 'Lịch sử Long Sơn',
    'general.loaderText': 'Đang mở không gian lịch sử...',

    'history.altView': 'Khám phá ở góc nhìn khác',
    'history.indexLabel': 'Các mốc lịch sử',
    'history.zoomPhoto': 'Phóng to ảnh: {title}',
    'history.closePhoto': 'Đóng ảnh',

    'tourism.label': 'Phát triển du lịch Long Sơn và định hướng bền vững',
    'tourism.metricsLabel': 'Các chỉ số nổi bật du lịch Long Sơn',
    'tourism.pillarsLabel': 'Các trụ cột phát triển du lịch',
    'tourism.mapAsideLabel': 'Bản đồ Long Sơn',
    'tourism.openMap': 'Mở bản đồ đảo Long Sơn',
    'tourism.mapAlt': 'Bản đồ minh họa xã đảo Long Sơn',
    'tourism.mapBadge': 'Xã đảo Long Sơn',
    'tourism.exploreMap': 'Khám phá bản đồ',
    'tourism.sunsetLabel': 'Hoàng hôn trên sông Chà Và',

    'culinary.label': 'Ẩm thực địa phương Long Sơn',

    'customs.label': 'Phong tục tập quán Nhà Lớn Long Sơn',
    'customs.quoteLabel': 'Giá trị tinh thần xã đảo',
    'customs.pillarsLabel': 'Bốn nếp sống đặc trưng tại Long Sơn',
    'customs.tocLabel': 'Các phần trong bài',
    'customs.tocTitle': 'Các phần nội dung',
    'customs.thresholdLabel': 'Ngưỡng cửa Nhà Lớn',
    'customs.hallHintPointer': 'Rê chuột để soi nến lên từng tấm bảng',
    'customs.hallHintTouch': 'Cuộn chậm, hoặc chạm vào từng tấm bảng để soi',
    'customs.hallCount': 'Đã soi {n}/{total}',
    'customs.casketLabel': 'Chuyện chiếc áo quan tre dùng chung',

    'social.railLabel': 'Mạng xã hội và khảo sát ý kiến',
    'social.newTab': '{label} (mở thẻ mới)',

    'drawer.closeLabel': 'Đóng hồ sơ chi tiết',
    'drawer.close': 'Đóng ×',

    'mapModal.label': 'Bản đồ 3D Long Sơn',
    'mapModal.backLabel': 'Quay lại trang chính',
    'mapModal.back': 'Quay lại',

    'flp.mobileLabel': 'Hành trình hình thành xã đảo Long Sơn',
    'flp.modalLabel': 'Lịch sử xã đảo Long Sơn',
    'flp.backLabel': 'Quay lại bài viết',
    'flp.back': 'Quay lại',
    'flp.exploreHotspot': 'Khám phá {label}',
    'flp.closeNote': 'Đóng chú thích',
    'flp.timelineLabel': 'Mốc thời gian lịch sử Long Sơn',
    'flp.autoPauseLabel': 'Tạm dừng tự động lướt',
    'flp.autoPlayLabel': 'Tự động lướt qua hành trình',
    'flp.autoPauseTitle': 'Tạm dừng',
    'flp.autoPlayTitle': 'Tự động lướt',
    'flp.soundOffLabel': 'Tắt âm thanh môi trường',
    'flp.soundOnLabel': 'Bật âm thanh môi trường',
    'flp.soundOffTitle': 'Tắt âm thanh',
    'flp.soundOnTitle': 'Bật âm thanh',
    'flp.tiltOffLabel': 'Tắt cảm biến nghiêng máy',
    'flp.tiltOnLabel': 'Bật nghiêng máy nhìn quanh 3D',
    'flp.tiltActiveTitle': 'Đang bật nghiêng máy (chạm để tắt)',
    'flp.prevLabel': 'Mốc lịch sử trước',
    'flp.prevTitle': 'Mốc trước',
    'flp.nextLabel': 'Mốc lịch sử tiếp theo',
    'flp.nextTitle': 'Mốc tiếp theo',
    'flp.glidePadLabel': 'Giữ để tiến tới hoặc lùi lại',
    'flp.holdForward': 'Giữ để đi tới',
    'flp.holdBackLabel': 'Giữ để lùi lại',
    'flp.holdBackTitle': 'Giữ để lùi',
    'flp.exploreLabel': 'Khám phá lịch sử Long Sơn',

    'chat.greeting':
      'Chào bạn! Mình là Trợ lý du lịch xã đảo Long Sơn. Bạn có thể hỏi về Nhà Lớn, làng bè hàu, lịch trình 1 ngày, đường đi hoặc các món đặc sản trên đảo.',
    'chat.reset': 'Mình đã làm mới cuộc trò chuyện. Bạn muốn tìm hiểu điểm nào ở xã đảo Long Sơn?',
    'chat.statusOffline': 'Ngoại tuyến · Dữ liệu trang',
    'chat.statusReady': 'AI sẵn sàng',
    'chat.statusNoAi': 'Chưa kết nối AI · Dữ liệu trang',
    'chat.openLabel': 'Mở trợ lý du lịch Long Sơn',
    'chat.launcherTitle': 'Trợ lý Long Sơn ({status})',
    'chat.panelLabel': 'Trợ lý du lịch Long Sơn',
    'chat.title': 'Trợ lý Long Sơn',
    'chat.newChat': 'Cuộc trò chuyện mới',
    'chat.close': 'Đóng',
    'chat.closeLabel': 'Đóng hộp thoại',
    'chat.sources': 'Nguồn tham khảo:',
    'chat.searching': 'Đang tìm thông tin...',
    'chat.placeholder': 'Hỏi về Nhà Lớn, bè hàu, lịch trình...',
    'chat.send': 'Gửi câu hỏi',
  },

  en: {
    'lang.group': 'Language',
    'lang.switchTo.vi': 'Switch to Vietnamese',
    'lang.switchTo.en': 'Switch to English',

    'app.preloaderAlt': 'Emblem of Long Sơn island commune',
    'app.mapLoading': 'Opening the map…',
    'app.backToTop': 'Back to top',
    'app.mapLoadingStandalone': 'Opening the Long Sơn map…',

    'nav.mainLabel': 'Main sections',
    'nav.map': 'Map',
    'nav.openMenu': 'Open contents',
    'nav.closeMenu': 'Close contents',
    'nav.sheetLabel': 'Long Sơn contents',

    'hero.label': 'Long Sơn island commune',
    'hero.kicker': 'DISCOVER · EXPERIENCE · FEEL',
    'hero.scriptSub': 'A journey through a land of rivers',
    'hero.desc': 'Where nature, history and culture blend into a Long Sơn that is unhurried yet full of life.',
    'hero.ctaStart': 'Begin the journey',
    'hero.ctaItineraryLine1': 'Suggested itinerary',
    'hero.ctaItineraryLine2': 'One day on the island',
    'hero.polaroidTop': 'Nhà Lớn Long Sơn',
    'hero.polaroidBottom': 'Sailboat at the estuary',
    'hero.sealBottom': 'LAND OF RIVERS',
    'hero.scrollDesktop': 'Scroll down to explore',
    'hero.scrollMobile': 'Swipe up to explore',
    'hero.bandKickerFallback': 'SECTION',

    'general.label': 'About Long Sơn island commune',
    'general.historyLabel': 'History of Long Sơn',
    'general.loaderText': 'Opening the historical scene…',

    'history.altView': 'Explore from another angle',
    'history.indexLabel': 'Historical milestones',
    'history.zoomPhoto': 'Enlarge photo: {title}',
    'history.closePhoto': 'Close photo',

    'tourism.label': 'Tourism development in Long Sơn and its sustainable direction',
    'tourism.metricsLabel': 'Key tourism figures for Long Sơn',
    'tourism.pillarsLabel': 'Pillars of tourism development',
    'tourism.mapAsideLabel': 'Long Sơn map',
    'tourism.openMap': 'Open the Long Sơn island map',
    'tourism.mapAlt': 'Illustrated map of Long Sơn island commune',
    'tourism.mapBadge': 'Long Sơn island commune',
    'tourism.exploreMap': 'Explore the map',
    'tourism.sunsetLabel': 'Sunset over the Chà Và River',

    'culinary.label': 'Local cuisine of Long Sơn',

    'customs.label': 'Customs and traditions of Nhà Lớn Long Sơn',
    'customs.quoteLabel': 'The spiritual values of the island',
    'customs.pillarsLabel': 'Four distinctive customs of Long Sơn',
    'customs.tocLabel': 'Sections of this page',
    'customs.tocTitle': 'Contents',
    'customs.thresholdLabel': 'The threshold of Nhà Lớn',
    'customs.hallHintPointer': 'Move your cursor to carry the candle to each board',
    'customs.hallHintTouch': 'Scroll slowly, or tap each board to light it',
    'customs.hallCount': '{n} of {total} lit',
    'customs.casketLabel': 'The story of the shared bamboo coffin',

    'social.railLabel': 'Social media and feedback survey',
    'social.newTab': '{label} (opens in a new tab)',

    'drawer.closeLabel': 'Close the detailed dossier',
    'drawer.close': 'Close ×',

    'mapModal.label': 'Long Sơn 3D map',
    'mapModal.backLabel': 'Back to the main page',
    'mapModal.back': 'Back',

    'flp.mobileLabel': 'How Long Sơn island commune took shape',
    'flp.modalLabel': 'History of Long Sơn island commune',
    'flp.backLabel': 'Back to the article',
    'flp.back': 'Back',
    'flp.exploreHotspot': 'Explore {label}',
    'flp.closeNote': 'Close note',
    'flp.timelineLabel': 'Long Sơn history timeline',
    'flp.autoPauseLabel': 'Pause the automatic glide',
    'flp.autoPlayLabel': 'Glide through the journey automatically',
    'flp.autoPauseTitle': 'Pause',
    'flp.autoPlayTitle': 'Auto-glide',
    'flp.soundOffLabel': 'Turn off ambient sound',
    'flp.soundOnLabel': 'Turn on ambient sound',
    'flp.soundOffTitle': 'Sound off',
    'flp.soundOnTitle': 'Sound on',
    'flp.tiltOffLabel': 'Turn off the tilt sensor',
    'flp.tiltOnLabel': 'Tilt your phone to look around in 3D',
    'flp.tiltActiveTitle': 'Tilt view on (tap to turn off)',
    'flp.prevLabel': 'Previous milestone',
    'flp.prevTitle': 'Previous',
    'flp.nextLabel': 'Next milestone',
    'flp.nextTitle': 'Next',
    'flp.glidePadLabel': 'Hold to move forward or back',
    'flp.holdForward': 'Hold to move forward',
    'flp.holdBackLabel': 'Hold to move back',
    'flp.holdBackTitle': 'Hold to go back',
    'flp.exploreLabel': 'Explore the history of Long Sơn',

    'chat.greeting':
      'Hello! I am the Long Sơn island travel assistant. You can ask me about Nhà Lớn, the oyster raft villages, a one-day itinerary, how to get here or the island’s local specialities.',
    'chat.reset': 'I have started a fresh conversation. Which part of Long Sơn would you like to know about?',
    'chat.statusOffline': 'Offline · Page data',
    'chat.statusReady': 'AI ready',
    'chat.statusNoAi': 'AI not connected · Page data',
    'chat.openLabel': 'Open the Long Sơn travel assistant',
    'chat.launcherTitle': 'Long Sơn assistant ({status})',
    'chat.panelLabel': 'Long Sơn travel assistant',
    'chat.title': 'Long Sơn Assistant',
    'chat.newChat': 'New conversation',
    'chat.close': 'Close',
    'chat.closeLabel': 'Close dialog',
    'chat.sources': 'Sources:',
    'chat.searching': 'Looking that up…',
    'chat.placeholder': 'Ask about Nhà Lớn, oyster rafts, itineraries…',
    'chat.send': 'Send question',
  },
};

export function translate(lang, key, vars) {
  const table = UI_STRINGS[lang] || UI_STRINGS.vi;
  let text = table[key];
  if (text === undefined) text = UI_STRINGS.vi[key];
  if (text === undefined) return key;
  if (vars && typeof text === 'string') {
    text = text.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
  }
  return text;
}
