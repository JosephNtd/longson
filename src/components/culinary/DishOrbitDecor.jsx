import { memo } from 'react';

const segmenter =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('vi', { granularity: 'grapheme' })
    : null;

function splitGraphemes(text) {
  if (!text) return [];
  if (segmenter) {
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

// Mỗi ký tự là một span inline-block riêng (GSAP cho hiện từng chữ), mà trình duyệt được ngắt
// dòng trước và sau mọi inline-block, nên chữ có thể gãy giữa từ. Gom ký tự thành từng từ
// (.hw-word, inline-block, không ngắt bên trong) để trên mobile dòng chỉ xuống ở chỗ cách giữa
// hai từ; desktop vẫn một dòng (.platter-callout có white-space: nowrap).
// Dấu cách giữ dạng span chứa nbsp: desktop .hw-title là flex nên dấu cách trơn sẽ bị bỏ mất.
function renderHandChars(text, charClass) {
  const out = [];
  String(text || '')
    .split(' ')
    .forEach((word, wIdx) => {
      if (wIdx > 0) {
        out.push(
          <span key={`s${wIdx}`} className={`${charClass} is-space`}>
            {'\u00A0'}
          </span>
        );
      }
      if (!word) return;
      out.push(
        <span key={`w${wIdx}`} className="hw-word">
          {splitGraphemes(word).map((ch, idx) => (
            <span key={idx} className={charClass}>
              {ch}
            </span>
          ))}
        </span>
      );
    });
  return out;
}

const TRAIL_GEOMETRY = {
  'left-top': {
    dots: [
      [85, 22],
      [74, 17],
      [63, 12],
      [52, 9],
      [41, 9],
      [30, 9],
      [19, 9],
    ],
    end: [8, 9],
  },
  'left-mid': {
    dots: [
      [85, 14],
      [74, 14],
      [63, 14],
      [52, 14],
      [41, 14],
      [30, 14],
      [19, 14],
    ],
    end: [8, 14],
  },
  'left-bottom': {
    dots: [
      [85, 6],
      [74, 11],
      [63, 16],
      [52, 19],
      [41, 19],
      [30, 19],
      [19, 19],
    ],
    end: [8, 19],
  },
  'right-top': {
    dots: [
      [7, 22],
      [18, 17],
      [29, 12],
      [40, 9],
      [51, 9],
      [62, 9],
      [73, 9],
    ],
    end: [84, 9],
  },
  'right-mid': {
    dots: [
      [7, 14],
      [18, 14],
      [29, 14],
      [40, 14],
      [51, 14],
      [62, 14],
      [73, 14],
    ],
    end: [84, 14],
  },
  'right-bottom': {
    dots: [
      [7, 6],
      [18, 11],
      [29, 16],
      [40, 19],
      [51, 19],
      [62, 19],
      [73, 19],
    ],
    end: [84, 19],
  },
};

const DISH_DESIGNS = {
  'ga-nuong': {
    blobPath:
      'M86 58 C148 16, 280 22, 342 74 C396 120, 386 234, 326 286 C260 342, 126 336, 68 276 C16 220, 26 100, 86 58 Z',
    leftLeaves: (
      <>
        <path d="M188 142 C142 124, 102 88, 72 44" stroke="#48695C" strokeWidth="1.35" strokeLinecap="round" />
        <path d="M138 112 C110 80, 98 48, 114 20 C134 48, 144 82, 138 112 Z" fill="#48695C" opacity="0.34" />
        <path d="M114 90 C78 86, 46 66, 26 42 C58 46, 92 64, 114 90 Z" fill="#48695C" opacity="0.28" />
        <path d="M162 138 C120 156, 82 186, 54 224 C92 204, 132 174, 162 138 Z" fill="#48695C" opacity="0.3" />
      </>
    ),
    rightLeaves: (
      <>
        <path d="M22 138 C72 118, 112 84, 146 38" stroke="#48695C" strokeWidth="1.35" strokeLinecap="round" />
        <path d="M74 106 C82 72, 104 42, 134 22 C126 56, 106 88, 74 106 Z" fill="#48695C" opacity="0.34" />
        <path d="M104 86 C138 78, 170 58, 192 34 C160 40, 128 58, 104 86 Z" fill="#9C422B" opacity="0.2" />
        <path d="M48 138 C88 152, 126 178, 154 214 C116 196, 78 168, 48 138 Z" fill="#48695C" opacity="0.28" />
      </>
    ),
  },
  'goi-ca-doi': {
    blobPath:
      'M106 42 C182 18, 296 34, 354 96 C404 150, 382 252, 314 298 C242 346, 112 328, 62 258 C14 190, 34 66, 106 42 Z',
    leftLeaves: (
      <>
        <path d="M192 146 C146 130, 104 104, 62 62" stroke="#3E6B60" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M140 120 C114 96, 106 66, 122 38 C142 64, 148 94, 140 120 Z" fill="#3E6B60" opacity="0.34" />
        <path d="M112 100 C80 100, 48 88, 24 68 C56 64, 88 76, 112 100 Z" fill="#3E6B60" opacity="0.26" />
        <path d="M168 144 C128 168, 92 198, 68 236 C104 212, 140 180, 168 144 Z" fill="#9C422B" opacity="0.2" />
      </>
    ),
    rightLeaves: (
      <>
        <path d="M24 144 C74 128, 116 98, 152 54" stroke="#3E6B60" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M72 118 C78 84, 98 54, 126 30 C120 64, 100 96, 72 118 Z" fill="#3E6B60" opacity="0.32" />
        <path d="M102 96 C138 92, 172 78, 196 56 C164 56, 128 70, 102 96 Z" fill="#3E6B60" opacity="0.28" />
        <path d="M52 146 C94 166, 134 196, 160 230 C122 206, 84 176, 52 146 Z" fill="#3E6B60" opacity="0.28" />
      </>
    ),
  },
  'lau-ca-bop': {
    blobPath:
      'M74 72 C132 20, 264 14, 336 62 C398 104, 408 214, 348 278 C286 344, 146 348, 76 288 C12 232, 18 122, 74 72 Z',
    leftLeaves: (
      <>
        <path d="M190 140 C142 126, 98 102, 54 68" stroke="#4C6B53" strokeWidth="1.35" strokeLinecap="round" />
        <path d="M138 118 C104 92, 92 56, 106 24 C132 52, 146 86, 138 118 Z" fill="#4C6B53" opacity="0.34" />
        <path d="M164 144 C118 158, 74 182, 42 216 C84 198, 128 174, 164 144 Z" fill="#4C6B53" opacity="0.3" />
        <path d="M148 134 C108 130, 72 136, 44 152 C78 150, 114 146, 148 134 Z" fill="#9C422B" opacity="0.18" />
      </>
    ),
    rightLeaves: (
      <>
        <path d="M24 140 C74 122, 120 94, 158 56" stroke="#4C6B53" strokeWidth="1.35" strokeLinecap="round" />
        <path d="M74 114 C78 78, 98 46, 128 24 C122 60, 102 92, 74 114 Z" fill="#4C6B53" opacity="0.32" />
        <path d="M48 144 C92 156, 136 182, 168 216 C126 198, 84 174, 48 144 Z" fill="#4C6B53" opacity="0.3" />
        <path d="M106 94 C144 86, 178 68, 200 44 C168 48, 134 66, 106 94 Z" fill="#9C422B" opacity="0.18" />
      </>
    ),
  },
  'chao-hau': {
    blobPath:
      'M94 52 C164 16, 286 24, 344 82 C402 140, 392 246, 324 294 C256 342, 124 338, 66 274 C12 214, 26 88, 94 52 Z',
    leftLeaves: (
      <>
        <path d="M194 144 C144 126, 96 96, 56 54" stroke="#566A54" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M192 150 C138 146, 86 156, 42 178" stroke="#566A54" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M144 118 C116 86, 108 54, 124 26 C142 54, 150 88, 144 118 Z" fill="#566A54" opacity="0.32" />
        <path d="M156 146 C114 166, 76 196, 52 232 C92 208, 130 178, 156 146 Z" fill="#566A54" opacity="0.28" />
      </>
    ),
    rightLeaves: (
      <>
        <path d="M22 142 C72 124, 118 94, 158 50" stroke="#566A54" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M26 148 C80 144, 130 156, 174 176" stroke="#9C422B" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M74 114 C82 80, 104 48, 134 26 C126 58, 106 90, 74 114 Z" fill="#566A54" opacity="0.32" />
        <path d="M56 146 C96 168, 134 198, 160 232 C120 208, 82 178, 56 146 Z" fill="#566A54" opacity="0.28" />
      </>
    ),
  },
  'ca-dua': {
    blobPath:
      'M84 64 C146 20, 274 18, 338 72 C398 122, 396 228, 334 284 C272 340, 138 340, 72 280 C10 224, 22 108, 84 64 Z',
    leftLeaves: (
      <>
        <path d="M192 142 C144 128, 102 96, 66 52" stroke="#48685B" strokeWidth="1.35" strokeLinecap="round" />
        <path d="M142 114 C112 86, 100 54, 112 24 C136 50, 148 82, 142 114 Z" fill="#48685B" opacity="0.34" />
        <path d="M116 94 C82 90, 50 74, 30 50 C62 52, 94 68, 116 94 Z" fill="#9C422B" opacity="0.2" />
        <path d="M168 142 C126 160, 86 188, 58 224 C98 204, 138 176, 168 142 Z" fill="#48685B" opacity="0.3" />
      </>
    ),
    rightLeaves: (
      <>
        <path d="M24 140 C74 122, 116 88, 152 44" stroke="#48685B" strokeWidth="1.35" strokeLinecap="round" />
        <path d="M72 112 C78 78, 98 46, 128 24 C122 58, 102 88, 72 112 Z" fill="#48685B" opacity="0.34" />
        <path d="M102 90 C136 82, 168 64, 190 40 C158 44, 126 62, 102 90 Z" fill="#48685B" opacity="0.28" />
        <path d="M48 142 C90 158, 130 186, 158 220 C118 200, 80 172, 48 142 Z" fill="#9C422B" opacity="0.2" />
      </>
    ),
  },
};

const DISH_DESIGN_LIST = Object.values(DISH_DESIGNS);

const DishOrbitDecor = memo(function DishOrbitDecor({ dishId, dishIndex = 0, isActive = false, callouts = [] }) {
  const design = DISH_DESIGNS[dishId] || DISH_DESIGN_LIST[dishIndex % DISH_DESIGN_LIST.length];

  return (
    <>
      <svg className="platter-blob" viewBox="0 0 420 360" fill="none" aria-hidden="true">
        <path d={design.blobPath} fill="#E2D8C4" opacity="0.72" />
      </svg>

      <svg className="platter-leaves platter-leaves--left" viewBox="0 0 220 260" fill="none" aria-hidden="true">
        {design.leftLeaves}
      </svg>

      <svg className="platter-leaves platter-leaves--right" viewBox="0 0 220 260" fill="none" aria-hidden="true">
        {design.rightLeaves}
      </svg>

      <div className="platter-callouts" aria-hidden={isActive ? undefined : 'true'}>
        {(callouts || []).map((item, cIdx) => {
          const geom = TRAIL_GEOMETRY[item?.side] || TRAIL_GEOMETRY['left-mid'];
          const sideClass = TRAIL_GEOMETRY[item?.side] ? item.side : 'left-mid';

          return (
            <div key={cIdx} className={`platter-callout platter-callout--${sideClass}`}>
              <svg className="platter-callout-svg" viewBox="0 0 92 28" fill="none" aria-hidden="true">
                {geom.dots.map(([cx, cy], dIdx) => (
                  <circle
                    key={dIdx}
                    className="callout-trail-dot"
                    cx={cx}
                    cy={cy}
                    r="1.75"
                  />
                ))}
                <circle
                  className="callout-end-ring"
                  cx={geom.end[0]}
                  cy={geom.end[1]}
                  r="6.2"
                />
                <circle
                  className="callout-end-core"
                  cx={geom.end[0]}
                  cy={geom.end[1]}
                  r="3.1"
                />
              </svg>

              <div className="platter-callout-text">
                <strong className="hw-title" aria-label={item.label}>
                  <span aria-hidden="true">{renderHandChars(item.label, 'hw-char')}</span>
                </strong>

                <svg className="hw-underline" viewBox="0 0 120 8" preserveAspectRatio="none" fill="none" aria-hidden="true">
                  <path
                    className="hw-underline-path"
                    d="M 2 5 Q 48 1 118 4.5"
                    pathLength="100"
                  />
                </svg>

                <span className="hw-sub" aria-label={item.sub}>
                  <span aria-hidden="true">{renderHandChars(item.sub, 'hw-sub-char')}</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
});

export default DishOrbitDecor;
