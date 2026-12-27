import { memo } from 'react';

const PaperTheaterGuide = memo(function PaperTheaterGuide({
  isEn,
  tod,
  sceneIdx,
  guideAnchors,
  onDismiss,
}) {
  return (
    <div
      className="pt-guide"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Interaction guide' : 'Gợi ý khám phá'}
      onClick={onDismiss}
    >
      <div className="pt-guide__desktop">
        {guideAnchors && (() => {
          const { vw, sx, sy, cx, cy, soundY, calmY, navX, navY, orbLeft, orbRight, orbY, orbOnRight } = guideAnchors;
          // Sound label sits cleanly to the LEFT of the speaker button (arrow curves up-right to speaker)
          const soundLabelRight = Math.max(24, vw - (sx - 44));
          const soundWireStartX = sx - 36;
          // Gentle label sits cleanly BELOW the Gentle button, right-aligned inside viewport (arrow goes up to Gentle)
          const calmLabelRight = Math.max(20, vw - Math.min(vw - 20, cx + 60));
          const calmWireStartX = cx - 4;
          // Sun/Moon label flips to LEFT when orb is on the right half, kept close to orb so it never touches center explore arrow
          const orbTipX = orbOnRight ? orbLeft - 10 : orbRight + 10;
          const orbWireEndX = orbOnRight ? orbTipX - 54 : orbTipX + 54;
          const orbLabelY = orbOnRight ? Math.max(calmY + 56, orbY + 28) : orbY + 14;
          const orbLabelRight = Math.max(24, vw - (orbWireEndX - 6));

          return (
            <>
              <svg className="pt-guide__wires" aria-hidden="true">
                {/* Speaker wire: from left-of-speaker label up-right to speaker icon */}
                <path
                  d={`M ${soundWireStartX} ${soundY + 4} C ${sx - 12} ${soundY + 4}, ${sx - 4} ${sy + 18}, ${sx} ${sy}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeDasharray="4.5 5"
                />
                <path
                  d={`M ${sx - 6} ${sy + 7} L ${sx} ${sy} L ${sx + 6} ${sy + 7}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Gentle mode wire: straight gentle curve up to Gentle button */}
                <path
                  d={`M ${calmWireStartX} ${calmY - 12} C ${cx + 8} ${calmY - 34}, ${cx + 4} ${cy + 20}, ${cx} ${cy}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeDasharray="4.5 5"
                />
                <path
                  d={`M ${cx - 6} ${cy + 7} L ${cx} ${cy} L ${cx + 6} ${cy + 7}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Bottom nav wire */}
                <path
                  d={`M ${navX + 86} ${navY - 34} C ${navX + 58} ${navY - 2}, ${navX + 28} ${navY + 2}, ${navX + 2} ${navY}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeDasharray="4.5 5"
                />
                <path
                  d={`M ${navX + 10} ${navY - 6} L ${navX + 1} ${navY} L ${navX + 10} ${navY + 6}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Sun/Moon wire (auto-flips left/right based on orb position) */}
                <path
                  d={
                    orbOnRight
                      ? `M ${orbWireEndX} ${orbLabelY + 8} C ${orbTipX - 36} ${orbLabelY + 12}, ${orbTipX - 20} ${orbY + 10}, ${orbTipX} ${orbY}`
                      : `M ${orbWireEndX} ${orbLabelY + 8} C ${orbTipX + 36} ${orbLabelY + 12}, ${orbTipX + 20} ${orbY + 10}, ${orbTipX} ${orbY}`
                  }
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeDasharray="4.5 5"
                />
                <path
                  d={
                    orbOnRight
                      ? `M ${orbTipX - 10} ${orbY - 5} L ${orbTipX} ${orbY} L ${orbTipX - 8} ${orbY + 8}`
                      : `M ${orbTipX + 10} ${orbY - 5} L ${orbTipX} ${orbY} L ${orbTipX + 8} ${orbY + 8}`
                  }
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <p
                className="pt-guide__note pt-guide__note--pinned"
                style={{ right: soundLabelRight, top: soundY - 8, textAlign: 'right' }}
              >
                {isEn ? 'Turn on river ambience' : 'Bật tiếng sông nước'}
              </p>

              <p
                className="pt-guide__note pt-guide__note--pinned"
                style={{ right: calmLabelRight, top: calmY - 6, textAlign: 'right' }}
              >
                {isEn ? 'Pause motion for a still view' : 'Bật Xem tĩnh nếu muốn dừng chuyển động'}
              </p>

              <p
                className="pt-guide__note pt-guide__note--pinned"
                style={{ left: navX + 92, top: navY - 52 }}
              >
                {isEn ? 'Tap arrows or numbers to change acts' : 'Bấm mũi tên hoặc chọn số để chuyển hồi'}
              </p>

              <p
                className="pt-guide__note pt-guide__note--pinned"
                style={
                  orbOnRight
                    ? { right: orbLabelRight, top: orbLabelY - 4, textAlign: 'right' }
                    : { left: Math.min(vw - 260, orbWireEndX + 8), top: orbLabelY - 4 }
                }
              >
                {isEn
                  ? tod === 'night'
                    ? 'Tap the moon to shift day, dusk, and night'
                    : 'Tap the sun to shift day, dusk, and night'
                  : tod === 'night'
                    ? 'Chạm mặt trăng để đổi sáng, chiều, đêm'
                    : 'Chạm mặt trời để đổi sáng, chiều, đêm'}
              </p>
            </>
          );
        })()}

        <div className="pt-guide__item pt-guide__item--explore">
          <p className="pt-guide__note pt-guide__note--center">
            {isEn
              ? 'Many quiet details around the scene respond — try tapping around'
              : 'Quanh cảnh còn nhiều chi tiết thú vị, bạn cứ chạm thử nhé'}
          </p>
          <svg className="pt-guide__arrow pt-guide__arrow--explore" viewBox="0 0 92 78" fill="none" aria-hidden="true">
            <path
              d="M 42 6 C 58 28, 52 54, 24 70"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeDasharray="4.5 5"
            />
            <path d="M 33 71 L 22.5 71 L 27.5 61" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        {sceneIdx === 0 && (
          <div className="pt-guide__item pt-guide__item--pan">
            <svg className="pt-guide__arrow pt-guide__arrow--pan" viewBox="0 0 210 30" fill="none" aria-hidden="true">
              <path
                d="M 14 17 Q 105 6, 196 17"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeDasharray="4.5 5"
              />
              <path d="M 22 10.5 L 12 17.5 L 22.5 23" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M 188 10.5 L 198 17.5 L 187.5 23" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <p className="pt-guide__note pt-guide__note--pan">
              {isEn
                ? 'Scroll or drag sideways to look wider'
                : 'Cuộn chuột hoặc kéo ngang để ngắm rộng hai bên bờ'}
            </p>
          </div>
        )}

        <button type="button" className="pt-guide__dismiss" onClick={onDismiss}>
          {isEn ? 'Tap anywhere to start' : 'Chạm bất kỳ đâu để bắt đầu'}
        </button>
      </div>

      <div className="pt-guide__mobile-card" onClick={(e) => e.stopPropagation()}>
        <span className="pt-guide__mobile-kicker">{isEn ? 'Quick tips' : 'Mẹo ngắm cảnh'}</span>
        <ul className="pt-guide__mobile-list">
          <li>
            <strong>{isEn ? 'Switch acts:' : 'Chuyển hồi:'}</strong>{' '}
            {isEn ? 'Tap the arrows or numbers at the bottom.' : 'Bấm mũi tên hoặc chọn số 01–04 bên dưới.'}
          </li>
          <li>
            <strong>{isEn ? 'Look wider:' : 'Ngắm rộng:'}</strong>{' '}
            {isEn ? 'Swipe sideways in Act I to pan the riverbanks.' : 'Vuốt ngang ở Hồi I để lia hai bên bờ sông.'}
          </li>
          <li>
            <strong>{isEn ? 'Touch & discover:' : 'Chạm khám phá:'}</strong>{' '}
            {isEn ? 'Tap the sun to change time of day, and try tapping objects around the scene.' : 'Chạm mặt trời đổi sáng tối, và thử chạm vào cò, thuyền hay nhà sàn.'}
          </li>
          <li>
            <strong>{isEn ? 'Sound & Still view:' : 'Âm thanh & Xem tĩnh:'}</strong>{' '}
            {isEn ? 'Toggle river ambience or still mode on the top bar.' : 'Bật tiếng sông nước hoặc chọn Xem tĩnh ở thanh trên cùng.'}
          </li>
        </ul>
        <button type="button" className="pt-guide__mobile-btn" onClick={onDismiss}>
          {isEn ? 'Got it' : 'Đã hiểu, bắt đầu xem'}
        </button>
      </div>
    </div>
  );
});

export default PaperTheaterGuide;
