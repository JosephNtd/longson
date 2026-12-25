// Con tem và dấu bưu điện: hình trang trí của màn đăng nhập và tấm báo sau khi xuất bản.
import { useId } from 'react';

// Viền tem răng cưa: đi một vòng theo chiều kim đồng hồ, cứ một đoạn thẳng lại khoét một nửa vòng tròn.
const TOOTH = 3;
const GAP = 4;
const side = (count, [dx, dy]) => {
  const flat = `l${GAP * dx},${GAP * dy}`;
  return `${`${flat}a${TOOTH},${TOOTH} 0 0 0 ${2 * TOOTH * dx},${2 * TOOTH * dy}`.repeat(count)}${flat}`;
};
const OUTLINE = `M0,0${side(9, [1, 0])}${side(11, [0, 1])}${side(9, [-1, 0])}${side(11, [0, -1])}Z`; // 94 × 114

export const Stamp = () => (
  <svg className="adm-stamp" viewBox="0 0 94 114" aria-hidden="true">
    <path className="adm-stamp__paper" d={OUTLINE} />
    <rect className="adm-stamp__field" x="8" y="8" width="78" height="98" />
    {/* phần tranh trong huy hiệu Long Sơn: núi, Nhà Lớn, con thuyền */}
    <svg x="12" y="12" width="70" height="72" viewBox="178 62 262 269">
      <image href="/images/brand/loading.webp" width="560" height="560" />
    </svg>
    <text className="adm-stamp__name" x="47" y="98" textAnchor="middle">
      LONG SƠN
    </text>
  </svg>
);

export function Postmark({ text, date = new Date() }) {
  const id = useId();
  const two = (n) => String(n).padStart(2, '0');
  return (
    <svg className="adm-postmark" viewBox="0 0 190 104" aria-hidden="true">
      <g fill="none" stroke="currentColor">
        <circle cx="52" cy="52" r="49" strokeWidth="2.4" />
        <circle cx="52" cy="52" r="32" strokeWidth="1.2" />
        {[30, 44, 58, 72].map((y) => (
          <path key={y} strokeWidth="2" d={`M${y === 30 || y === 72 ? 100 : 104},${y}q11,-7 22,0t22,0t22,0t20,0`} />
        ))}
        <path id={`${id}-tren`} stroke="none" d="M15.5,52a36.5,36.5 0 0 1 73,0" />
        <path id={`${id}-duoi`} stroke="none" d="M8.5,52a43.5,43.5 0 0 0 87,0" />
      </g>
      <g className="adm-postmark__text">
        <text textAnchor="middle">
          <textPath href={`#${id}-tren`} startOffset="50%">
            LONG SƠN
          </textPath>
        </text>
        <text textAnchor="middle">
          <textPath href={`#${id}-duoi`} startOffset="50%">
            {text}
          </textPath>
        </text>
        <text className="adm-postmark__day" x="52" y="51" textAnchor="middle">
          {two(date.getDate())}.{two(date.getMonth() + 1)}
        </text>
        <text x="52" y="65" textAnchor="middle">
          {date.getFullYear()}
        </text>
      </g>
    </svg>
  );
}
