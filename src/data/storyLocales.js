// Gom nội dung trang theo ngôn ngữ. Dùng chung cho trình duyệt (storyApi.js)
// và server chat (api/chat.js), nên file này không được dùng import.meta.env hay API trình duyệt.
import * as VI from './longSonStory.js';
import * as EN from './longSonStory.en.js';
import { overlay } from '../shared/overlay.js';

const TRANSLATIONS = { en: EN };

const STORY_KEYS = {
  navChapters: 'NAV_CHAPTERS',
  brand: 'SITE_BRAND',
  socialLinks: 'SOCIAL_LINKS',
  hero: 'HERO_DATA',
  generalInfo: 'GENERAL_INFO_DATA',
  tourismSection: 'TOURISM_SECTION',
  tourismMetrics: 'TOURISM_METRICS',
  tourismTriptych: 'TOURISM_TRIPTYCH',
  dayItinerary: 'DAY_ITINERARY',
  culinaryShowcase: 'CULINARY_SHOWCASE',
  customsSection: 'CUSTOMS_SECTION',
  heritageQuote: 'HERITAGE_QUOTE',
  customsPillars: 'CUSTOMS_PILLARS',
  customsRitual: 'CUSTOMS_RITUAL',
  siteFooter: 'SITE_FOOTER',
  chapterDossiers: 'CHAPTER_DOSSIERS',
};

const cache = new Map();

export function getLocalizedStory(lang = 'vi') {
  const key = TRANSLATIONS[lang] ? lang : 'vi';
  if (cache.has(key)) return cache.get(key);

  const patch = TRANSLATIONS[key];
  const story = {};
  for (const [field, exportName] of Object.entries(STORY_KEYS)) {
    story[field] = patch ? overlay(VI[exportName], patch[exportName]) : VI[exportName];
  }
  cache.set(key, story);
  return story;
}
