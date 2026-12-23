import { memo } from 'react';
import CustomsThreshold from './customs/CustomsThreshold.jsx';
import CustomsCandleHall from './customs/CustomsCandleHall.jsx';
import CustomsBambooWax from './customs/CustomsBambooWax.jsx';
import CustomsQuoteWalk from './customs/CustomsQuoteWalk.jsx';
import LongSonNow from './footer/LongSonNow.jsx';
import { useI18n } from '../i18n/I18nContext';
import '../styles/customs-ritual.css';

// Chương 04 (id chapter-05) kể theo một mạch nghi lễ:
// A ngưỡng cửa (để dép lại) → B chánh điện tối (soi nến bốn nếp sống)
// → C áo quan tre dùng chung → hừng sáng → câu trích "đọc theo bước chân" (xỏ lại dép ra về,
// con dấu đóng xuống) → footer. Nút mở hồ sơ chương đã bỏ: hồ sơ lặp lại nội dung ba cảnh.
// Footer: lời hẹn + mục lục → "Long Sơn lúc này" (ô cửa nhìn về đảo đúng giờ thật) → dòng bản quyền.
const ChapterCustoms = memo(function ChapterCustoms({
  customsSection,
  heritageQuote,
  customsPillars,
  customsRitual,
  siteFooter,
  navChapters,
  onNavigate,
}) {
  const { t } = useI18n();

  return (
    <>
      <section id="chapter-05" className="cr-chapter" aria-label={t('customs.label')}>
        <header className="cr-head">
          <span className="chapter-time">{customsSection?.kicker}</span>
          <h2>{customsSection?.heading}</h2>
        </header>

        <CustomsThreshold
          threshold={customsRitual?.threshold}
          caption={customsSection?.caption}
          label={t('customs.thresholdLabel')}
        />
        <CustomsCandleHall
          hall={customsRitual?.hall}
          pillars={customsPillars}
          label={t('customs.pillarsLabel')}
        />
        <CustomsBambooWax casket={customsRitual?.casket} label={t('customs.casketLabel')} />
      </section>

      <div className="cr-dawn" aria-hidden="true" />

      <CustomsQuoteWalk
        quote={heritageQuote}
        source={customsSection?.quoteSource}
        farewell={customsRitual?.farewell}
        seal={siteFooter?.seal}
        label={t('customs.quoteLabel')}
      />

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

            <nav className="monograph-toc" aria-label={t('customs.tocLabel')}>
              <span className="monograph-toc__label">{t('customs.tocTitle')}</span>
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
        </div>

        <LongSonNow festivals={siteFooter?.festivals} />

        <div className="monograph-footer__inner monograph-footer__base">
          <div className="monograph-colophon">
            <span>
              {/* NBSP trước dấu "·" để dấu không rơi xuống đầu dòng khi xuống hàng */}
              {[siteFooter?.colophonLeft, siteFooter?.colophonRight].filter(Boolean).join('\u00A0· ')}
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
