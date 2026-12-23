import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import App from './App.jsx';
import { I18nProvider } from './i18n/I18nContext';
import { applyDocumentLang, LANGS, persistLang, readInitialLang } from './i18n/lang';
import { captureReadingPosition } from './i18n/readingPosition';
import './styles/language-switch.css';

const VEIL_IN_MS = 210;
const VEIL_SAFETY_MS = 2200;

// Lớp ngoài cùng của trang: giữ ngôn ngữ đang chọn.
// Đổi ngôn ngữ = dựng lại toàn bộ App (key={lang}). Mọi ScrollTrigger, chữ tách từng từ,
// odometer... được tạo lại sạch với nội dung mới thay vì bám vào DOM cũ.
// Lần dựng lại không chạy preloader (skipIntro) và đưa người dùng về đúng đoạn đang đọc.
export default function LanguageRoot() {
  const [lang, setLangState] = useState(readInitialLang);
  const hasMountedRef = useRef(false);
  const restorePointRef = useRef(null);
  const veilRef = useRef(null);
  const switchingRef = useRef(false);
  const refocusRef = useRef(false);
  const timersRef = useRef([]);

  useLayoutEffect(() => {
    applyDocumentLang(lang);
  }, [lang]);

  useEffect(() => {
    hasMountedRef.current = true;
    const timers = timersRef.current;
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  const later = (fn, ms) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  const hideVeil = useCallback(() => {
    switchingRef.current = false;
    veilRef.current?.classList.remove('is-active');
  }, []);

  const changeLang = useCallback(
    (next) => {
      if (!LANGS.includes(next) || next === lang || switchingRef.current) return;
      switchingRef.current = true;

      const active = document.activeElement;
      refocusRef.current = Boolean(active?.closest?.('.ls-lang-switch--nav'));
      restorePointRef.current = captureReadingPosition();
      persistLang(next);

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduceMotion) {
        setLangState(next);
        return;
      }

      veilRef.current?.classList.add('is-active');
      later(() => setLangState(next), VEIL_IN_MS);
      // Cứu hộ: App mới không báo xong (lỗi giữa chừng) thì vẫn gỡ màn che.
      later(hideVeil, VEIL_IN_MS + VEIL_SAFETY_MS);
    },
    [lang, hideVeil]
  );

  const handleLangReady = useCallback(() => {
    window.requestAnimationFrame(() => {
      hideVeil();
      if (refocusRef.current) {
        refocusRef.current = false;
        document.querySelector('.ls-lang-switch--nav .ls-lang-btn.is-active')?.focus({ preventScroll: true });
      }
    });
  }, [hideVeil]);

  return (
    <I18nProvider lang={lang} setLang={changeLang}>
      <App
        key={lang}
        skipIntro={hasMountedRef.current}
        restorePointRef={restorePointRef}
        onLangReady={handleLangReady}
      />
      <div ref={veilRef} className="ls-lang-veil" aria-hidden="true" />
    </I18nProvider>
  );
}
