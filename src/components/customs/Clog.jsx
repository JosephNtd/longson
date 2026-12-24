// Đôi guốc mộc dùng chung cho chương Phong tục: cảnh A (guốc để lại ở ngưỡng cửa)
// và câu trích cuối chương (xỏ lại guốc ra về).
// Hình vẽ trong hộp 60×140, mũi guốc hướng lên trên; vẽ chiếc phải, chiếc trái lật ngang.

const CLOG_TOP_D =
  'M27 5 C40 4 50 13 51 29 C52 43 47.5 56 45 70 C43.4 82 46.5 94 47 108 ' +
  'C47.6 124 41 134 30 134 C19 134 12.4 125 12.4 111 C12.4 97 15 84 13 70 ' +
  'C10.6 55 7 43 8 28 C9 13 16 5.6 27 5 Z';

// Dấu guốc in trên giấy, cùng hộp 60×140. Đế guốc khoét ở giữa nên chỉ mũi và gót chạm đất:
// dấu tách thành hai mảng, nhìn là phân biệt được với dấu chân trần.
export const CLOG_PRINT_D =
  'M27 8 C39 7 48 15 49 30 C50 43 46 55 43.6 66 C42.8 70.4 40.4 72 36.6 72 L21.4 72 ' +
  'C17.6 72 15 70.4 14.2 66 C12 54 9.4 44 10 30 C11 15 17 8.4 27 8 Z ' +
  'M20.6 95 L38.8 95 C42.8 95 44.4 97.6 44.8 102 C46 120 41.4 131.6 30 131.6 ' +
  'C19 131.6 14.2 122 14.6 103 C14.8 97.6 16.8 95 20.6 95 Z';

// Vân gỗ chạy dọc thân guốc, thêm một mắt gỗ ở gót.
const CLOG_GRAIN = [
  'M14 17 C13 40 20 62 18 92 C17 108 18 118 20 125',
  'M20 9 C19 34 26 60 24 88 C23 106 24 118 25 130',
  'M27 8 C27 30 31 54 30 76',
  'M30 122 C30 126 30.4 129 31 131',
  'M34 8 C35 30 37 52 36 78 C35.5 86 36 92 37 98',
  'M41 12 C43 32 43 54 41 78 C40 96 42 112 38 128',
  'M47 20 C48.4 34 46.6 48 44.4 62',
  'M30 84 C25.5 92 25.5 108 30 116 C34.5 108 34.5 92 30 84 Z',
  'M30 91 C27.8 96 27.8 104 30 109 C32.2 104 32.2 96 30 91 Z',
];

const CLOG_NAILS = [
  [7.6, 49.6],
  [7.9, 54],
  [53.6, 46.8],
  [54, 51],
];

export function ClogArt({ side }) {
  const isLeft = side === 'left';
  // Chiếc trái lật ngang nhưng ánh sáng thì không: đảo lại độ lệch ngang để thành guốc và bóng
  // của cả hai chiếc cùng đổ về một phía.
  const dx = isLeft ? -1 : 1;
  return (
    <g transform={isLeft ? 'translate(60 0) scale(-1 1)' : undefined}>
      <path className="cr-clog__shadow" d={CLOG_TOP_D} transform={`translate(${5.5 * dx} 9)`} />
      <path className="cr-clog__side" d={CLOG_TOP_D} transform={`translate(${2.6 * dx} 5.4)`} />
      <path className="cr-clog__top" d={CLOG_TOP_D} />
      <g className="cr-clog__grain">
        {CLOG_GRAIN.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <ellipse className="cr-clog__wear" cx="29.6" cy="112" rx="12.4" ry="15" />
      <ellipse className="cr-clog__wear" cx="29.5" cy="25" rx="15" ry="13" />
      <path
        className="cr-clog__strap-shadow"
        d="M10 55 C17 46 25 42 33 42 C40 42.4 45 45 48.8 49 L46.6 60.4 C42 57 38 55 32 54.6 C24 54.2 17.4 57.2 12.2 62.6 Z"
      />
      <path
        className="cr-clog__strap"
        d="M4.6 45 C13 34 24 29.6 33 30.2 C43 30.8 51 36 55.6 42.4 L56.6 57.4 C49.4 50.6 41.4 47.2 32.6 47 C23.4 46.8 13 51 5.6 61 Z"
      />
      <path className="cr-clog__stitch" d="M6.6 47.6 C14.4 37.4 24.6 32.8 33 33.2 C42 33.8 49.4 38.4 53.8 44.4" />
      <path className="cr-clog__stitch" d="M7.2 56.4 C14.4 47.8 24 43.8 32.6 44 C41 44.2 48.6 47.6 54.4 53" />
      <path className="cr-clog__strap-hi" d="M17 41.4 C23 38 29 36.9 35 37.6" />
      {CLOG_NAILS.map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} className="cr-clog__nail" cx={cx} cy={cy} r="1.35" />
      ))}
    </g>
  );
}

export default function Clog({ side }) {
  return (
    <svg className={`cr-clog cr-clog--${side}`} viewBox="0 0 60 140" aria-hidden="true">
      <ClogArt side={side} />
    </svg>
  );
}
