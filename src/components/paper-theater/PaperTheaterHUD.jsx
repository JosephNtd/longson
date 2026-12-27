import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { viHeading, viText } from '../../shared/viTypography';

export const PaperTheaterTopbar = memo(function PaperTheaterTopbar({
  isEn,
  modeSwitch,
  soundOn,
  volume = 0.85,
  cinemaPlaying,
  cinemaPaused = false,
  calmMode,
  showGuide,
  soundBtnRef,
  calmBtnRef,
  onClose,
  onToggleSound,
  onChangeVolume,
  onToggleCinema,
  onTogglePauseCinema,
  onToggleCalm,
  onToggleGuide,
}) {
  return (
    <div className="pt-topbar">
      <div className="pt-topbar__left">
        {typeof onClose === 'function' && (
          <button
            type="button"
            className="flp-modal-back-btn"
            onClick={onClose}
            aria-label={isEn ? 'Back to article' : 'Quay lại bài viết'}
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="11 6 5 12 11 18" />
            </svg>
            <span>{isEn ? 'Back' : 'Quay lại'}</span>
          </button>
        )}
        {modeSwitch}
      </div>

      <div className="pt-topbar__right">
        <div className="pt-sound-wrap" data-sound-toggle="true">
          <button
            ref={soundBtnRef}
            type="button"
            className="pt-sound-btn"
            data-sound-toggle="true"
            onClick={onToggleSound}
            aria-pressed={soundOn}
            aria-label={soundOn ? (isEn ? 'Mute sound' : 'Tắt âm thanh') : (isEn ? 'Enable sound' : 'Bật âm thanh')}
            title={soundOn ? (isEn ? 'Mute sound' : 'Tắt âm thanh') : (isEn ? 'Enable sound' : 'Bật âm thanh')}
          >
            {soundOn ? (
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="22" y1="9" x2="16" y2="15" />
                <line x1="16" y1="9" x2="22" y2="15" />
              </svg>
            )}
          </button>
          {typeof onChangeVolume === 'function' && (
            <input
              type="range"
              className="pt-volume-slider"
              min="0"
              max="1"
              step="0.05"
              value={soundOn ? volume : 0}
              onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
              aria-label={isEn ? 'Sound volume' : 'Âm lượng'}
              title={isEn ? 'Adjust volume' : 'Điều chỉnh âm lượng'}
            />
          )}
        </div>
        {cinemaPlaying && typeof onTogglePauseCinema === 'function' && (
          <button
            type="button"
            className={`pt-cinema-pause-btn${cinemaPaused ? ' is-paused' : ''}`}
            onClick={onTogglePauseCinema}
            aria-pressed={cinemaPaused}
            aria-label={cinemaPaused ? (isEn ? 'Resume story' : 'Tiếp tục kể') : (isEn ? 'Pause story' : 'Tạm dừng kể')}
            title={cinemaPaused ? (isEn ? 'Resume story' : 'Tiếp tục kể') : (isEn ? 'Pause story' : 'Tạm dừng kể')}
          >
            {cinemaPaused ? (
              <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true">
                <polygon points="7 5 19 12 7 19 7 5" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            )}
            <span>{cinemaPaused ? (isEn ? 'Resume' : 'Tiếp tục') : (isEn ? 'Pause' : 'Tạm dừng')}</span>
          </button>
        )}
        <button
          type="button"
          className={`pt-cinema-btn${cinemaPlaying ? ' is-active' : ''}`}
          onClick={onToggleCinema}
          aria-pressed={cinemaPlaying}
          aria-label={cinemaPlaying ? (isEn ? 'Stop story' : 'Dừng kể chuyện') : (isEn ? 'Play 4-act story' : 'Kể sử truyện 4 hồi')}
          title={
            cinemaPlaying
              ? isEn
                ? 'Stop story'
                : 'Dừng kể chuyện'
              : isEn
                ? 'Auto-play the 4-act paper story'
                : 'Tự động trình diễn sử truyện 4 hồi'
          }
        >
          {cinemaPlaying ? (
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
              <rect x="6" y="6" width="12" height="12" rx="1.5" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
              <polygon points="7 5 19 12 7 19 7 5" />
            </svg>
          )}
          <span>{cinemaPlaying ? (isEn ? 'Stop' : 'Dừng kể') : (isEn ? 'Story' : 'Kể chuyện')}</span>
        </button>
        <button
          ref={calmBtnRef}
          type="button"
          className={`pt-calm-btn${calmMode ? ' is-active' : ''}`}
          onClick={onToggleCalm}
          aria-pressed={calmMode}
          aria-label={
            calmMode
              ? isEn
                ? 'Still mode active — tap to restore motion'
                : 'Đang bật Xem tĩnh — bấm để bật lại chuyển động'
              : isEn
                ? 'Still mode (pause motion)'
                : 'Xem tĩnh (dừng chuyển động)'
          }
          title={
            calmMode
              ? isEn
                ? 'Still mode active — tap to restore motion'
                : 'Đang bật Xem tĩnh — bấm để bật lại chuyển động'
              : isEn
                ? 'Still mode — pause ambient motion & use gentle crossfade'
                : 'Xem tĩnh — dừng chuyển động nền & chuyển hồi êm dịu'
          }
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
            <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
          </svg>
          <span>{calmMode ? (isEn ? 'Still: On' : 'Xem tĩnh: Bật') : (isEn ? 'Still' : 'Xem tĩnh')}</span>
        </button>
        <button
          type="button"
          className={`pt-help-btn${showGuide ? ' is-active' : ''}`}
          onClick={onToggleGuide}
          aria-pressed={showGuide}
          aria-label={isEn ? 'Viewing tips' : 'Gợi ý tương tác'}
          title={isEn ? 'Viewing tips' : 'Gợi ý tương tác'}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9.5" />
            <path d="M9.6 9.4a2.5 2.5 0 0 1 4.7.9c0 1.6-2.3 2.1-2.3 3.4" />
            <circle cx="12" cy="17.2" r="0.7" fill="currentColor" stroke="none" />
          </svg>
        </button>
      </div>
    </div>
  );
});

