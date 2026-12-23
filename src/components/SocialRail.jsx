import { Fragment, memo } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import '../styles/social-rail.css';

// Nốt nhạc TikTok vẽ 3 lớp: xanh ngọc, hồng lệch nhau phía sau nét trắng.
const TIKTOK_STROKES = (
  <>
    <path d="M14 4v10.2a3.3 3.3 0 1 1-2.5-3.2" />
    <path d="M14 4c.4 2.3 2.1 4.1 4.5 4.4" />
  </>
);

// Icon theo `id` trong SOCIAL_LINKS (src/data/longSonStory.js).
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

const SocialRail = memo(function SocialRail({ links = [] }) {
  const { t } = useI18n();
  if (!links.length) return null;

  return (
    <aside className="ls-social-rail" aria-label={t('social.railLabel')}>
      {links.map((item) => (
        <Fragment key={item.id}>
          {item.id === 'survey' && <span className="ls-social-rail__sep" aria-hidden="true" />}
          <a
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`ls-social-rail__btn ls-social-rail__btn--${item.id}`}
            aria-label={t('social.newTab', { label: item.label })}
            data-label={item.label}
          >
            {ICONS[item.id] || (
              <span className="ls-social-rail__wordmark" aria-hidden="true">
                {item.label.slice(0, 1)}
              </span>
            )}
          </a>
        </Fragment>
      ))}
    </aside>
  );
});

export default SocialRail;
