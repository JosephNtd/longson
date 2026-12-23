// Ngôn ngữ của trang: mặc định tiếng Việt, người dùng tự chọn tiếng Anh bằng nút cờ.
// Thứ tự ưu tiên khi mở trang: ?lang=en trên URL → lựa chọn đã lưu → tiếng Việt.
// Không tự đoán theo ngôn ngữ trình duyệt (chủ repo chốt ngày 23/12/2026).
export const LANGS = ['vi', 'en'];
export const DEFAULT_LANG = 'vi';

const STORAGE_KEY = 'ls_lang';

const DOCUMENT_TITLES = {
  vi: 'Xã đảo Long Sơn',
  en: 'Long Sơn Island Commune',
};

export function normalizeLang(value) {
  const code = String(value || '').trim().toLowerCase().slice(0, 2);
  return LANGS.includes(code) ? code : null;
}

export function readInitialLang() {
  if (typeof window === 'undefined') return DEFAULT_LANG;
  try {
    const fromUrl = normalizeLang(new URLSearchParams(window.location.search).get('lang'));
    if (fromUrl) return fromUrl;
  } catch {
  }
  try {
    const saved = normalizeLang(window.localStorage.getItem(STORAGE_KEY));
    if (saved) return saved;
  } catch {
  }
  return DEFAULT_LANG;
}

// Lưu lựa chọn và đồng bộ URL: tiếng Anh có ?lang=en để gửi link cho khách nước ngoài,
// tiếng Việt (mặc định) thì bỏ tham số cho URL gọn.
export function persistLang(lang) {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
  }
  try {
    const url = new URL(window.location.href);
    if (lang === DEFAULT_LANG) url.searchParams.delete('lang');
    else url.searchParams.set('lang', lang);
    window.history.replaceState(window.history.state, '', url);
  } catch {
  }
}

export function applyDocumentLang(lang) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.title = DOCUMENT_TITLES[lang] || DOCUMENT_TITLES[DEFAULT_LANG];
}
