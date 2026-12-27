import { memo, useId } from 'react';

// Họa phẩm khắc nét ghe gỗ cửa sông Nam Bộ độ chi tiết cao:
// thân ván gỗ nhiều thớ, mui tre đan có nan, mũi ghe cong truyền thống,
// mái chèo lái, đốm đèn dầu ấm đầu mui và vệt sóng rẽ nước nhiều lớp.
const EstuaryWoodenBoat = memo(function EstuaryWoodenBoat({ mirror = false }) {
  const uid = useId().replace(/:/g, '');
  const lanternId = `boat-lantern-${uid}`;
  const hullId = `boat-hull-${uid}`;
  const roofId = `boat-roof-${uid}`;
  return (
    <svg
      className={`culinary-river-boat-svg culinary-wooden-boat-svg ${mirror ? 'is-mirrored' : ''}`}
      viewBox="0 0 132 58"
      fill="none"
      aria-hidden="true"
    >
      {/* Quầng sáng đèn dầu ấm rất nhỏ đầu mũi ghe */}
      <defs>
        <radialGradient id={lanternId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE1A3" stopOpacity="0.95" />
          <stop offset="42%" stopColor="#D98B45" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#9C422B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={hullId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#5B3A26" />
          <stop offset="45%" stopColor="#3B2418" />
          <stop offset="100%" stopColor="#231610" />
        </linearGradient>
        <linearGradient id={roofId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#CBB187" />
          <stop offset="55%" stopColor="#A6875D" />
          <stop offset="100%" stopColor="#7C613E" />
        </linearGradient>
      </defs>

      {/* Bóng đổ của thân ghe in lên mặt nước cửa sông */}
      <path
        d="M 18 41.5 Q 64 46.5 112 40.5 L 106 45.2 Q 64 49.5 24 45.2 Z"
        fill="rgba(32, 24, 18, 0.14)"
      />

      {/* Sào tre & dây néo nhỏ phía lái */}
      <path
        d="M 24 31.5 L 7 15.5"
        stroke="#4A2E1E"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
      <path
        d="M 103 28.5 L 114 21.5"
        stroke="#5E3C27"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M 80 21.8 Q 97 22.5 112.5 22.4"
        stroke="rgba(58, 38, 25, 0.55)"
        strokeWidth="0.65"
        strokeDasharray="1.8 1.4"
      />

      {/* Mái chèo gỗ gác mạn lái */}
      <path
        d="M 28 31.5 L 14 40.5"
        stroke="#6B462C"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M 13.5 39.2 L 8.2 42.8 Q 7.4 43.6 9 44.2 L 15 41.3 Z"
        fill="#5C3B24"
        stroke="#2F1D13"
        strokeWidth="0.6"
      />

      {/* Khung sườn gỗ mui ghe */}
      <path
        d="M 41 31.5 L 43.5 22.2 M 79 30.8 L 76.5 21.8"
        stroke="#3A2519"
        strokeWidth="1.25"
        strokeLinecap="round"
      />

      {/* Thân mui tre đan cong (có gân nan dọc & đường đan ngang) */}
      <path
        d="M 39.5 25.5 Q 48 16.5 60.5 16.4 Q 73 16.5 81.5 25.2 L 79.2 31.6 Q 60 33.4 40.8 31.8 Z"
        fill={`url(#${roofId})`}
        stroke="#3C281A"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      {/* Nan dọc uốn cong theo nóc mui */}
      <path
        d="M 46.5 29.8 Q 48.2 21.8 51 17.7 M 54 31.4 Q 54.6 22.2 55.6 16.8 M 60.5 32.1 L 60.5 16.5 M 67 31.4 Q 66.4 22.2 65.4 16.8 M 74 29.9 Q 72.4 21.6 69.8 17.6"
        stroke="rgba(62, 41, 24, 0.55)"
        strokeWidth="0.7"
      />
      {/* Đường đan ngang trên mui lá/tre */}
      <path
        d="M 42.2 24.4 Q 60.5 22.5 78.8 24.4 M 41.2 28.1 Q 60.5 26.8 79.8 28.0"
        stroke="rgba(62, 41, 24, 0.34)"
        strokeWidth="0.6"
      />
      {/* Khoảng tối sâu dưới vòm mui */}
      <path
        d="M 41.5 31.8 Q 60 28.5 78.5 31.5 L 78.5 33.6 Q 60 35.1 41.5 33.6 Z"
        fill="rgba(34, 21, 13, 0.72)"
      />

      {/* Sàn khoang mũi & khoang lái */}
      <path
        d="M 21 31.8 L 108 29.2 L 106 32.8 L 24 34.4 Z"
        fill="#7E5637"
        stroke="#2E1C12"
        strokeWidth="0.75"
      />

      {/* Thân ghe gỗ cong truyền thống Nam Bộ */}
      <path
        d="M 10.5 28.5 Q 15 31.5 22 32.4 Q 63 36.8 106.5 29.5 Q 116.5 27.6 122 22.4 L 118.2 27.4 Q 112 34.5 103.5 38.6 Q 63 44.2 24.5 39.6 Q 16.5 38.5 12 31.8 Z"
        fill={`url(#${hullId})`}
        stroke="#1E120C"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />

      {/* Thớ ván gỗ uốn dọc thân ghe */}
      <path
        d="M 16 32.5 Q 63 38.6 112.5 30.8"
        stroke="rgba(218, 184, 136, 0.42)"
        strokeWidth="0.7"
      />
      <path
        d="M 19.5 35.6 Q 63 41.1 107.8 34.2"
        stroke="rgba(218, 184, 136, 0.25)"
        strokeWidth="0.65"
      />
      {/* Điểm nhấn sơn đỏ son đường viền mũi ghe Long Sơn */}
      <path
        d="M 97.5 31.2 Q 111 29.1 119.5 24.2"
        stroke="#9C422B"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      {/* Đường mực nổi mạn ghe & cọc buộc dây */}
      <path
        d="M 10.5 28.5 Q 14.5 31.5 22 32.4 Q 63 36.8 106.5 29.5 Q 116.5 27.6 122 22.4"
        stroke="#1B100A"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <circle cx="111.5" cy="27.2" r="1.25" fill="#1F130C" />

      {/* Đốm đèn dầu ấm trên đầu mũi ghe */}
      <circle cx="114.2" cy="21.5" r="7.5" fill={`url(#${lanternId})`} />
      <circle cx="114.2" cy="21.5" r="1.75" fill="#FFF0C8" stroke="#9C422B" strokeWidth="0.55" />

      {/* Vệt sóng rẽ nước nhiều lớp phía mũi và dọc mạn ghe */}
      <path
        d="M 108 40.2 Q 118 39.2 126.5 37.8"
        stroke="rgba(156, 66, 43, 0.42)"
        strokeWidth="0.95"
        strokeLinecap="round"
      />
      <path
        d="M 4 42.2 Q 26 39.8 49 42.8 T 94 42.2 Q 109 41.2 121 42.8"
        stroke="rgba(25, 27, 25, 0.34)"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <path
        d="M 16 46.8 Q 42 44.8 68 47.2 T 112 45.8"
        stroke="rgba(156, 66, 43, 0.24)"
        strokeWidth="0.85"
        strokeLinecap="round"
      />
      <path
        d="M 32 50.8 Q 58 49.4 84 50.8"
        stroke="rgba(25, 27, 25, 0.16)"
        strokeWidth="0.7"
        strokeLinecap="round"
      />
    </svg>
  );
});

export default EstuaryWoodenBoat;
