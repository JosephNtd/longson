import { useEffect, useRef } from 'react';
import { useI18n } from '../i18n/I18nContext';

export default function ChapterDrawer({ dossier, onClose }) {
  const { t } = useI18n();
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!dossier) return;
    closeBtnRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dossier, onClose]);

  if (!dossier) return null;

  return (
    <div
      className="dossier-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chapter-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="dossier-drawer-panel">
        <header className="dossier-drawer-head">
          <span className="dossier-drawer-kicker">{dossier.kicker}</span>
          <button
            ref={closeBtnRef}
            type="button"
            className="dossier-drawer-close"
            onClick={onClose}
            aria-label={t('drawer.closeLabel')}
          >
            {t('drawer.close')}
          </button>
        </header>

        <div className="dossier-drawer-scroll" data-lenis-prevent>
          <h2 id="chapter-drawer-title" className="dossier-drawer-title">
            {dossier.title}
          </h2>

          <figure className="dossier-drawer-hero">
            <img src={dossier.heroImage} alt={dossier.title} />
          </figure>

          <p className="dossier-drawer-lead">{dossier.lead}</p>

          <dl className="dossier-drawer-facts">
            {dossier.facts.map((fact) => (
              <div key={fact.label} className="dossier-drawer-fact">
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>

          <div className="dossier-drawer-sections">
            {dossier.sections.map((sec) => (
              <section key={sec.heading} className="dossier-drawer-sec">
                <h3>{sec.heading}</h3>
                <p>{sec.text}</p>
              </section>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
