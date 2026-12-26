import { useEffect, useRef } from 'react';
import { mountLongSonMap } from '../features/long-son-map/mountLongSonMap.js';
import { translate } from '../i18n/ui';
import waypointsUrl from '../content/waypoints.json?url';
import '../features/long-son-map/styles.css';

// lang truyền thẳng qua prop (không dùng context) vì bản build chỉ-bản-đồ (VITE_MAP_ONLY) không có I18nProvider.
// config và onReady dành cho khung xem thử của trang quản trị (điểm đang sửa, bỏ màn mở đầu);
// chỉ đọc lúc dựng, muốn đổi thì dựng lại bằng key mới.
export default function LongSonMapModal({ onClose, standalone = false, lang = 'vi', config = null, onReady = null }) {
  const t = (key) => translate(lang, key);
  const containerRef = useRef(null);

  useEffect(() => {
    const hostEl = containerRef.current;
    if (!hostEl) return undefined;

    let cancelled = false;
    let mapApi = null;
    let rafId = 0;
    let mountTimerId = 0;
    const mountAc = new AbortController();

    const mountNode = document.createElement('div');
    mountNode.style.width = '100%';
    mountNode.style.height = '100%';
    hostEl.appendChild(mountNode);

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    rafId = window.requestAnimationFrame(() => {
      mountTimerId = window.setTimeout(() => {
        if (cancelled) return;
        mountLongSonMap(mountNode, {
          waypointsUrl,
          tilesBase: '/long-son-map/tiles',
          assetsBase: '/long-son-map/assets',
          syncHash: standalone,
          lang,
          showIntro: true,
          alwaysShowIntro: true,
          fullscreen: true,
          ...config,
          signal: mountAc.signal,
        })
          .then((api) => {
            if (cancelled) {
              api?.destroy?.();
              mountNode.remove();
            } else {
              mapApi = api;
              onReady?.(api);
            }
          })
          .catch((err) => {
            if (!cancelled) {
              console.error('[LongSonMapModal] Failed to mount map:', err);
            }
          });
      }, 0);
    });

    return () => {
      cancelled = true;
      mountAc.abort();
      if (rafId) window.cancelAnimationFrame(rafId);
      if (mountTimerId) window.clearTimeout(mountTimerId);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      if (mapApi) {
        mapApi.destroy();
      }
      mountNode.remove();
    };
  }, [standalone, lang]);

  return (
    <div
      className="ls-map-modal-shell"
      role={standalone ? 'main' : 'dialog'}
      aria-modal={standalone ? undefined : 'true'}
      aria-label={t('mapModal.label')}
      data-lenis-prevent
    >
      <div ref={containerRef} className="ls-map-modal-host" />
      {!standalone && typeof onClose === 'function' && (
        <button
          type="button"
          className="ls-map-modal-close"
          onClick={onClose}
          aria-label={t('mapModal.backLabel')}
        >
          <span aria-hidden="true">←</span>
          <span>{t('mapModal.back')}</span>
        </button>
      )}
    </div>
  );
}
