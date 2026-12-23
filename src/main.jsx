import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { applyDocumentLang, readInitialLang } from './i18n/lang';
import { translate } from './i18n/ui';
import './index.css';

const isMapOnly = import.meta.env.VITE_MAP_ONLY === 'true';
const initialLang = readInitialLang();
applyDocumentLang(initialLang);

const RootView = isMapOnly
  ? lazy(() => import('./components/LongSonMapModal.jsx'))
  : lazy(async () => {
      await Promise.all([
        import('./styles/culinary.css'),
        import('./styles/culinary-land.css'),
      ]);
      return import('./LanguageRoot.jsx');
    });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Suspense
      fallback={
        isMapOnly ? (
          <div className="ls-map-modal-shell ls-map-modal-shell--loading">
            <div className="ls-map-modal-loader">
              <span className="ls-map-modal-loader__ring" aria-hidden="true" />
              <span>{translate(initialLang, 'app.mapLoadingStandalone')}</span>
            </div>
          </div>
        ) : (
          <div style={{ minHeight: '100vh', background: '#F5F1E8' }} />
        )
      }
    >
      {isMapOnly ? <RootView standalone lang={initialLang} /> : <RootView />}
    </Suspense>
  </StrictMode>
);
