
export const CHAT_SUGGESTIONS = [
  'Giới thiệu về Nhà Lớn Long Sơn và Đạo Ông Trần',
  'Gợi ý lịch trình đi Long Sơn trong 1 ngày',
  'Đến Long Sơn nên ăn những món đặc sản nào?',
  'Từ TP.HCM đi đảo Long Sơn mất bao lâu?',
];

export const OUT_OF_SCOPE_REPLY =
  'Mình là Trợ lý du lịch của xã đảo Long Sơn nên chỉ hỗ trợ các câu hỏi về địa điểm, bản đồ, lịch trình, ẩm thực, lịch sử, văn hóa và trải nghiệm tại Long Sơn nhé.';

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

export function buildLongSonKnowledge(story = {}, waypoints = []) {
  const blocks = [];

  for (const wp of Array.isArray(waypoints) ? waypoints : []) {
    if (!wp?.name) continue;
    const chapterTexts = (wp.chapters || []).map(
      (ch) => `${ch.era ? `[${ch.era}] ` : ''}${ch.title || ''}: ${ch.text || ''}`
    );
    blocks.push({
      id: `waypoint-${wp.id || normalize(wp.name)}`,
      name: wp.name,
      category: wp.category || 'Địa điểm',
      categoryLabel: `Bản đồ Long Sơn · ${wp.category || 'Địa điểm'}`,
      address: wp.coord ? `Xã đảo Long Sơn (${wp.coord})` : 'Xã đảo Long Sơn, TP. Hồ Chí Minh',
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
      name: 'Tổng quan xã đảo Long Sơn',
      category: 'Thông tin chung',
      categoryLabel: 'Thông tin chung · Địa lý & Di chuyển',
      address: 'Xã đảo Long Sơn, TP. Hồ Chí Minh (qua QL51 & cầu Chà Và)',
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
        categoryLabel: 'Lịch sử hình thành Long Sơn',
        address: 'Xã đảo Long Sơn',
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
      categoryLabel: `Kinh tế – Sinh kế · ${ch.tide || ''}`.trim(),
      address: ch.place || 'Xã đảo Long Sơn',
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
      name: tourismSection.heading || 'Du lịch xã đảo Long Sơn',
      category: 'Du lịch',
      categoryLabel: 'Phát triển du lịch Long Sơn',
      address: 'Xã đảo Long Sơn (cách TP.HCM ~2 giờ qua QL51 & cầu Chà Và)',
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
      categoryLabel: `Du lịch · ${item.kicker || ''}`.trim(),
      address: 'Xã đảo Long Sơn',
      shortDesc: item.highlight || '',
      article: [item.summary].filter(Boolean),
      source: 'longSonStory',
    });
  }

  const itinerary = story.DAY_ITINERARY || story.dayItinerary || [];
  if (itinerary.length) {
    blocks.push({
      id: 'story-day-itinerary',
      name: 'Gợi ý lịch trình 1 ngày trên đảo Long Sơn',
      category: 'Lịch trình',
      categoryLabel: 'Lịch trình tham quan 1 ngày',
      address: 'TP.HCM → Cầu Chà Và → Nhà Lớn → Làng bè hàu → Rạch đước',
      shortDesc: 'Hành trình trong ngày rời phố về xã đảo Long Sơn.',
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
        categoryLabel: 'Ẩm thực đặc sản Long Sơn',
        address: dish.origin || 'Sông Chà Và, Long Sơn',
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
        categoryLabel: 'Ẩm thực đặc sản Long Sơn · Chân Núi Nứa',
        address: 'Chân Núi Nứa, Long Sơn',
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
        categoryLabel: `Ẩm thực đặc sản Long Sơn · ${note.tag || ''}`.trim(),
        address: 'Sông Chà Và – Long Sơn',
        shortDesc: note.detail || '',
        article: [note.detail].filter(Boolean),
        source: 'longSonStory',
      });
    }
  }

  const customsPillars = story.CUSTOMS_PILLARS || story.customsPillars || [];
  if (customsPillars.length) {
    blocks.push({
      id: 'story-customs-dao-ong-tran',
      name: 'Phong tục Đạo Ông Trần & Nhà Lớn Long Sơn',
      category: 'Văn hóa',
      categoryLabel: 'Phong tục tập quán · Di tích Nhà Lớn',
      address: 'Nhà Lớn Long Sơn, dưới chân Núi Nứa',
      shortDesc: story.HERITAGE_QUOTE || story.heritageQuote || '',
      highlights: customsPillars.map((p) => `${p.title}: ${p.detail}`),
      article: customsPillars.map((p) => `${p.title}: ${p.detail}`),
      tips: 'Nhà Lớn mở cửa tự do quanh năm, đi chân trần trong sân, đãi cơm chay miễn phí, không thương mại hóa.',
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
      categoryLabel: dossier.kicker || 'Hồ sơ Long Sơn',
      address: 'Xã đảo Long Sơn',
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

export function isInLongSonScope(question, matchedItems = []) {
  const q = normalize(question);
  if (!q) return false;
  if (ALLOWED_TOPICS.some((topic) => q.includes(topic))) return true;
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

const INTENT_GROUPS = [
  {
    words: ['am thuc', 'dac san', 'an gi', 'mon an', 'hai san', 'hau', 'ga nuong', 'com lam', 'ca bop', 'ca doi', 'so huyet', 'vem', 'quan an', 'nha hang'],
    categories: ['am thuc'],
  },
  {
    words: ['lich trinh', 'mot ngay', '1 ngay', 'di choi', 'ke hoach tham quan', 'goi y chuyen di'],
    categories: ['lich trinh', 'du lich'],
  },
  {
    words: ['nha lon', 'ong tran', 'phong tuc', 'van hoa', 'tam linh', 'le hoi', 'via', 'trung cuu', 'com chay', 'quan tai'],
    categories: ['van hoa', 'di tich'],
  },
  {
    words: ['lich su', 'khai hoang', 'hinh thanh', '1900', '1910', 'le van muu'],
    categories: ['lich su', 'di tich', 'ho so chuyen sau'],
  },
  {
    words: ['kinh te', 'ruong muoi', 'lam muoi', 'nuoi hau', 'hoa dau', 'lsp', 'sinh ke'],
    categories: ['kinh te'],
  },
  {
    words: ['duong di', 'di chuyen', 'bao lau', 'bao xa', 'ql51', 'cau cha va', 'dien tich', 'o dau'],
    categories: ['thong tin chung', 'check in', 'du lich'],
  },
];

export function findRelevant(question, knowledge = [], limit = 6) {
  const q = normalize(question);
  const terms = [...new Set(q.split(' ').filter((w) => w.length > 1 && !STOP_WORDS.has(w)))];

  const specificFoodTerms = ['bun bo', 'bun rieu', 'pho', 'hu tieu', 'com tam', 'banh mi', 'banh khot'];
  const requestedExternalDish = specificFoodTerms.find((w) => q.includes(w));
  const foodIntent =
    Boolean(requestedExternalDish) ||
    ['am thuc', 'dac san', 'mon an', 'an gi', 'quan an', 'nha hang', 'hai san'].some((w) => q.includes(w));

  const broadLongSonQuery =
    (q.includes('long son') || q.includes('dao')) &&
    (q.includes('gioi thieu') || q.includes('co gi') || q.includes('tham quan') || q.includes('trai nghiem'));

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
        if (
          group.words.some((w) => q.includes(w)) &&
          group.categories.some((c) => catNorm.includes(c))
        ) {
          score += 10;
        }
      }

      const nameWords = new Set(nameNorm.split(' '));
      const fullWords = new Set(fullText.split(' '));
      for (const term of terms) {
        if (nameWords.has(term)) score += 6;
        else if (fullWords.has(term)) score += 1.5;
      }

      if (q.includes('thoi diem') || q.includes('may gio') || q.includes('khi nao')) {
        if (item.bestTime) score += 3;
      }

      if (requestedExternalDish && !fullText.includes(requestedExternalDish)) {
        score = 0;
      } else if (foodIntent && !catNorm.includes('am thuc') && !nameNorm.includes('hau') && !nameNorm.includes('be')) {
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

export function shouldUseGoogleSearch(question, matches = []) {
  const q = normalize(question);
  if (matches.length === 0) return true;
  return EXTERNAL_INFO_TERMS.some((term) => q.includes(term));
}

export function formatContextItem(item) {
  return [
    `Tên: ${item.name || ''}`,
    item.categoryLabel ? `Chuyên mục: ${item.categoryLabel}` : '',
    item.address ? `Vị trí: ${item.address}` : '',
    item.shortDesc ? `Tóm tắt: ${item.shortDesc}` : '',
    item.bestTime ? `Thời điểm gợi ý: ${item.bestTime}` : '',
    item.highlights?.length ? `Điểm nổi bật: ${item.highlights.join(' | ')}` : '',
    item.article?.length ? `Nội dung: ${item.article.join(' ')}` : '',
    item.tips ? `Lưu ý: ${item.tips}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function formatOfflineReply(question, matches = []) {
  const q = normalize(question);
  if (['xin chao', 'chao', 'hello', 'hi'].some((g) => q === g || q.startsWith(`${g} `))) {
    return 'Chào bạn! Mình là Trợ lý du lịch xã đảo Long Sơn. Bạn muốn tìm hiểu về Nhà Lớn, làng bè hàu, lịch trình 1 ngày hay đặc sản trên đảo?';
  }
  if (!matches.length) {
    return 'Mình chưa tìm thấy thông tin khớp trực tiếp trong dữ liệu của website Long Sơn. Bạn thử hỏi về Nhà Lớn Long Sơn, làng bè hàu, cầu Chà Và, lịch trình 1 ngày hoặc các món đặc sản nhé.';
  }
  return matches
    .slice(0, 3)
    .map(({ item }) =>
      [
        `• ${item.name}`,
        item.shortDesc || (item.article || [])[0] || '',
        item.bestTime ? `Thời điểm gợi ý: ${item.bestTime}` : '',
        item.tips ? `Ghi chú: ${item.tips}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    )
    .join('\n\n');
}