const HOTSPOT_AUTO_CLOSE_MS = 7500;

export const PaperTheaterOverlays = memo(function PaperTheaterOverlays({
  isEn,
  calmMode = false,
  beats,
  sceneIdx,
  totalScenes,
  isTransitioning,
  openHotspot,
  navRef,
  onCloseHotspot,
  onSelectScene,
  onPrevScene,
  onNextScene,
}) {
  const [isClosing, setIsClosing] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const closeTimerRef = useRef(0);
  const autoTimerRef = useRef(0);
  const remainingRef = useRef(HOTSPOT_AUTO_CLOSE_MS);
  const startedAtRef = useRef(0);
  const cardRef = useRef(null);

  const triggerClose = useCallback(() => {
    if (closeTimerRef.current) return;
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = 0;
      setIsClosing(false);
      if (typeof onCloseHotspot === 'function') onCloseHotspot();
    }, calmMode ? 180 : 340);
  }, [calmMode, onCloseHotspot]);

  // Reset timers whenever a new hotspot opens
  useEffect(() => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = 0;
    }
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = 0;
    }
    setIsClosing(false);
    setIsHovered(false);
    remainingRef.current = HOTSPOT_AUTO_CLOSE_MS;
  }, [openHotspot?.id]);

  // Auto-retract paper slip after 7.5s (pauses cleanly while hovering/reading)
  useEffect(() => {
    if (!openHotspot || isClosing) return undefined;
    if (isHovered) {
      if (autoTimerRef.current) {
        window.clearTimeout(autoTimerRef.current);
        autoTimerRef.current = 0;
      }
      if (startedAtRef.current) {
        const elapsed = performance.now() - startedAtRef.current;
        remainingRef.current = Math.max(1800, remainingRef.current - elapsed);
        startedAtRef.current = 0;
      }
      return undefined;
    }
    startedAtRef.current = performance.now();
    autoTimerRef.current = window.setTimeout(() => {
      autoTimerRef.current = 0;
      triggerClose();
    }, remainingRef.current);
    return () => {
      if (autoTimerRef.current) {
        window.clearTimeout(autoTimerRef.current);
        autoTimerRef.current = 0;
      }
    };
  }, [openHotspot, isHovered, isClosing, triggerClose]);

  // Clicking open stage outside the paper slip slides it neatly back into the wooden frame
  useEffect(() => {
    if (!openHotspot) return undefined;
    const onOutsideDown = (e) => {
      if (cardRef.current?.contains(e.target)) return;
      if (e.target?.closest?.('[role="button"], button, .pt-topbar, .pt-scene-nav')) return;
      triggerClose();
    };
    window.addEventListener('pointerdown', onOutsideDown);
    return () => window.removeEventListener('pointerdown', onOutsideDown);
  }, [openHotspot, triggerClose]);

  useEffect(
    () => () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
    },
    []
  );

  return (
    <>
      {openHotspot && (
        <aside
          ref={cardRef}
          key={openHotspot.id}
          className={`pt-hotspot-card pt-paper-slip${isClosing ? ' is-closing' : ''}${isHovered ? ' is-paused' : ''}`}
          data-variant="paper-slip"
          role="dialog"
          aria-label={openHotspot.label}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onFocus={() => setIsHovered(true)}
          onBlur={() => setIsHovered(false)}
        >
          <span className="pt-paper-slip__seal" aria-hidden="true" />
          <div className="pt-hotspot-card__head">
            <span className="pt-hotspot-card__era">{viText(openHotspot.era)}</span>
            <button
              type="button"
              className="pt-hotspot-card__close"
              onClick={triggerClose}
              aria-label={isEn ? 'Slide note away' : 'Thu thẻ giấy lại'}
            >
              ×
            </button>
          </div>
          <h3 className="pt-hotspot-card__title">{viHeading(openHotspot.label)}</h3>
          <p className="pt-hotspot-card__detail">{viText(openHotspot.detail)}</p>
          <span className="pt-paper-slip__timer" aria-hidden="true" />
        </aside>
      )}

      <nav ref={navRef} className="pt-scene-nav" aria-label={isEn ? 'Historical acts navigation' : 'Chuyển hồi lịch sử'}>
        <button
          type="button"
          className="pt-scene-btn"
          onClick={onPrevScene}
          disabled={sceneIdx === 0 || isTransitioning}
          aria-label={isEn ? 'Previous act' : 'Hồi trước'}
          title={isEn ? 'Previous act' : 'Hồi trước'}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="11 6 5 12 11 18" />
          </svg>
        </button>

        <div className="pt-scene-dots" role="tablist" aria-label={isEn ? 'Timeline acts' : 'Mốc thời gian'}>
          {beats.map((b, idx) => (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={sceneIdx === idx}
              className={`pt-scene-dot ${sceneIdx === idx ? 'is-active' : ''}`}
              onClick={() => onSelectScene(idx)}
              disabled={isTransitioning}
              aria-label={`${b.num} · ${b.era}`}
            >
              <span>{b.num}</span>
              <span className="pt-scene-dot__tip" aria-hidden="true">
                <strong>{viText(b.era)}</strong>
                <span>{viHeading(b.title)}</span>
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="pt-scene-btn pt-scene-btn--next"
          onClick={onNextScene}
          disabled={sceneIdx >= totalScenes - 1 || isTransitioning}
          aria-label={isEn ? 'Next act' : 'Hồi tiếp theo'}
          title={isEn ? 'Next act' : 'Hồi tiếp theo'}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="13 6 19 12 13 18" />
          </svg>
        </button>
      </nav>
    </>
  );
});
