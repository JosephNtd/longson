// Lõi chat dùng chung cho trình duyệt (ChatAssistant.jsx) và server (api/chat.js).
// Song ngữ: các hàm nhận thêm tham số `lang` ('vi' | 'en'). Thiếu lang thì chạy y như bản tiếng Việt cũ.
// Trường `category` của mục kiến thức luôn giữ khoá tiếng Việt (dùng để dò ý định); phần chữ hiển thị
// (categoryLabel, address, tên mục cố định...) mới đổi theo ngôn ngữ.
import { waypointCategoryLabel } from './waypointLocale.js';

const pickLang = (lang) => (lang === 'en' ? 'en' : 'vi');

const fill = (template, vars) =>
  String(template).replace(/\{(\w+)\}/g, (m, name) => (name in vars ? String(vars[name] ?? '') : m));

export const CHAT_SUGGESTIONS_BY_LANG = {
  vi: [
    'Giới thiệu về Nhà Lớn Long Sơn và Đạo Ông Trần',
    'Gợi ý lịch trình đi Long Sơn trong 1 ngày',
    'Đến Long Sơn nên ăn những món đặc sản nào?',
    'Từ TP.HCM đi đảo Long Sơn mất bao lâu?',
  ],
  en: [
    'Tell me about Nhà Lớn Long Sơn and the Ông Trần faith',
    'Suggest a one-day itinerary for Long Sơn',
    'Which local specialities should I try in Long Sơn?',
    'How long does it take to get from Ho Chi Minh City to Long Sơn island?',
  ],
};

export const CHAT_SUGGESTIONS = CHAT_SUGGESTIONS_BY_LANG.vi;

export function getChatSuggestions(lang) {
  return CHAT_SUGGESTIONS_BY_LANG[pickLang(lang)];
}

const OUT_OF_SCOPE_REPLIES = {
  vi: 'Mình là Trợ lý du lịch của xã đảo Long Sơn nên chỉ hỗ trợ các câu hỏi về địa điểm, bản đồ, lịch trình, ẩm thực, lịch sử, văn hóa và trải nghiệm tại Long Sơn nhé.',
  en: 'I am the travel assistant for Long Sơn island commune, so I can only help with questions about places, the map, itineraries, food, history, culture and experiences in Long Sơn.',
};

export const OUT_OF_SCOPE_REPLY = OUT_OF_SCOPE_REPLIES.vi;

export function getOutOfScopeReply(lang) {
  return OUT_OF_SCOPE_REPLIES[pickLang(lang)];
}

