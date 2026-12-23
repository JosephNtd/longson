import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getLocalizedStory } from '../src/data/storyLocales.js';
import { localizeWaypoints } from '../src/shared/waypointLocale.js';
import {
  buildLongSonKnowledge,
  findRelevant,
  formatContextItem,
  formatOfflineReply,
  getOutOfScopeReply,
  isInLongSonScope,
  shouldUseGoogleSearch,
} from '../src/shared/chatbotCore.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WAYPOINTS_FILE = path.resolve(HERE, '../public/long-son-map/waypoints.json');
const requestsByIp = new Map();

// Kiến thức cache theo ngôn ngữ (trong bộ nhớ: sửa data thì phải khởi động lại server).
const knowledgeByLang = new Map();
let cachedWaypoints = null;

const normalizeLang = (lang) => (lang === 'en' ? 'en' : 'vi');

function readWaypoints() {
  if (cachedWaypoints) return cachedWaypoints;
  let waypoints = [];
  try {
    const raw = fs.readFileSync(WAYPOINTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) waypoints = parsed;
  } catch (error) {
    console.warn('[api/chat] Unable to read waypoints.json:', error.message);
  }
  cachedWaypoints = waypoints;
  return cachedWaypoints;
}

function getServerKnowledge(lang = 'vi') {
  if (knowledgeByLang.has(lang)) return knowledgeByLang.get(lang);
  const knowledge = buildLongSonKnowledge(
    getLocalizedStory(lang),
    localizeWaypoints(readWaypoints(), lang),
    lang
  );
  knowledgeByLang.set(lang, knowledge);
  return knowledge;
}

const SERVER_MESSAGES = {
  vi: {
    tooFast: 'Bạn gửi câu hỏi hơi nhanh. Vui lòng thử lại sau một phút.',
    empty: 'Vui lòng nhập câu hỏi.',
  },
  en: {
    tooFast: 'You are sending questions a little too quickly. Please try again in a minute.',
    empty: 'Please enter a question.',
  },
};

// Lời dặn hệ thống cho Gemini. Bản tiếng Anh nhắc kỹ cách gọi tên riêng và thuật ngữ văn hoá
// (khớp với quy ước dịch trong src/data/longSonStory.en.js) để tránh hiểu sai bản sắc địa phương.
const SYSTEM_PROMPTS = {
  vi: [
    'Bạn là Trợ lý du lịch của website xã đảo Long Sơn (TP. Hồ Chí Minh mở rộng).',
    'Bạn ĐƯỢC PHÉP kết hợp 3 nguồn:',
    '1) DỮ LIỆU WEBSITE (từ longSonStory & bản đồ 3D Long Sơn): ưu tiên nguồn này khi nói về địa điểm, lịch sử, văn hóa, ẩm thực và lịch trình trên đảo.',
    '2) KẾT QUẢ GOOGLE SEARCH: dùng khi dữ liệu website thiếu, đặc biệt với quán ăn cụ thể, giá vé, giờ mở cửa hiện hành, thời tiết hoặc thông tin mới.',
    '3) KIẾN THỨC NỀN: có thể giải thích kiến thức du lịch phổ thông nhưng không giả vờ là dữ liệu website.',
    '',
    'Quy tắc bắt buộc:',
    '- Trả lời đúng trọng tâm, ngắn gọn, tự nhiên bằng tiếng Việt, có thể dùng gạch đầu dòng.',
    '- Không tự bịa tên quán, địa chỉ, số điện thoại, giá cả hay giờ mở cửa nếu không có trong dữ liệu website hoặc Google Search.',
    '- Chỉ trả lời trong phạm vi du lịch, tham quan, địa điểm, văn hóa, lịch sử, ẩm thực và trải nghiệm xã đảo Long Sơn. Ngoài phạm vi thì từ chối lịch sự.',
  ],
  en: [
    'You are the travel assistant of the website about Long Sơn island commune (Ho Chi Minh City, Vietnam).',
    'You MAY combine 3 sources:',
    '1) WEBSITE DATA (from longSonStory and the Long Sơn 3D map, given to you in English translation): prefer this source for places, history, culture, food and itineraries on the island.',
    '2) GOOGLE SEARCH RESULTS: use them when the website data is missing, especially for specific restaurants, ticket prices, current opening hours, the weather or recent information.',
    '3) BACKGROUND KNOWLEDGE: you may explain general travel knowledge, but never present it as website data.',
    '',
    'Mandatory rules:',
    '- Answer in English: focused, concise and natural; bullet points are fine.',
    '- Keep Vietnamese proper names with their diacritics: Long Sơn, Gò Găng, Nhà Lớn, Núi Nứa (Nứa Mountain), Chà Và, Gành Rái, Ông Trần, Lê Văn Mưu.',
    '- Say "the Ông Trần faith" for Đạo Ông Trần; never call it a sect or a cult.',
    '- Nhà Lớn may be glossed once as the "Great House": the wooden complex of the Ông Trần faith. The "Nhà Thờ" inside Nhà Lớn is a worship hall, not a Christian church.',
    '- Keep these cultural terms with a short gloss: áo bà ba (traditional loose blouse), bao quan (the one shared bamboo casing used at funerals), Vía Ông Trần (Ông Trần’s feast day, the 20th day of the 2nd lunar month), Trùng Cửu (the Double Ninth festival, the 9th day of the 9th lunar month).',
    '- Give lunar-calendar dates as "the Nth day of the Nth lunar month"; do not convert them to Gregorian dates.',
    '- Call Biển Đông "the East Sea".',
    '- Do not invent restaurant names, addresses, phone numbers, prices or opening hours that are not in the website data or the Google Search results.',
    '- Only answer within the scope of travel, sightseeing, places, culture, history, food and experiences in Long Sơn island commune. Politely decline anything outside that scope.',
  ],
};

