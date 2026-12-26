import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import gsap from 'gsap';
import {
  CHRONICLE_QUOTE_LINES,
  buildChronicleModelFromBeats,
  resolveMilestoneForYear,
} from './chronicleRewindData';

const THOUSANDS_STRIP = ['1', '2'];
const HUNDREDS_STRIP = ['9', '0'];
const ONES_STRIP = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

/**
 * Tính vị trí cuộn dọc cho 4 trống số cơ khí theo năm liên tục (endYear..startYear).
 * Bảo đảm ở mọi năm nguyên chữ số luôn đứng chính tâm tuyệt đối và tự mở rộng theo năm thực tế (2026, 2027, 2030...).
 */
function computeMechanicalDrumPositions(yearValue, startYear, endYear, maxTensIndex) {
  const clamped = Math.max(endYear, Math.min(startYear, yearValue));
  const baseDecadeYear = Math.floor(endYear / 10) * 10;
  const offset = clamped - baseDecadeYear;

  const millenniumBlend = Math.max(0, Math.min(1, clamped - 1999));

  const tensQuotient = Math.floor(offset / 10);
  const tensRem = offset - tensQuotient * 10;
  const tensCarry = tensRem > 9 ? tensRem - 9 : 0;
  const tensPos = Math.min(maxTensIndex, Math.max(0, tensQuotient + tensCarry));

  const onesPos = ((offset % 10) + 10) % 10;

  return {
    thousands: millenniumBlend,
    hundreds: millenniumBlend,
    tens: tensPos,
    ones: onesPos,
  };
}

const EstuaryFlyleafPlate = memo(function EstuaryFlyleafPlate({ isEn, eraSpanLabel }) {
  return (
    <div className="ch1-p3-flyleaf" aria-hidden="true">
      <svg
        className="ch1-p3-flyleaf-etching"
        viewBox="0 0 320 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M 18 76 C 58 75, 86 68, 118 53 C 138 43, 152 34, 168 32 C 184 30, 200 44, 224 58 C 248 70, 276 74, 302 76"
          stroke="currentColor"
          strokeWidth="1.05"
          strokeLinecap="round"
        />
        <path
          d="M 116 56 C 142 52, 162 46, 186 48 C 204 50, 218 57, 236 64"
          stroke="currentColor"
          strokeWidth="0.65"
          strokeDasharray="2.5 3.5"
          opacity="0.6"
        />
        <path
          d="M 134 45 L 146 53 M 156 36 L 166 46 M 176 35 L 184 44 M 196 45 L 204 53"
          stroke="currentColor"
          strokeWidth="0.6"
          opacity="0.45"
        />
        <line x1="26" y1="84" x2="294" y2="84" stroke="currentColor" strokeWidth="0.7" opacity="0.55" />
        <line x1="64" y1="91" x2="256" y2="91" stroke="currentColor" strokeWidth="0.55" opacity="0.38" />
        <line x1="108" y1="98" x2="212" y2="98" stroke="currentColor" strokeWidth="0.5" opacity="0.28" />
        <circle cx="168" cy="24" r="2.2" fill="#9C422B" opacity="0.82" />
      </svg>

      <span className="ch1-p3-flyleaf-label">
        {isEn ? 'CHAPTER I · PIONEER MEMORY' : 'CHƯƠNG I · KÝ ỨC KHAI HOANG'}
      </span>
      <span className="ch1-p3-flyleaf-span">{eraSpanLabel}</span>
    </div>
  );
});

/**
 * Cặp Trang 03 (ChronicleRewindSpread):
 * Đồng bộ 100% các mốc niên đại từ `beats` của Admin CMS (`generalInfo.formationLowPoly.beats`).
 */
