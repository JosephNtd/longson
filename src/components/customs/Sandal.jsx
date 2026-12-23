import { BAREFOOT_SOLE_D } from '../../shared/barefootGeometry.js';

// Đôi dép kẹp dùng chung cho chương Phong tục: cảnh A (dép để lại ở ngưỡng cửa)
// và câu trích cuối chương (xỏ lại dép ra về).
// Hình vẽ trong hộp 60×140, mũi dép hướng lên trên; vẽ dép phải, dép trái lật ngang.

export const SANDAL_SOLE_D =
  'M31 5 C44 5 52 15 52 31 C52 47 46 57 45 71 C44 86 49 102 48 116 ' +
  'C47 129 40 135 30 135 C19 135 12 129 11 117 C10 104 14 89 13 73 ' +
  'C12 58 7 46 8 30 C9 14 18 5 31 5 Z';

// Tâm đế dép và vị trí núm quai trong hộp 60×140 (dùng cho dấu dép in trên giấy).
export const SANDAL_CENTER = { x: 30, y: 70 };
export const SANDAL_POST = { x: 24, y: 27 };
export const SANDAL_LENGTH = 130;

export function SandalArt({ side }) {
  const mirror = side === 'left' ? 'translate(60 0) scale(-1 1)' : undefined;
  return (
    <g transform={mirror}>
      <path className="cr-sandal__shadow" d={SANDAL_SOLE_D} transform="translate(3.5 4.5)" />
      <path className="cr-sandal__sole" d={SANDAL_SOLE_D} />
      <path className="cr-sandal__bed" d={SANDAL_SOLE_D} transform="translate(3 7) scale(0.9)" />
      <g className="cr-sandal__wear" transform="translate(30.5 70) scale(-2.75 3.45)">
        <path d={BAREFOOT_SOLE_D} />
      </g>
      <g className="cr-sandal__hatch">
        <path d="M46 92 L49 87" />
        <path d="M46 99 L49.5 94" />
        <path d="M46 106 L49.5 101" />
        <path d="M45.5 113 L49 108" />
      </g>
      <path className="cr-sandal__strap" d="M24 27 C18 40 13 52 11.5 66" />
      <path className="cr-sandal__strap" d="M24 27 C33 37 44 47 48.5 61" />
      <path className="cr-sandal__strap-hi" d="M24 27 C18.5 40 13.8 52 12.6 64" />
      <path className="cr-sandal__strap-hi" d="M24 27 C32.6 37.4 43 47.4 47.2 60" />
      <circle className="cr-sandal__post" cx={SANDAL_POST.x} cy={SANDAL_POST.y} r="3.3" />
    </g>
  );
}

export default function Sandal({ side }) {
  return (
    <svg className={`cr-sandal cr-sandal--${side}`} viewBox="0 0 60 140" aria-hidden="true">
      <SandalArt side={side} />
    </svg>
  );
}
