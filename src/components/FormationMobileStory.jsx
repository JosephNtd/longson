import { memo } from 'react';
import '../styles/formation-diorama.css';

const FormationMobileStory = memo(function FormationMobileStory({
  diorama,
  showHeader = true,
  className = '',
}) {
  const beats = diorama?.beats || [];
  if (!diorama || beats.length === 0) return null;

  return (
    <div className={`fd-mobile-list ${className}`.trim()}>
      {showHeader && (
        <header className="fd-mobile-head">
          {diorama.kicker && <span className="chapter-time">{diorama.kicker}</span>}
          {diorama.title && <h2 className="fd-title">{diorama.title}</h2>}
        </header>
      )}

      <div className="fd-mobile-items">
        {beats.map((beat) => (
          <article key={beat.id} className="fd-mobile-card">
            <div className="fd-caption-meta">
              <span>{beat.era}</span>
            </div>
            <h3 className="fd-caption-title">{beat.title}</h3>
            {beat.image && (
              <img src={beat.image} alt={beat.alt || beat.title} loading="lazy" decoding="async" />
            )}
            <p className="fd-caption-text">{beat.caption}</p>

            {beat.miniPhotos && beat.miniPhotos.length > 0 && (
              <div className="fd-mobile-mini-grid">
                {beat.miniPhotos.map((photo) => (
                  <div key={photo.src} className="fd-mobile-mini-item">
                    <img src={photo.src} alt={photo.label} loading="lazy" decoding="async" />
                    <span>{photo.label}</span>
                  </div>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
});

export default FormationMobileStory;