export function normalize(value = '') {
  return String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Khớp nguyên cụm từ (có ranh giới từ, chấp nhận thêm "s" số nhiều). Dùng cho tiếng Anh để
// "eat" không khớp nhầm trong "great", "pho" không khớp nhầm trong "photo".
function hasPhrase(q, phrase) {
  const padded = ` ${q} `;
  return padded.includes(` ${phrase} `) || padded.includes(` ${phrase}s `);
}

const KNOWLEDGE_LABELS = {
  vi: {
    place: 'Địa điểm',
    mapSection: 'Bản đồ Long Sơn · {cat}',
    communeWithCoord: 'Xã đảo Long Sơn ({coord})',
    communeCity: 'Xã đảo Long Sơn, TP. Hồ Chí Minh',
    commune: 'Xã đảo Long Sơn',
    overviewName: 'Tổng quan xã đảo Long Sơn',
    overviewSection: 'Thông tin chung · Địa lý & Di chuyển',
    overviewAddress: 'Xã đảo Long Sơn, TP. Hồ Chí Minh (qua QL51 & cầu Chà Và)',
    historySection: 'Lịch sử hình thành Long Sơn',
    economySection: 'Kinh tế – Sinh kế · {tide}',
    tourismName: 'Du lịch xã đảo Long Sơn',
    tourismSection: 'Phát triển du lịch Long Sơn',
    tourismAddress: 'Xã đảo Long Sơn (cách TP.HCM ~2 giờ qua QL51 & cầu Chà Và)',
    tourismKicker: 'Du lịch · {kicker}',
    itineraryName: 'Gợi ý lịch trình 1 ngày trên đảo Long Sơn',
    itinerarySection: 'Lịch trình tham quan 1 ngày',
    itineraryRoute: 'TP.HCM → Cầu Chà Và → Nhà Lớn → Làng bè hàu → Rạch đước',
    itineraryDesc: 'Hành trình trong ngày rời phố về xã đảo Long Sơn.',
    culinarySection: 'Ẩm thực đặc sản Long Sơn',
    culinaryOrigin: 'Sông Chà Và, Long Sơn',
    culinaryNuaSection: 'Ẩm thực đặc sản Long Sơn · Chân Núi Nứa',
    culinaryNuaAddress: 'Chân Núi Nứa, Long Sơn',
    culinaryTag: 'Ẩm thực đặc sản Long Sơn · {tag}',
    riverAddress: 'Sông Chà Và – Long Sơn',
    customsName: 'Phong tục Đạo Ông Trần & Nhà Lớn Long Sơn',
    customsSection: 'Phong tục tập quán · Di tích Nhà Lớn',
    customsAddress: 'Nhà Lớn Long Sơn, dưới chân Núi Nứa',
    customsTips: 'Nhà Lớn mở cửa tự do quanh năm, đi chân trần trong sân, đãi cơm chay miễn phí, không thương mại hóa.',
    dossierSection: 'Hồ sơ Long Sơn',
  },
  en: {
    place: 'Place',
    mapSection: 'Long Sơn map · {cat}',
    communeWithCoord: 'Long Sơn island commune ({coord})',
    communeCity: 'Long Sơn island commune, Ho Chi Minh City',
    commune: 'Long Sơn island commune',
    overviewName: 'Overview of Long Sơn island commune',
    overviewSection: 'General information · Geography & getting there',
    overviewAddress: 'Long Sơn island commune, Ho Chi Minh City (via National Route 51 & the Chà Và Bridge)',
    historySection: 'History of how Long Sơn was formed',
    economySection: 'Economy – Livelihoods · {tide}',
    tourismName: 'Tourism on Long Sơn island commune',
    tourismSection: 'Tourism development in Long Sơn',
    tourismAddress: 'Long Sơn island commune (about 2 hours from Ho Chi Minh City via National Route 51 & the Chà Và Bridge)',
    tourismKicker: 'Tourism · {kicker}',
    itineraryName: 'Suggested one-day itinerary on Long Sơn island',
    itinerarySection: 'One-day sightseeing itinerary',
    itineraryRoute: 'Ho Chi Minh City → Chà Và Bridge → Nhà Lớn → Oyster raft village → Mangrove creek',
    itineraryDesc: 'A day trip from the city to Long Sơn island commune.',
    culinarySection: 'Long Sơn local specialities',
    culinaryOrigin: 'Chà Và River, Long Sơn',
    culinaryNuaSection: 'Long Sơn local specialities · Foot of Nứa Mountain',
    culinaryNuaAddress: 'Foot of Nứa Mountain, Long Sơn',
    culinaryTag: 'Long Sơn local specialities · {tag}',
    riverAddress: 'Chà Và River – Long Sơn',
    customsName: 'Customs of the Ông Trần faith & Nhà Lớn Long Sơn',
    customsSection: 'Customs & traditions · Nhà Lớn heritage site',
    customsAddress: 'Nhà Lớn Long Sơn, at the foot of Nứa Mountain',
    customsTips: 'Nhà Lớn is open to all, all year round; people walk barefoot in the courtyard, free vegetarian meals are offered, and the site is not commercialised.',
    dossierSection: 'Long Sơn dossier',
  },
};

export function buildLongSonKnowledge(story = {}, waypoints = [], lang = 'vi') {
  const L = KNOWLEDGE_LABELS[pickLang(lang)];
  const blocks = [];

  for (const wp of Array.isArray(waypoints) ? waypoints : []) {
    if (!wp?.name) continue;
    const chapterTexts = (wp.chapters || []).map(
      (ch) => `${ch.era ? `[${ch.era}] ` : ''}${ch.title || ''}: ${ch.text || ''}`
    );
    const catText = wp.category ? waypointCategoryLabel(wp.category, pickLang(lang)) : L.place;
    blocks.push({
      id: `waypoint-${wp.id || normalize(wp.name)}`,
      name: wp.name,
      category: wp.category || 'Địa điểm',
      categoryLabel: fill(L.mapSection, { cat: catText }),
      address: wp.coord ? fill(L.communeWithCoord, { coord: wp.coord }) : L.communeCity,
      shortDesc: wp.desc || wp.sub || '',
      bestTime: wp.time || '',
      tips: wp.tip || '',
      article: chapterTexts,
      source: 'waypoints',
    });
  }

  const general = story.GENERAL_INFO_DATA || story.generalInfo;
  if (general) {
    const statLines = (general.stats || []).map((s) => `${s.value}: ${s.label}`);
    blocks.push({
      id: 'story-general-overview',
      name: L.overviewName,
      category: 'Thông tin chung',
      categoryLabel: L.overviewSection,
      address: L.overviewAddress,
      shortDesc: general.portalLead || '',
      highlights: statLines,
      article: [general.contextNote].filter(Boolean),
      source: 'longSonStory',
    });

    for (const m of general.milestones || []) {
      blocks.push({
        id: `story-milestone-${m.id}`,
        name: `${m.era}: ${m.title}`,
        category: 'Lịch sử',
        categoryLabel: L.historySection,
        address: L.commune,
        shortDesc: m.summary || '',
        article: [m.summary].filter(Boolean),
        source: 'longSonStory',
      });
    }
  }

  const economyList = story.ECONOMY_CHAPTERS || story.economyChapters || [];
  for (const ch of economyList) {
    blocks.push({
      id: `story-economy-${ch.id}`,
      name: ch.title,
      category: 'Kinh tế',
      categoryLabel: fill(L.economySection, { tide: ch.tide || '' }).trim(),
      address: ch.place || L.commune,
      shortDesc: ch.era || '',
      article: ch.paragraphs || [],
      tips: ch.footnote || '',
      source: 'longSonStory',
    });
  }

  const tourismSection = story.TOURISM_SECTION || story.tourismSection;
  const tourismMetrics = story.TOURISM_METRICS || story.tourismMetrics || [];
  if (tourismSection) {
    blocks.push({
      id: 'story-tourism-overview',
      name: tourismSection.heading || L.tourismName,
      category: 'Du lịch',
      categoryLabel: L.tourismSection,
      address: L.tourismAddress,
      shortDesc: tourismSection.lead || '',
      highlights: tourismMetrics.map((m) => `${m.value}: ${m.label}`),
      article: [tourismSection.sunset?.prose].filter(Boolean),
      source: 'longSonStory',
    });
  }

  for (const item of story.TOURISM_TRIPTYCH || story.tourismTriptych || []) {
    blocks.push({
      id: `story-tourism-${item.id}`,
      name: item.title,
      category: 'Du lịch',
      categoryLabel: fill(L.tourismKicker, { kicker: item.kicker || '' }).trim(),
      address: L.commune,
      shortDesc: item.highlight || '',
      article: [item.summary].filter(Boolean),
      source: 'longSonStory',
    });
  }

  const itinerary = story.DAY_ITINERARY || story.dayItinerary || [];
  if (itinerary.length) {
    blocks.push({
      id: 'story-day-itinerary',
      name: L.itineraryName,
      category: 'Lịch trình',
      categoryLabel: L.itinerarySection,
      address: L.itineraryRoute,
      shortDesc: L.itineraryDesc,
      article: itinerary.map((step) => `${step.time} – ${step.title}: ${step.detail}`),
      source: 'longSonStory',
    });
  }

  const culinary = story.CULINARY_SHOWCASE || story.culinaryShowcase;
  if (culinary) {
    for (const dish of culinary.featuredDishes || []) {
      blocks.push({
        id: `story-dish-${dish.id}`,
        name: dish.title,
        category: 'Ẩm thực',
        categoryLabel: L.culinarySection,
        address: dish.origin || L.culinaryOrigin,
        shortDesc: dish.poeticLine || '',
        article: [dish.poeticLine].filter(Boolean),
        tips: dish.marginalNote || '',
        source: 'longSonStory',
      });
    }

    const chicken = culinary.landSpread?.chicken;
    if (chicken?.dishTitle) {
      blocks.push({
        id: 'story-dish-ga-nuong',
        name: chicken.dishTitle,
        category: 'Ẩm thực',
        categoryLabel: L.culinaryNuaSection,
        address: L.culinaryNuaAddress,
        shortDesc: chicken.dishNote || '',
        article: [chicken.prose].filter(Boolean),
        source: 'longSonStory',
      });
    }

    for (const note of culinary.landSpread?.riverNotes || []) {
      blocks.push({
        id: `story-dish-${note.id}`,
        name: note.name,
        category: 'Ẩm thực',
        categoryLabel: fill(L.culinaryTag, { tag: note.tag || '' }).trim(),
        address: L.riverAddress,
        shortDesc: note.detail || '',
        article: [note.detail].filter(Boolean),
        source: 'longSonStory',
      });
    }
  }

  const customsPillars = story.CUSTOMS_PILLARS || story.customsPillars || [];
  const customsRitual = story.CUSTOMS_RITUAL || story.customsRitual || {};
  if (customsPillars.length) {
    const ritualLines = [
      customsRitual.threshold?.script && customsRitual.threshold?.note
        ? `${customsRitual.threshold.script} ${customsRitual.threshold.note}`
        : '',
      customsRitual.hall?.silence || '',
      ...(customsRitual.casket?.steps || []).map((s) =>
        customsRitual.casket?.title ? `${customsRitual.casket.title}: ${s.text}` : s.text
      ),
    ].filter(Boolean);
    blocks.push({
      id: 'story-customs-dao-ong-tran',
      name: L.customsName,
      category: 'Văn hóa',
      categoryLabel: L.customsSection,
      address: L.customsAddress,
      shortDesc: story.HERITAGE_QUOTE || story.heritageQuote || '',
      highlights: customsPillars.map((p) => `${p.title}: ${p.detail}`),
      article: [...customsPillars.map((p) => `${p.title}: ${p.detail}`), ...ritualLines],
      tips: L.customsTips,
      source: 'longSonStory',
    });
  }

  const dossiers = story.CHAPTER_DOSSIERS || story.chapterDossiers || {};
  for (const [key, dossier] of Object.entries(dossiers)) {
    if (!dossier?.title) continue;
    blocks.push({
      id: `story-dossier-${key}`,
      name: dossier.title,
      category: 'Hồ sơ chuyên sâu',
      categoryLabel: dossier.kicker || L.dossierSection,
      address: L.commune,
      shortDesc: dossier.lead || '',
      highlights: (dossier.facts || []).map((f) => `${f.label}: ${f.value}`),
      article: (dossier.sections || []).map((s) => `${s.heading}: ${s.text}`),
      source: 'longSonStory',
    });
  }

  return blocks;
}

const ALLOWED_TOPICS = [
  'du lich', 'tham quan', 'dia diem', 'long son', 'go gang', 'lich trinh', 'mot ngay', '1 ngay',
  'nha lon', 'ong tran', 'dao ong tran', 'nha be', 'lang be', 'song cha va', 'cau cha va',
  'song rang', 'song dinh', 'vinh ganh rai', 'nui nua', 'ho mang ca', 'rung duoc', 'ngap man',
  'ruong muoi', 'lam muoi', 'am thuc', 'dac san', 'hau', 'hau sua', 'so huyet', 'vem xanh',
  'ga nuong', 'com lam', 'ca doi', 'ca bop', 'ca dua', 'hai san', 'an gi', 'quan an', 'nha hang',
  'ca phe', 'cafe', 'homestay', 'khach san', 'tam linh', 'van hoa', 'phong tuc', 'lich su',
  'ban do', 'diem den', 'gio mo cua', 'gia ve', 'dia chi', 'duong di', 'di chuyen', 'bao lau',
  'hoa dau', 'kinh te', 'le hoi', 'via ong tran', 'trung cuu', 'chao', 'xin chao', 'hello', 'hi',
  'choi gi', 'nen choi', 'di choi', 'di dau', 'o dau', 'buoi sang', 'buoi trua', 'buoi chieu',
  'buoi toi', 'ban dem', 'nghi dem', 'hoang hon', 'binh minh', 'check in', 'chup anh',
  'chi phi', 'thoi tiet', 'mua nao', 'thang may', 'o day', 'o do', 'tren dao',
];

// Tiếng Anh: từ khoá chủ đề + tên địa danh viết không dấu (người dùng hay gõ "Nha Lon", "Cha Va").
const ALLOWED_TOPICS_EN = [
  'travel', 'trip', 'tour', 'tourism', 'tourist', 'visit', 'visiting', 'sightseeing', 'place',
  'itinerary', 'one day', '1 day', 'day trip', 'weekend', 'what to do', 'things to do', 'where to',
  'long son', 'go gang', 'nha lon', 'great house', 'ong tran', 'temple', 'shrine', 'worship',
  'raft', 'raft village', 'oyster', 'mussel', 'cockle', 'seafood', 'fish', 'cha va', 'bridge', 'river',
  'nua mountain', 'mountain', 'mang ca', 'lake', 'mangrove', 'salt', 'salt field', 'ganh rai', 'bay',
  'food', 'eat', 'eating', 'dish', 'dishes', 'cuisine', 'speciality', 'specialities', 'specialty',
  'specialties', 'restaurant', 'cafe', 'coffee', 'homestay', 'hotel', 'accommodation', 'stay overnight',
  'culture', 'cultural', 'custom', 'tradition', 'history', 'historical', 'heritage', 'faith',
  'religion', 'spiritual', 'festival', 'feast day', 'double ninth', 'vegetarian', 'barefoot',
  'map', 'directions', 'get there', 'getting there', 'how to get', 'how long', 'how far', 'distance',
  'transport', 'bus', 'motorbike', 'opening hours', 'price', 'ticket', 'weather', 'season', 'best time',
  'sunset', 'sunrise', 'photo', 'check in', 'island', 'commune', 'economy',
  'hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening',
  'ho chi minh', 'saigon', 'hcmc', 'vung tau',
];

export function isInLongSonScope(question, matchedItems = [], lang = 'vi') {
  const q = normalize(question);
  if (!q) return false;
  const inTopics = pickLang(lang) === 'en'
    ? [...ALLOWED_TOPICS_EN, ...ALLOWED_TOPICS].some((topic) => hasPhrase(q, topic))
    : ALLOWED_TOPICS.some((topic) => q.includes(topic));
  if (inTopics) return true;
  return matchedItems.some((item) => {
    const words = normalize(item.name || '').split(' ').filter((w) => w.length > 1);
    for (let i = 0; i < words.length - 1; i++) {
      if (q.includes(`${words[i]} ${words[i + 1]}`)) return true;
    }
    return false;
  });
}

const STOP_WORDS = new Set([
  'toi', 'la', 'va', 'co', 'nhung', 'cac', 'cho', 'voi', 'gi', 'nao', 'o', 'tai', 'mot',
  'hay', 'giup', 've', 'duoc', 'khong', 'the', 'muon', 'xin', 'hoi', 'dia', 'diem',
  'ngon', 'tot', 'dep', 'noi', 'tieng', 'nhat', 'cua', 'tren', 'duoi', 'trong', 'ngoai',
  'long', 'son', 'dao', 'xa', 'minh', 'ban', 'nen',
]);

const STOP_WORDS_EN = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'to', 'of', 'in', 'on', 'at', 'for',
  'and', 'or', 'with', 'from', 'by', 'as', 'what', 'which', 'where', 'when', 'how', 'who', 'why',
  'do', 'does', 'did', 'can', 'could', 'should', 'would', 'will', 'me', 'my', 'we', 'our', 'you',
  'your', 'it', 'its', 'this', 'that', 'these', 'those', 'there', 'here', 'about', 'tell', 'please',
  'any', 'some', 'get', 'go', 'like', 'want', 'know', 'more', 'much', 'many', 'best', 'good', 'nice',
  'most', 'famous', 'island', 'commune', 'long', 'son', 'place', 'places', 'visit', 'try', 'city',
]);

