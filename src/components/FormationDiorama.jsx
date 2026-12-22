import { lazy, memo, Suspense, useCallback, useRef } from 'react';
import FormationMobileStory from './FormationMobileStory';
import '../styles/formation-diorama.css';

const FormationDiorama3D = lazy(() => import('./FormationDiorama3D.jsx'));

const FormationDiorama = memo(function FormationDiorama({ diorama }) {
  const stageRef = useRef(null);
  const captionRefs = useRef([]);

  const beats = diorama?.beats || [];

  const handleBeatChange = useCallback((activeIdx) => {
    captionRefs.current.forEach((el, idx) => {
      if (el) el.classList.toggle('is-active', idx === activeIdx);
    });
  }, []);

  if (!diorama || beats.length === 0) return null;

  return (
    <section className="fd-section" aria-label={diorama.title}>
      <div ref={stageRef} className="fd-stage">
        <Suspense fallback={<div className="fd-webgl-fallback" aria-hidden="true" />}>
          <FormationDiorama3D
            stageRef={stageRef}
            beats={beats}
            onBeatChange={handleBeatChange}
          />
        </Suspense>

        <header className="fd-hud-top">
          <div>
            <span className="chapter-time">{diorama.kicker}</span>
            <h2 className="fd-title">{diorama.title}</h2>
          </div>
        </header>

        <div className="fd-hud-bottom">
          <div className="fd-caption-box">
            {beats.map((beat, idx) => (
              <div
                key={beat.id}
                ref={(el) => {
                  captionRefs.current[idx] = el;
                }}
                className={`fd-caption-item ${idx === 0 ? 'is-active' : ''}`}
              >
                <div className="fd-caption-meta">
                  <span>{beat.num}</span>
                  <span aria-hidden="true">·</span>
                  <span>{beat.era}</span>
                </div>
                <h3 className="fd-caption-title">{beat.title}</h3>
                <p className="fd-caption-text">{beat.caption}</p>
              </div>
            ))}
          </div>

          <span className="fd-scroll-hint">{diorama.scrollHint}</span>
        </div>
      </div>

      <FormationMobileStory diorama={diorama} />
    </section>
  );
});

export default FormationDiorama;
