import { memo } from 'react';
import BarefootTrail from './BarefootTrail';

const ChapterCustoms = memo(function ChapterCustoms({
  customsSection,
  heritageQuote,
  customsPillars,
  siteFooter,
  navChapters,
  onNavigate,
  onOpenDossier,
}) {
  const quoteWords = String(heritageQuote || '').split(' ');
  const postcards = siteFooter?.postcards || [];

  return (
    <>
      <section
        id="chapter-05"
        className="customs-cinema-section"
        aria-label="Phong tục tập quán Nhà Lớn Long Sơn"
      >
        <div className="customs-cinema-header">
          <span className="chapter-time">{customsSection?.kicker}</span>
          <h2>{customsSection?.heading}</h2>
        </div>

        <div className="customs-cinema-frame">
          <img
            src={customsSection?.image}
            alt={customsSection?.imageAlt}
            className="customs-cinema-photo"
            loading="lazy"
            decoding="async"
          />
          <div className="customs-cinema-caption">
            <span>{customsSection?.caption}</span>
          </div>
        </div>
      </section>

      <section className="heritage-quote-section" aria-label="Giá trị tinh thần xã đảo">
        <div className="heritage-quote-stage">
          <BarefootTrail variant="quote" stageSelector=".heritage-quote-stage" />

          <div className="heritage-quote-inner">
            <p className="heritage-quote">
              {quoteWords.map((word, idx) => (
                <span key={idx} className="quote-word">
                  {word}{' '}
                </span>
              ))}
            </p>
            <span className="heritage-quote-source">{customsSection?.quoteSource}</span>
          </div>
        </div>
      </section>

      <section className="customs-pillars-band" aria-label="Bốn nếp sống đặc trưng tại Long Sơn">
        <div className="customs-pillars-inner">
          <div className="customs-pillars-grid">
            {customsPillars.map((item) => (
              <article key={item.num} className="customs-pillar-item">
                <span className="customs-pillar-num">{item.num}</span>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </article>
            ))}
          </div>

        </div>
      </section>

      <footer className="monograph-footer">
        <div className="monograph-footer__inner">
          <div className="monograph-spread">
            <div className="monograph-closing">
              <span className="chapter-time">{siteFooter?.kicker}</span>
              <h2 className="monograph-closing__headline">
                {(siteFooter?.headlineLines || []).map((line, idx) => (
                  <span key={line}>
                    {idx > 0 && <br />}
                    {line}
                  </span>
                ))}
              </h2>
              <p className="monograph-closing__prose">{siteFooter?.prose}</p>
            </div>

            <nav className="monograph-toc" aria-label="Các phần trong bài">
              <span className="monograph-toc__label">Các phần nội dung</span>
              <ul className="monograph-toc__list">
                {navChapters.map((chap) => (
                  <li key={chap.id}>
                    <button
                      type="button"
                      className="monograph-toc__btn"
                      onClick={() => onNavigate(chap.id)}
                    >
                      <span className="monograph-toc__num">{chap.num}</span>
                      <span className="monograph-toc__title">{chap.fullTitle}</span>
                      <span className="monograph-toc__arrow" aria-hidden="true">→</span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="monograph-colophon">
            <span>
              {[siteFooter?.colophonLeft, siteFooter?.colophonRight].filter(Boolean).join(' · ')}
            </span>
            {siteFooter?.copyright && (
              <span className="monograph-colophon__copyright">{siteFooter.copyright}</span>
            )}
          </div>
        </div>
      </footer>
    </>
  );
});

export default ChapterCustoms;
