import {
  CHAPTER_DOSSIERS,
  CULINARY_SHOWCASE,
  CUSTOMS_PILLARS,
  CUSTOMS_SECTION,
  DAY_ITINERARY,
  ECONOMY_CHAPTERS,
  ECONOMY_SECTION,
  GENERAL_INFO_DATA,
  HERITAGE_QUOTE,
  HERO_DATA,
  NAV_CHAPTERS,
  SITE_FOOTER,
  TOURISM_METRICS,
  TOURISM_SECTION,
  TOURISM_TRIPTYCH,
} from '../data/longSonStory';

export function getInitialStoryData() {
  return {
    source: 'local-fallback',
    navChapters: NAV_CHAPTERS,
    hero: HERO_DATA,
    generalInfo: GENERAL_INFO_DATA,
    economySection: ECONOMY_SECTION,
    economyChapters: ECONOMY_CHAPTERS,
    tourismSection: TOURISM_SECTION,
    tourismMetrics: TOURISM_METRICS,
    tourismTriptych: TOURISM_TRIPTYCH,
    dayItinerary: DAY_ITINERARY,
    culinaryShowcase: CULINARY_SHOWCASE,
    customsSection: CUSTOMS_SECTION,
    heritageQuote: HERITAGE_QUOTE,
    customsPillars: CUSTOMS_PILLARS,
    siteFooter: SITE_FOOTER,
    chapterDossiers: CHAPTER_DOSSIERS,
  };
}

export async function fetchLongSonStory(signal) {
  if (import.meta.env.VITE_USE_STORY_API !== 'true') {
    return getInitialStoryData();
  }

  const res = await fetch('/api/long-son', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!res.ok) {
    throw new Error(`API /api/long-son failed (${res.status})`);
  }

  const data = await res.json();
  return {
    ...getInitialStoryData(),
    ...data,
    source: 'api',
  };
}
