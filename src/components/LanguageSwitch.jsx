import { useId } from 'react';
import { useI18n } from '../i18n/I18nContext';
import '../styles/language-switch.css';

// Cờ vẽ bằng SVG: emoji cờ (🇻🇳 🇬🇧) không hiện trên Chrome/Edge chạy Windows, chỉ ra chữ "VN" "GB".
function FlagVN() {
  return (
    <svg className="ls-lang-flag" viewBox="0 0 30 20" aria-hidden="true" focusable="false">
      <rect width="30" height="20" fill="#DA251D" />
      <polygon
        fill="#FFFF00"
        points="15,4 16.347,8.146 20.706,8.146 17.18,10.708 18.527,14.854 15,12.292 11.473,14.854 12.82,10.708 9.294,8.146 13.653,8.146"
      />
    </svg>
  );
}

function FlagUK() {
  const uid = useId().replace(/:/g, '');
  const frameId = `ls-uk-frame-${uid}`;
  const diagId = `ls-uk-diag-${uid}`;
  return (
    <svg className="ls-lang-flag" viewBox="0 0 60 40" aria-hidden="true" focusable="false">
      <clipPath id={frameId}>
        <rect width="60" height="40" />
      </clipPath>
      {/* Sọc đỏ chéo lệch tâm (counterchange) như cờ thật: chỉ hiện nửa sọc theo chiều kim đồng hồ. */}
      <clipPath id={diagId}>
        <path d="M30,20 h30 v20 z v20 h-30 z h-30 v-20 z v-20 h30 z" />
      </clipPath>
      <g clipPath={`url(#${frameId})`}>
        <rect width="60" height="40" fill="#012169" />
        <path d="M0,0 L60,40 M60,0 L0,40" stroke="#FFFFFF" strokeWidth="8" />
        <path d="M0,0 L60,40 M60,0 L0,40" clipPath={`url(#${diagId})`} stroke="#C8102E" strokeWidth="5" />
        <path d="M30,0 v40 M0,20 h60" stroke="#FFFFFF" strokeWidth="12" />
        <path d="M30,0 v40 M0,20 h60" stroke="#C8102E" strokeWidth="7" />
      </g>
    </svg>
  );
}

const OPTIONS = [
  { code: 'vi', short: 'VI', native: 'Tiếng Việt', Flag: FlagVN },
  { code: 'en', short: 'EN', native: 'English', Flag: FlagUK },
];

export default function LanguageSwitch({ variant = 'nav', tabIndex }) {
  const { lang, setLang, t } = useI18n();

  return (
    <div
      className={`ls-lang-switch ls-lang-switch--${variant}`}
      role="group"
      aria-label={t('lang.group')}
      data-variant={variant}
    >
      {OPTIONS.map(({ code, short, native, Flag }) => {
        const isActive = code === lang;
        return (
          <button
            key={code}
            type="button"
            lang={code}
            className={`ls-lang-btn ${isActive ? 'is-active' : ''}`}
            aria-pressed={isActive}
            aria-label={native}
            title={isActive ? native : t(`lang.switchTo.${code}`)}
            tabIndex={tabIndex}
            onClick={() => {
              if (!isActive) setLang(code);
            }}
          >
            <Flag />
            <span className="ls-lang-code" aria-hidden="true">
              {short}
            </span>
          </button>
        );
      })}
    </div>
  );
}