const ChronicleRewindSpread = forwardRef(function ChronicleRewindSpread(
  {
    beats,
    isEn,
    onBackToPage2,
    onEnterHistory,
    onJumpHistoryBeat,
    onRequestReplay,
  },
  ref
) {
  const model = useMemo(() => buildChronicleModelFromBeats(beats, isEn), [beats, isEn]);
  const { startYear, endYear, milestones, graduations, stops, yearToPercent } = model;

  const baseDecadeYear = Math.floor(endYear / 10) * 10;
  const maxTensIndex = Math.max(1, Math.floor((startYear - baseDecadeYear) / 10));
  const tensStrip = useMemo(
    () => Array.from({ length: maxTensIndex + 1 }, (_, i) => String((Math.floor(baseDecadeYear / 10) + i) % 10)),
    [baseDecadeYear, maxTensIndex]
  );

  const [activeMilestoneId, setActiveMilestoneId] = useState(milestones[0]?.id || 'm-now');
  const [isAtOrigin, setIsAtOrigin] = useState(false);
  const [hasUnlockedRuler, setHasUnlockedRuler] = useState(false);
  const [inspectYear, setInspectYear] = useState(null);

  const drum0Ref = useRef(null);
  const drum1Ref = useRef(null);
  const drum2Ref = useRef(null);
  const drum3Ref = useRef(null);
  const fillRef = useRef(null);
  const needleRef = useRef(null);
  const currentYearRef = useRef(startYear);
  const inspectTweenRef = useRef(null);
  const lastMilestoneRef = useRef(milestones[0]?.id || 'm-now');
  const lastOriginRef = useRef(false);
  const unlockedRef = useRef(false);

  const applyYearToDom = useCallback(
    (yearValue) => {
      currentYearRef.current = yearValue;
      const pos = computeMechanicalDrumPositions(yearValue, startYear, endYear, maxTensIndex);
      const pct = yearToPercent(yearValue);

      if (drum0Ref.current) {
        drum0Ref.current.style.transform = `translate3d(0, ${-pos.thousands * 100}%, 0)`;
      }
      if (drum1Ref.current) {
        drum1Ref.current.style.transform = `translate3d(0, ${-pos.hundreds * 100}%, 0)`;
      }
      if (drum2Ref.current) {
        drum2Ref.current.style.transform = `translate3d(0, ${-pos.tens * 100}%, 0)`;
      }
      if (drum3Ref.current) {
        drum3Ref.current.style.transform = `translate3d(0, ${-pos.ones * 100}%, 0)`;
      }
      if (fillRef.current) {
        fillRef.current.style.transform = `scaleX(${(pct / 100).toFixed(4)})`;
      }
      if (needleRef.current) {
        needleRef.current.style.left = `${pct.toFixed(3)}%`;
      }

      const nearest = resolveMilestoneForYear(yearValue, milestones);
      if (nearest && nearest.id !== lastMilestoneRef.current) {
        lastMilestoneRef.current = nearest.id;
        setActiveMilestoneId(nearest.id);
      }

      const atOriginNow = yearValue <= endYear + 0.6;
      if (atOriginNow !== lastOriginRef.current) {
        lastOriginRef.current = atOriginNow;
        setIsAtOrigin(atOriginNow);
      }
      if (atOriginNow && !unlockedRef.current) {
        unlockedRef.current = true;
        setHasUnlockedRuler(true);
      }
    },
    [endYear, maxTensIndex, milestones, startYear, yearToPercent]
  );

  useEffect(() => {
    applyYearToDom(currentYearRef.current);
    return () => {
      if (inspectTweenRef.current) inspectTweenRef.current.kill();
    };
  }, [applyYearToDom]);

  useImperativeHandle(
    ref,
    () => ({
      startYear,
      endYear,
      setYear: (val) => {
        if (inspectTweenRef.current) {
          inspectTweenRef.current.kill();
          inspectTweenRef.current = null;
        }
        setInspectYear(null);
        if (val > endYear + 2 && unlockedRef.current) {
          unlockedRef.current = false;
          setHasUnlockedRuler(false);
        }
        applyYearToDom(val);
      },
      resetStart: () => {
        if (inspectTweenRef.current) {
          inspectTweenRef.current.kill();
          inspectTweenRef.current = null;
        }
        unlockedRef.current = false;
        setHasUnlockedRuler(false);
        setInspectYear(null);
        applyYearToDom(startYear);
      },
      snapEnd: () => {
        if (inspectTweenRef.current) {
          inspectTweenRef.current.kill();
          inspectTweenRef.current = null;
        }
        unlockedRef.current = true;
        setHasUnlockedRuler(true);
        setInspectYear(null);
        applyYearToDom(endYear);
      },
    }),
    [applyYearToDom, endYear, startYear]
  );

  const animateInspectToYear = useCallback(
    (targetYear) => {
      if (inspectTweenRef.current) inspectTweenRef.current.kill();
      const proxy = { val: currentYearRef.current };
      inspectTweenRef.current = gsap.to(proxy, {
        val: targetYear,
        duration: 0.42,
        ease: 'power2.out',
        onUpdate: () => applyYearToDom(proxy.val),
      });
    },
    [applyYearToDom]
  );

  const handleMilestoneHover = useCallback(
    (milestone) => {
      if (!unlockedRef.current) return;
      if (inspectYear === milestone.year) return;
      setInspectYear(milestone.year);
      animateInspectToYear(milestone.year);
    },
    [animateInspectToYear, inspectYear]
  );

  const handleRulerLeave = useCallback(() => {
    if (!unlockedRef.current || inspectYear === null) return;
    setInspectYear(null);
    animateInspectToYear(endYear);
  }, [animateInspectToYear, endYear, inspectYear]);

  const activeMilestone =
    milestones.find((m) => m.id === activeMilestoneId) || milestones[0];
  const quoteLines = isEn ? CHRONICLE_QUOTE_LINES.en : CHRONICLE_QUOTE_LINES.vi;
  const showOriginPrefix = isAtOrigin && (inspectYear === null || inspectYear === endYear);
  const eraSpanLabel = `${endYear} — ${milestones[1]?.year || 1929}`;

  return (
    <>
      {/* ================= TRANG 03 TRÁI: ĐỒNG HỒ CƠ KHÍ + THƯỚC ĐỒNG BỘ DB + MẠCH CHỈ ĐỎ ================= */}
      <div className="ch1-sheet ch1-sheet--left ch1-p3-left">
        <div className="ch1-p3-surface ch1-p3-surface--left" aria-hidden="true" />
        <div className="ch1-turn-shadow ch1-turn-shadow--p3" aria-hidden="true" />

        <div className="ch1-sheet-head ch1-p3-chrome" aria-hidden="true">
          <span>{isEn ? 'CHRONICLE THRESHOLD' : 'NGƯỠNG CỬA THỜI GIAN'}</span>
          <span>{startYear} · {endYear}</span>
        </div>

        <div className={`ch1-p3-chrono-stage ${hasUnlockedRuler ? 'is-origin' : ''}`}>
          <div className="ch1-p3-watermarks" aria-hidden="true">
            <span className="ch1-p3-watermark ch1-p3-watermark--left">10°27′B</span>
            <span className="ch1-p3-watermark ch1-p3-watermark--right">107°05′Đ</span>
          </div>

          <div className="ch1-p3-chrono-top">
            <div className="ch1-chrono-kicker-row">
              <span className="ch1-chrono-kicker">
                {isEn ? 'REWINDING MORE THAN A CENTURY' : 'LẦN NGƯỢC HƠN MỘT THẾ KỶ'}
              </span>
              {hasUnlockedRuler && onRequestReplay && (
                <button
                  type="button"
                  className="ch1-chrono-replay-btn"
                  onClick={onRequestReplay}
                  title={
                    isEn
                      ? `Replay ${startYear} to ${endYear}`
                      : `Xem lại nhịp quay ${startYear} về ${endYear}`
                  }
                >
                  {isEn ? 'Replay' : 'Quay lại'}
                </button>
              )}
            </div>

            <div
              className={`ch1-chrono-year-wrap ${showOriginPrefix ? 'is-settled' : ''}`}
              aria-label={
                showOriginPrefix
                  ? isEn
                    ? `Before ${endYear}`
                    : `Trước năm ${endYear}`
                  : String(Math.round(currentYearRef.current))
              }
            >
              <span className="ch1-chrono-prefix" aria-hidden="true">
                {isEn ? 'Before' : 'Trước năm'}
              </span>

              <div className="ch1-odometer" aria-hidden="true">
                <span className="ch1-odometer-col">
                  <span ref={drum0Ref} className="ch1-odometer-reel">
                    {THOUSANDS_STRIP.map((d, i) => (
                      <span key={i} className="ch1-odometer-digit">
                        {d}
                      </span>
                    ))}
                  </span>
                </span>
                <span className="ch1-odometer-col">
                  <span ref={drum1Ref} className="ch1-odometer-reel">
                    {HUNDREDS_STRIP.map((d, i) => (
                      <span key={i} className="ch1-odometer-digit">
                        {d}
                      </span>
                    ))}
                  </span>
                </span>
                <span className="ch1-odometer-col">
                  <span ref={drum2Ref} className="ch1-odometer-reel">
                    {tensStrip.map((d, i) => (
                      <span key={i} className="ch1-odometer-digit">
                        {d}
                      </span>
                    ))}
                  </span>
                </span>
                <span className="ch1-odometer-col">
                  <span ref={drum3Ref} className="ch1-odometer-reel">
                    {ONES_STRIP.map((d, i) => (
                      <span key={i} className="ch1-odometer-digit">
                        {d}
                      </span>
                    ))}
                  </span>
                </span>
              </div>
            </div>

            {/* Thước trắc địa 55 vạch chia mịn với 3 neo thật đồng bộ từ DB Admin */}
            <div
              className={`ch1-chrono-ruler ${hasUnlockedRuler ? 'is-interactive' : ''}`}
              onPointerLeave={handleRulerLeave}
            >
              <div className="ch1-chrono-ruler-track">
                <div className="ch1-chrono-graduations" aria-hidden="true">
                  {graduations.map((g) => (
                    <span
                      key={g.index}
                      className={`ch1-chrono-grad ch1-chrono-grad--${g.kind}`}
                      style={{ left: `${g.pos}%` }}
                    />
                  ))}
                </div>
                <div ref={fillRef} className="ch1-chrono-ruler-fill" />
                <span ref={needleRef} className="ch1-chrono-ruler-needle">
                  <i className="ch1-chrono-needle-core" />
                </span>
              </div>

              <div className="ch1-chrono-milestones">
                {milestones.map((ms) => {
                  const isCurrent = activeMilestone?.id === ms.id;
                  return (
                    <button
                      key={ms.id}
                      type="button"
                      className={`ch1-chrono-ms-btn ${isCurrent ? 'is-active' : ''}`}
                      style={{ left: `${ms.pos}%` }}
                      onPointerEnter={() => handleMilestoneHover(ms)}
                      onFocus={() => handleMilestoneHover(ms)}
                      onClick={() => handleMilestoneHover(ms)}
                      tabIndex={hasUnlockedRuler ? 0 : -1}
                    >
                      <span>{ms.year}</span>
                    </button>
                  );
                })}
              </div>

              {activeMilestone && (
                <div className="ch1-chrono-whisper" aria-live="polite">
                  <span className="ch1-chrono-whisper-tag">{activeMilestone.tag}</span>
                  <span className="ch1-chrono-whisper-text">{activeMilestone.whisper}</span>
                </div>
              )}
            </div>
          </div>

          {/* Pha 3: Sợi chỉ đỏ + câu Charm mở dòng + 4 mốc đọc trực tiếp từ DB Admin */}
          <div className="ch1-p3-chrono-tail">
            <div className="ch1-chrono-meridian ch1-chrono-meridian-top" aria-hidden="true">
              <span className="ch1-chrono-knot" />
            </div>

            <p className="ch1-chrono-quote">
              {quoteLines.map((line, idx) => (
                <span key={idx} className="ch1-chrono-quote-line-mask">
                  <span className="ch1-chrono-quote-line">{line}</span>
                </span>
              ))}
            </p>

            {stops.length > 0 && (
              <nav
                className="ch1-chrono-stops"
                aria-label={isEn ? 'Jump to history chapter' : 'Đi thẳng tới mốc lịch sử'}
              >
                {stops.map((stop) => (
                  <button
                    key={stop.id}
                    type="button"
                    className="ch1-chrono-stop-btn"
                    onClick={() => onJumpHistoryBeat?.(stop.beatProgress)}
                  >
                    <span className="ch1-chrono-stop-dot" aria-hidden="true" />
                    <span className="ch1-chrono-stop-era">{stop.era}</span>
                    <span className="ch1-chrono-stop-label">{stop.label}</span>
                  </button>
                ))}
              </nav>
            )}

            <div className="ch1-chrono-meridian ch1-chrono-meridian-bottom" aria-hidden="true">
              <span className="ch1-chrono-knot" />
            </div>
          </div>
        </div>

        <div className="ch1-sheet-foot ch1-p3-chrome">
          <button
            type="button"
            className="ch1-page-turn-btn"
            onClick={onBackToPage2}
          >
            {isEn ? 'Back to page 02' : 'Về trang 02'}
          </button>
          <span className="ch1-foot-num" aria-hidden="true">iii</span>
        </div>
      </div>

      {/* ================= TRANG 03 PHẢI: BẢN KHẮC ĐỒNG NÚI NỨA ================= */}
      <div className="ch1-sheet ch1-sheet--right ch1-p3-right">
        <div className="ch1-p3-surface ch1-p3-surface--right" aria-hidden="true" />

        <div className="ch1-sheet-head ch1-p3-chrome" aria-hidden="true">
          <span>{isEn ? 'INTO THE MANGROVE MEMORY' : 'MỞ TRANG KÝ ỨC KHAI HOANG'}</span>
          <span>03 / 03</span>
        </div>

        <EstuaryFlyleafPlate isEn={isEn} eraSpanLabel={eraSpanLabel} />

        <div className="ch1-sheet-foot ch1-sheet-foot--right ch1-p3-chrome">
          <button
            type="button"
            className="ch1-page-turn-btn"
            onClick={onEnterHistory}
          >
            {isEn ? `Enter before ${endYear}` : `Vào ký ức trước ${endYear}`}
          </button>
          <span className="ch1-foot-num" aria-hidden="true">tr. 03</span>
        </div>
      </div>
    </>
  );
});

export default memo(ChronicleRewindSpread);
