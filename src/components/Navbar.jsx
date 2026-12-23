import { memo, useEffect, useState } from 'react';
import LanguageSwitch from './LanguageSwitch';
import { useI18n } from '../i18n/I18nContext';

const Navbar = memo(function Navbar({
  navBrandRef,
  brand,
  navChapters,
  isNavLight,
  isScrolled,
  showNavBrand,
  activeNavId,
  onNavigate,
  onOpenMap,
}) {
  const { t } = useI18n();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isMobileMenuOpen]);

  const handleMobileNav = (id) => {
    setIsMobileMenuOpen(false);
    onNavigate(id);
  };

  const handleMobileMap = () => {
    setIsMobileMenuOpen(false);
    onOpenMap();
  };

  const orgLogos = brand?.orgLogos || [];

  return (
    <>
      <header
        className={`editorial-nav ${isNavLight ? 'is-light' : ''} ${isScrolled ? 'is-scrolled' : ''} ${isMobileMenuOpen ? 'is-menu-open' : ''}`}
      >
        <div className="editorial-nav__identity">
          {orgLogos.length > 0 && (
            <span className="editorial-nav__orgs">
              {orgLogos.map((logo) => (
                <img
                  key={logo.id}
                  className="editorial-nav__org-logo"
                  src={logo.src}
                  alt={logo.alt}
                  width={logo.width}
                  height={logo.height}
                  decoding="async"
                />
              ))}
            </span>
          )}

          <button
            ref={navBrandRef}
            type="button"
            className={`editorial-nav__brand ${showNavBrand ? 'is-visible' : ''}`}
            onClick={() => handleMobileNav('top')}
            aria-hidden={!showNavBrand}
            tabIndex={showNavBrand ? 0 : -1}
          >
            <svg
              className="brand-mark"
              viewBox="28 26 184 136"
              fill="none"
              aria-hidden="true"
            >
              <path
                className="brand-mark__roof"
                d="M 98 29.5 C 100.5 32.5, 103.5 33, 107 33 L 133 33 C 136.5 33, 139.5 32.5, 142 29.5 L 143 33.8 C 140 36.2, 136.5 36.8, 132.5 36.8 L 107.5 36.8 C 103.5 36.8, 100 36.2, 97 33.8 Z"
              />
              <path
                className="brand-mark__roof"
                d="M 103 41 L 137 41 C 146 53.5, 165 68, 186 73 C 190 70, 193.5 68.5, 196.5 70 C 194.2 72.2, 194.8 74.8, 198 75.5 C 201 76, 204.5 75, 208 72.5 C 204.5 77.2, 200.5 80, 196 80.5 C 182 81.2, 158 70.5, 135 52.5 Q 133 51, 130 51 L 110 51 Q 107 51, 105 52.5 C 82 70.5, 58 81.2, 44 80.5 C 39.5 80, 35.5 77.2, 32 72.5 C 35.5 75, 39 76, 42 75.5 C 45.2 74.8, 45.8 72.2, 43.5 70 C 46.5 68.5, 50 70, 54 73 C 75 68, 94 53.5, 103 41 Z"
              />
              <path
                className="brand-mark__roof"
                d="M 200.5 72 C 203.2 66.4, 202.2 61.4, 197.4 58.6 C 193.6 56.2, 190.8 52.8, 188.2 46.8 C 188.2 51.4, 189.6 54.6, 191.6 56.4 C 188.8 56.8, 185.6 56.8, 182.8 55.6 C 185.8 58.6, 190.2 59.6, 195.0 61.4 C 199.0 63.4, 200.6 67.4, 200.5 72 Z"
              />
              <path
                className="brand-mark__roof"
                d="M 39.5 72 C 36.8 66.4, 37.8 61.4, 42.6 58.6 C 46.4 56.2, 49.2 52.8, 51.8 46.8 C 51.8 51.4, 50.4 54.6, 48.4 56.4 C 51.2 56.8, 54.4 56.8, 57.2 55.6 C 54.2 58.6, 49.8 59.6, 45.0 61.4 C 41.0 63.4, 39.4 67.4, 39.5 72 Z"
              />
              <g className="brand-mark__stalks">
                <path d="M 79.8 83 L 90.2 77.5 Q 89.0 93, 90.6 109 Q 85 111.2, 79.4 109 Q 81.0 96, 79.8 83 Z" />
                <path d="M 79.4 110.7 Q 85 112.9, 90.6 110.7 Q 89.3 125, 90.3 139 L 79.7 139 Q 80.7 125, 79.4 110.7 Z" />
                <path d="M 114.2 62.5 L 125.8 64.5 Q 124.6 76.5, 126.2 89 Q 120 91.4, 113.8 89 Q 115.4 75.5, 114.2 62.5 Z" />
                <path d="M 113.8 90.8 Q 120 93.2, 126.2 90.8 Q 124.7 103.4, 126.2 116 Q 120 118.4, 113.8 116 Q 115.3 103.4, 113.8 90.8 Z" />
                <path d="M 113.8 117.8 Q 120 120.2, 126.2 117.8 Q 124.8 132, 125.8 146 L 114.2 146 Q 115.2 132, 113.8 117.8 Z" />
                <path d="M 149.8 77.5 L 160.2 83 Q 159.0 98, 160.6 113 Q 155 115.2, 149.4 113 Q 151.0 95, 149.8 77.5 Z" />
                <path d="M 149.4 114.8 Q 155 117.0, 160.6 114.8 Q 159.2 132, 160.3 149.5 L 149.7 149.5 Q 150.8 132, 149.4 114.8 Z" />
              </g>
              <path
                className="brand-mark__wave"
                d="M 54 147.5 C 69 134, 88 132.5, 114 140.5 C 138 148, 154 152, 186 137.5 C 164 158.5, 138 160.5, 111 150 C 88 141.5, 70 142, 54 147.5 Z"
              />
            </svg>
            <span className="editorial-nav__brand-text">
              <span className="editorial-nav__brand-name">{brand?.name || 'Long Sơn'}</span>
              {brand?.slogan && (
                <span className="editorial-nav__brand-slogan">{brand.slogan}</span>
              )}
            </span>
          </button>
        </div>

        <nav className="editorial-nav__links" aria-label={t('nav.mainLabel')}>
          {navChapters.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link-btn ${activeNavId === item.id ? 'is-active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            className="nav-link-btn nav-link-btn--test"
            onClick={onOpenMap}
          >
            {t('nav.map')}
          </button>
          <LanguageSwitch variant="nav" />
        </nav>

        <div className="editorial-nav__mobile-actions">
          <button
            type="button"
            className="editorial-nav__mobile-map"
            onClick={handleMobileMap}
          >
            {t('nav.map')}
          </button>
          <button
            type="button"
            className={`editorial-nav__menu-btn ${isMobileMenuOpen ? 'is-open' : ''}`}
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-label={isMobileMenuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
          >
            <span className="editorial-nav__menu-line" aria-hidden="true" />
            <span className="editorial-nav__menu-line" aria-hidden="true" />
          </button>
        </div>
      </header>

      {isMobileMenuOpen && (
        <div
          className="editorial-nav__mobile-backdrop"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <nav
        className={`editorial-nav__mobile-sheet ${isMobileMenuOpen ? 'is-open' : ''}`}
        aria-label={t('nav.sheetLabel')}
        aria-hidden={!isMobileMenuOpen}
      >
        <div className="editorial-nav__mobile-list">
          {navChapters.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className={`editorial-nav__mobile-item ${activeNavId === item.id ? 'is-active' : ''}`}
              onClick={() => handleMobileNav(item.id)}
              tabIndex={isMobileMenuOpen ? 0 : -1}
            >
              <span className="editorial-nav__mobile-num">0{idx + 1}</span>
              <span className="editorial-nav__mobile-label">{item.label}</span>
              <span className="editorial-nav__mobile-dot" aria-hidden="true" />
            </button>
          ))}
        </div>
        <div className="ls-lang-row">
          <span className="ls-lang-row__label" aria-hidden="true">
            {t('lang.group')}
          </span>
          <LanguageSwitch variant="sheet" tabIndex={isMobileMenuOpen ? 0 : -1} />
        </div>
      </nav>
    </>
  );
});

export default Navbar;
