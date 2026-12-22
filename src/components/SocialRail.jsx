import { memo } from 'react';
import '../styles/social-rail.css';

const SOCIAL_LINKS = [
  {
    id: 'zalo',
    label: 'Zalo',
    href: 'https://zalo.me/',
    icon: (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
        <path
          d="M12 3.5c-4.97 0-9 3.58-9 8 0 2.02.84 3.87 2.23 5.27L4.4 20.5l4.02-1.45A9.9 9.9 0 0 0 12 19.5c4.97 0 9-3.58 9-8s-4.03-8-9-8Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M9 9.6h5.4l-5.4 5.2h5.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    href: 'https://www.tiktok.com/',
    icon: (
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
        <path
          d="M14 4v10.2a3.3 3.3 0 1 1-2.5-3.2"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14 4c.4 2.3 2.1 4.1 4.5 4.4"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: 'facebook',
    label: 'Facebook',
    href: 'https://www.facebook.com/',
    icon: (
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
        <path
          d="M14.5 8H17V4.5h-2.5C11.9 4.5 10 6.4 10 9v2H7.5v3.5H10V20h3.6v-5.5h2.9l.5-3.5h-3.4V9.2c0-.7.4-1.2 1-1.2Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

const SocialRail = memo(function SocialRail() {
  return (
    <aside className="ls-social-rail" aria-label="Mạng xã hội Long Sơn">
      {SOCIAL_LINKS.map((item) => (
        <a
          key={item.id}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          className="ls-social-rail__btn"
          aria-label={item.label}
          data-label={item.label}
        >
          {item.icon}
        </a>
      ))}
    </aside>
  );
});

export default SocialRail;
