import { Fragment, memo, useEffect, useRef, useState } from 'react';
import { ClipboardCheck, Share2, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import '../styles/social-rail.css';

// Nốt nhạc TikTok vẽ 3 lớp: xanh ngọc, hồng lệch nhau phía sau nét trắng.
const TIKTOK_STROKES = (
  <>
    <path d="M14 4v10.2a3.3 3.3 0 1 1-2.5-3.2" />
    <path d="M14 4c.4 2.3 2.1 4.1 4.5 4.4" />
  </>
);

// Icon theo `id` trong socialLinks (src/content/story.vi.json).
const ICONS = {
  facebook: (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        fill="currentColor"
        d="M14.5 8H17V4.5h-2.5C11.9 4.5 10 6.4 10 9v2H7.5v3.5H10V20h3.6v-5.5h2.9l.5-3.5h-3.4V9.2c0-.7.4-1.2 1-1.2Z"
      />
    </svg>
  ),
  tiktok: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
      <g strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" transform="translate(-1 1.2)">
        <g stroke="#25F4EE" transform="translate(-0.75 -0.6)">{TIKTOK_STROKES}</g>
        <g stroke="#FE2C55" transform="translate(0.75 0.6)">{TIKTOK_STROKES}</g>
        <g stroke="currentColor">{TIKTOK_STROKES}</g>
      </g>
    </svg>
  ),
  zalo: (
    <span className="ls-social-rail__wordmark" aria-hidden="true">
      Zalo
    </span>
  ),
  survey: <ClipboardCheck size={21} strokeWidth={2} aria-hidden="true" />,
};

const LIST_ID = 'ls-social-links';
const CLOSE_SCROLL_PX = 28;

// Desktop: thanh dọc luôn hiện đủ các nút.
// Điện thoại, tablet (<960px): thanh cũ che chữ ở gần như mọi chương nên gom lại còn một nút tròn.
// Chạm vào thì các nút bung lên kèm tên; chạm ra ngoài, cuộn tiếp, Esc hoặc Tab ra khỏi cụm thì gom lại.
// CSS quyết định kiểu nào đang dùng, nên is-open không ảnh hưởng gì trên desktop.
// Kênh nào để trống link (chưa có trang thật) thì không hiện nút.
const SocialRail = memo(function SocialRail({ links: allLinks = [] }) {
  const links = allLinks.filter((item) => item.href);
  const { t } = useI18n();
  const rootRef = useRef(null);
  const toggleRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const startY = window.scrollY;
    const closeIfOutside = (e) => {
      if (!rootRef.current?.contains(e.target)) setIsOpen(false);
    };
    const onScroll = () => {
      if (Math.abs(window.scrollY - startY) > CLOSE_SCROLL_PX) setIsOpen(false);
    };
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setIsOpen(false);
      toggleRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener('pointerdown', closeIfOutside);
    document.addEventListener('focusin', closeIfOutside);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', closeIfOutside);
      document.removeEventListener('focusin', closeIfOutside);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  if (!links.length) return null;

  return (
    <aside
      ref={rootRef}
      className={`ls-social-rail ${isOpen ? 'is-open' : ''}`}
      aria-label={t('social.railLabel')}
    >
      <button
        ref={toggleRef}
        type="button"
        className="ls-social-rail__toggle"
        aria-expanded={isOpen}
        aria-controls={LIST_ID}
        aria-label={t(isOpen ? 'social.close' : 'social.open')}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <Share2 className="ls-social-rail__icon-open" size={19} strokeWidth={2} aria-hidden="true" />
        <X className="ls-social-rail__icon-close" size={20} strokeWidth={2} aria-hidden="true" />
      </button>

      <div id={LIST_ID} className="ls-social-rail__list">
        {links.map((item, idx) => (
          <Fragment key={item.id}>
            {item.id === 'survey' && <span className="ls-social-rail__sep" aria-hidden="true" />}
            <a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`ls-social-rail__btn ls-social-rail__btn--${item.id}`}
              style={{ '--rail-order': links.length - 1 - idx }}
              aria-label={t('social.newTab', { label: item.label })}
              data-label={item.label}
              data-words={item.label}
              onClick={() => setIsOpen(false)}
            >
              {ICONS[item.id] || (
                <span className="ls-social-rail__wordmark" aria-hidden="true">
                  {item.label.slice(0, 1)}
                </span>
              )}
            </a>
          </Fragment>
        ))}
      </div>
    </aside>
  );
});

export default SocialRail;
