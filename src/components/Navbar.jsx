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