// words: cụm từ tiếng Việt không dấu (khớp chuỗi con như bản cũ).
// wordsEn: cụm từ tiếng Anh, chỉ dùng khi lang = 'en' và khớp nguyên từ.
// categories: so với `category` (khoá tiếng Việt) + `categoryLabel` của mục kiến thức.
const INTENT_GROUPS = [
  {
    words: ['am thuc', 'dac san', 'an gi', 'mon an', 'hai san', 'hau', 'ga nuong', 'com lam', 'ca bop', 'ca doi', 'so huyet', 'vem', 'quan an', 'nha hang'],
    wordsEn: ['food', 'eat', 'eating', 'dish', 'dishes', 'cuisine', 'speciality', 'specialities', 'specialty', 'specialties', 'seafood', 'oyster', 'grilled chicken', 'bamboo rice', 'blood cockle', 'mussel', 'restaurant', 'what to eat'],
    categories: ['am thuc'],
  },
  {
    words: ['lich trinh', 'mot ngay', '1 ngay', 'di choi', 'ke hoach tham quan', 'goi y chuyen di'],
    wordsEn: ['itinerary', 'one day', '1 day', 'day trip', 'plan', 'schedule', 'what to do', 'things to do'],
    categories: ['lich trinh', 'du lich'],
  },
  {
    words: ['nha lon', 'ong tran', 'phong tuc', 'van hoa', 'tam linh', 'le hoi', 'via', 'trung cuu', 'com chay', 'quan tai'],
    wordsEn: ['nha lon', 'great house', 'ong tran', 'custom', 'customs', 'culture', 'cultural', 'tradition', 'faith', 'religion', 'religious', 'spiritual', 'worship', 'festival', 'feast day', 'double ninth', 'vegetarian', 'barefoot', 'coffin', 'bao quan'],
    categories: ['van hoa', 'di tich'],
  },
  {
    words: ['lich su', 'khai hoang', 'hinh thanh', '1900', '1910', 'le van muu'],
    wordsEn: ['history', 'historical', 'settlement', 'settled', 'founded', 'origin', 'origins', 'reclaim', 'reclamation', '1900', '1910', 'le van muu'],
    categories: ['lich su', 'di tich', 'ho so chuyen sau'],
  },
  {
    words: ['kinh te', 'ruong muoi', 'lam muoi', 'nuoi hau', 'hoa dau', 'lsp', 'sinh ke'],
    wordsEn: ['economy', 'salt field', 'salt making', 'oyster farming', 'petrochemical', 'livelihood'],
    categories: ['kinh te'],
  },
  {
    words: ['duong di', 'di chuyen', 'bao lau', 'bao xa', 'ql51', 'cau cha va', 'dien tich', 'o dau'],
    wordsEn: ['how to get', 'how do i get', 'get to', 'get there', 'getting there', 'how long', 'how far', 'distance', 'directions', 'route 51', 'national route', 'ql51', 'cha va bridge', 'area', 'where is', 'located', 'location', 'transport', 'travel time', 'drive', 'by car', 'by bus', 'by motorbike', 'ho chi minh city', 'saigon', 'hcmc'],
    categories: ['thong tin chung', 'check in', 'du lich'],
  },
];