const QUESTION_TEMPLATES = {
  vi: {
    question: 'CÂU HỎI',
    data: 'DỮ LIỆU WEBSITE LONG SƠN',
    noMatch: 'Không tìm thấy mục khớp trực tiếp.',
    hint: 'Ưu tiên dữ liệu website; nếu thiếu và Google Search đang bật, hãy tra cứu thêm và ghi rõ nguồn.',
  },
  en: {
    question: 'QUESTION',
    data: 'LONG SƠN WEBSITE DATA',
    noMatch: 'No directly matching entry was found.',
    hint: 'Prefer the website data; if it is missing and Google Search is on, look it up and state the source clearly.',
  },
};

function allowRequest(ip) {
  const now = Date.now();
  const recent = (requestsByIp.get(ip) || []).filter((t) => now - t < 60_000);
  if (recent.length >= 20) return false;
  recent.push(now);
  requestsByIp.set(ip, recent);
  return true;
}

async function askGemini({ question, context, history = [], useGoogleSearch = false, lang = 'vi' }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const systemText = (SYSTEM_PROMPTS[lang] || SYSTEM_PROMPTS.vi).join('\n');
  const Q = QUESTION_TEMPLATES[lang] || QUESTION_TEMPLATES.vi;

  const contents = [
    ...history
      .filter((item) => item && ['user', 'assistant'].includes(item.role))
      .slice(-6)
      .map((item) => ({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(item.content || '').slice(0, 1200) }],
      })),
    {
      role: 'user',
      parts: [
        {
          text: `${Q.question}: ${question}\n\n${Q.data}:\n${context || Q.noMatch}\n\n${Q.hint}`,
        },
      ],
    },
  ];

  const requestBody = {
    systemInstruction: { parts: [{ text: systemText }] },
    contents,
    generationConfig: {
      temperature: useGoogleSearch ? 0.65 : 0.3,
      maxOutputTokens: 900,
    },
  };
  if (useGoogleSearch) {
    requestBody.tools = [{ googleSearch: {} }];
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(25_000),
    }
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Gemini HTTP ${response.status}: ${detail.slice(0, 300)}`);
  }

  const data = await response.json();
  const candidate = data.candidates?.[0];
  const answer = candidate?.content?.parts?.map((p) => p.text || '').join('').trim() || null;
  const metadata = candidate?.groundingMetadata || candidate?.grounding_metadata || {};
  const chunks = metadata.groundingChunks || metadata.grounding_chunks || [];
  const sources = chunks
    .map((chunk) => {
      const web = chunk.web || chunk.retrievedContext || {};
      return web.uri ? { title: web.title || web.uri, url: web.uri } : null;
    })
    .filter(Boolean);

  return {
    answer,
    sources: [...new Map(sources.map((s) => [s.url, s])).values()],
  };
}

/**
 * Shared request handler used by both Vercel Serverless (`default export`)
 * and Vite local dev middleware (`vite.config.js`).
 */
export async function handleChatPayload({ message, history = [], ip = 'local', lang = 'vi' }) {
  const L = normalizeLang(lang);
  const M = SERVER_MESSAGES[L];
  if (!allowRequest(ip)) {
    return {
      status: 429,
      body: { message: M.tooFast },
    };
  }

  const question = String(message || '').trim().slice(0, 1200);
  if (!question) {
    return { status: 400, body: { message: M.empty } };
  }

  const knowledge = getServerKnowledge(L);
  const matches = findRelevant(question, knowledge, 6, L);
  const matchedItems = matches.map(({ item }) => item);

  // When Gemini API is configured, let Gemini's systemInstruction handle scope & typos naturally.
  // Only apply strict keyword guardrail when running without Gemini (offline mode).
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
  if (!hasGeminiKey && !isInLongSonScope(question, matchedItems, L)) {
    return {
      status: 200,
      body: { mode: 'guardrail', reply: getOutOfScopeReply(L), sources: [] },
    };
  }

  const context = matches.map(({ item }) => formatContextItem(item, L)).join('\n\n---\n\n');
  const useGoogleSearch = shouldUseGoogleSearch(question, matches, L);

  try {
    let result = null;
    let usedSearch = false;

    if (useGoogleSearch) {
      try {
        result = await askGemini({ question, context, history, useGoogleSearch: true, lang: L });
        usedSearch = true;
      } catch (searchError) {
        console.warn('[api/chat] Google Search grounding unavailable, retrying standard Gemini:', searchError.message);
        result = await askGemini({ question, context, history, useGoogleSearch: false, lang: L });
      }
    } else {
      result = await askGemini({ question, context, history, useGoogleSearch: false, lang: L });
    }

    if (result?.answer) {
      return {
        status: 200,
        body: {
          mode: usedSearch ? 'gemini-search' : 'gemini',
          reply: result.answer,
          sources: result.sources || [],
        },
      };
    }
  } catch (error) {
    console.warn('[api/chat] Gemini fallback to offline:', error.message);
  }

  return {
    status: 200,
    body: {
      mode: 'offline',
      reply: formatOfflineReply(question, matches, L),
      sources: [],
    },
  };
}

export function getChatStatus() {
  return {
    aiEnabled: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
  };
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    res.status(200).json(getChatStatus());
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ message: 'Method Not Allowed' });
    return;
  }

  const ip =
    req.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    'unknown';

  const result = await handleChatPayload({
    message: req.body?.message,
    history: Array.isArray(req.body?.history) ? req.body.history : [],
    ip,
    lang: req.body?.lang,
  });

  res.status(result.status).json(result.body);
}
