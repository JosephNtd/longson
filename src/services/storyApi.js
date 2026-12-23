import { getLocalizedStory } from '../data/storyLocales';

export function getInitialStoryData(lang = 'vi') {
  return {
    source: 'local-fallback',
    lang,
    ...getLocalizedStory(lang),
  };
}

export async function fetchLongSonStory(signal, lang = 'vi') {
  if (import.meta.env.VITE_USE_STORY_API !== 'true') {
    return getInitialStoryData(lang);
  }

  const res = await fetch(`/api/long-son?lang=${encodeURIComponent(lang)}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!res.ok) {
    throw new Error(`API /api/long-son failed (${res.status})`);
  }

  const data = await res.json();
  return {
    ...getInitialStoryData(lang),
    ...data,
    source: 'api',
  };
}