const FOOD_WORDS_VI = ['am thuc', 'dac san', 'mon an', 'an gi', 'quan an', 'nha hang', 'hai san'];
const FOOD_WORDS_EN = ['food', 'eat', 'eating', 'dish', 'dishes', 'cuisine', 'speciality', 'specialities', 'specialty', 'specialties', 'restaurant', 'seafood', 'what to eat'];
const BROAD_WORDS_EN = ['introduce', 'introduction', 'overview', 'tell me about', 'what is there', 'things to do', 'what to do', 'experience', 'sightseeing'];
const TIME_WORDS_EN = ['when', 'best time', 'what time', 'season', 'time of day'];

export function findRelevant(question, knowledge = [], limit = 6, lang = 'vi') {
  const isEn = pickLang(lang) === 'en';
  const q = normalize(question);
  // Bản tiếng Việt giữ nguyên cách khớp chuỗi con như cũ; bản tiếng Anh khớp nguyên từ.
  const has = isEn ? (w) => hasPhrase(q, w) : (w) => q.includes(w);
  const isStopWord = (w) => STOP_WORDS.has(w) || (isEn && STOP_WORDS_EN.has(w));
  const terms = [...new Set(q.split(' ').filter((w) => w.length > 1 && !isStopWord(w)))];

  const specificFoodTerms = ['bun bo', 'bun rieu', 'pho', 'hu tieu', 'com tam', 'banh mi', 'banh khot'];
  const requestedExternalDish = specificFoodTerms.find((w) => has(w));
  const foodIntent =
    Boolean(requestedExternalDish) ||
    FOOD_WORDS_VI.some((w) => has(w)) ||
    (isEn && FOOD_WORDS_EN.some((w) => has(w)));

  const broadLongSonQuery = isEn
    ? (has('long son') || has('island')) && BROAD_WORDS_EN.some((w) => has(w))
    : (q.includes('long son') || q.includes('dao')) &&
      (q.includes('gioi thieu') || q.includes('co gi') || q.includes('tham quan') || q.includes('trai nghiem'));

  const timeAsked =
    q.includes('thoi diem') || q.includes('may gio') || q.includes('khi nao') ||
    (isEn && TIME_WORDS_EN.some((w) => has(w)));

  return knowledge
    .map((item) => {
      const nameNorm = normalize(item.name || '');
      const catNorm = normalize(`${item.category || ''} ${item.categoryLabel || ''}`);
      const fullText = normalize(
        [
          item.name,
          item.category,
          item.categoryLabel,
          item.address,
          item.shortDesc,
          item.bestTime,
          ...(item.highlights || []),
          ...(item.article || []),
          item.tips,
        ]
          .filter(Boolean)
          .join(' ')
      );

      let score = broadLongSonQuery && (item.id === 'story-general-overview' || item.source === 'waypoints') ? 3 : 0;

      for (const group of INTENT_GROUPS) {
        const hit = group.words.some((w) => has(w)) || (isEn && group.wordsEn.some((w) => has(w)));
        if (hit && group.categories.some((c) => catNorm.includes(c))) {
          score += 10;
        }
      }

      const nameWords = new Set(nameNorm.split(' '));
      const fullWords = new Set(fullText.split(' '));
      for (const term of terms) {
        if (nameWords.has(term)) score += 6;
        else if (fullWords.has(term)) score += 1.5;
      }

      if (timeAsked && item.bestTime) score += 3;

      const isRaftOrOyster = nameNorm.includes('hau') || nameNorm.includes('be') ||
        (isEn && (nameNorm.includes('oyster') || nameNorm.includes('raft')));
      if (requestedExternalDish && !fullText.includes(requestedExternalDish)) {
        score = 0;
      } else if (foodIntent && !catNorm.includes('am thuc') && !isRaftOrOyster) {
        score = 0;
      }

      return { item, score };
    })
    .filter((row) => row.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

const EXTERNAL_INFO_TERMS = [
  'quan an', 'quan cafe', 'ca phe', 'nha hang', 'homestay', 'khach san',
  'gia ve', 'gia hien nay', 'bao nhieu tien', 'gio mo cua', 'dang mo',
  'moi nhat', 'hom nay', 'gan day', 'thoi tiet', 'bun bo', 'pho', 'banh khot',
];

const EXTERNAL_INFO_TERMS_EN = [
  'restaurant', 'cafe', 'coffee shop', 'homestay', 'hotel', 'accommodation',
  'ticket price', 'price', 'how much', 'opening hours', 'open now',
  'latest', 'today', 'recent', 'recently', 'weather', 'bun bo', 'pho', 'banh khot', 'banh mi',
];

export function shouldUseGoogleSearch(question, matches = [], lang = 'vi') {
  const q = normalize(question);
  if (matches.length === 0) return true;
  if (pickLang(lang) === 'en') return EXTERNAL_INFO_TERMS_EN.some((term) => hasPhrase(q, term));
  return EXTERNAL_INFO_TERMS.some((term) => q.includes(term));
}

const CONTEXT_LABELS = {
  vi: {
    name: 'Tên', section: 'Chuyên mục', location: 'Vị trí', summary: 'Tóm tắt',
    time: 'Thời điểm gợi ý', highlights: 'Điểm nổi bật', content: 'Nội dung', note: 'Lưu ý',
  },
  en: {
    name: 'Name', section: 'Section', location: 'Location', summary: 'Summary',
    time: 'Suggested time', highlights: 'Highlights', content: 'Content', note: 'Note',
  },
};

export function formatContextItem(item, lang = 'vi') {
  const C = CONTEXT_LABELS[pickLang(lang)];
  return [
    `${C.name}: ${item.name || ''}`,
    item.categoryLabel ? `${C.section}: ${item.categoryLabel}` : '',
    item.address ? `${C.location}: ${item.address}` : '',
    item.shortDesc ? `${C.summary}: ${item.shortDesc}` : '',
    item.bestTime ? `${C.time}: ${item.bestTime}` : '',
    item.highlights?.length ? `${C.highlights}: ${item.highlights.join(' | ')}` : '',
    item.article?.length ? `${C.content}: ${item.article.join(' ')}` : '',
    item.tips ? `${C.note}: ${item.tips}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

const OFFLINE_REPLIES = {
  vi: {
    greetings: ['xin chao', 'chao', 'hello', 'hi'],
    greeting: 'Chào bạn! Mình là Trợ lý du lịch xã đảo Long Sơn. Bạn muốn tìm hiểu về Nhà Lớn, làng bè hàu, lịch trình 1 ngày hay đặc sản trên đảo?',
    noMatch: 'Mình chưa tìm thấy thông tin khớp trực tiếp trong dữ liệu của website Long Sơn. Bạn thử hỏi về Nhà Lớn Long Sơn, làng bè hàu, cầu Chà Và, lịch trình 1 ngày hoặc các món đặc sản nhé.',
    time: 'Thời điểm gợi ý',
    note: 'Ghi chú',
  },
  en: {
    greetings: ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening', 'xin chao', 'chao'],
    greeting: 'Hello! I am the Long Sơn island travel assistant. Would you like to learn about Nhà Lớn, the oyster raft villages, a one-day itinerary or the island’s local specialities?',
    noMatch: 'I could not find anything in the Long Sơn website’s data that directly matches your question. Try asking about Nhà Lớn Long Sơn, the oyster raft villages, the Chà Và Bridge, a one-day itinerary or the local specialities.',
    time: 'Suggested time',
    note: 'Note',
  },
};

export function formatOfflineReply(question, matches = [], lang = 'vi') {
  const R = OFFLINE_REPLIES[pickLang(lang)];
  const q = normalize(question);
  if (R.greetings.some((g) => q === g || q.startsWith(`${g} `))) {
    return R.greeting;
  }
  if (!matches.length) {
    return R.noMatch;
  }
  return matches
    .slice(0, 3)
    .map(({ item }) =>
      [
        `• ${item.name}`,
        item.shortDesc || (item.article || [])[0] || '',
        item.bestTime ? `${R.time}: ${item.bestTime}` : '',
        item.tips ? `${R.note}: ${item.tips}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    )
    .join('\n\n');
}
