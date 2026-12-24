import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useI18n } from '../i18n/I18nContext';
import '../styles/formation-history.css';

gsap.registerPlugin(ScrollTrigger);

const REST_ANGLES = [-2.2, 3.4, -3.1, 2.8, -2.5, 2.2];
const REST_X_OFFSETS = [0, 18, -16, 15, -14, 12];

// Nhịp đổi mốc: ảnh, chữ và thước năm cùng bắt đầu, cùng xong trong BEAT_S giây.
// Trước 24/12/2026 ảnh bay theo tay cuộn, năm đổi ở giữa chặng, chữ viết thêm 1,6–1,9 giây nữa,
// nên ảnh mới lộ ra trong khi chữ vẫn là của mốc cũ.
// Phần CSS của nhịp này (chữ, dòng năm, ghi chú lề) nằm ở formation-history.css.
const BEAT_S = 0.8;
const INK_CAPTION_S = 0.24; // khớp transition của .fhx-ink-word
// Giữa hai mốc, tấm ảnh trên cùng nhấc nhẹ và thước năm nhích dần theo tay cuộn, báo sắp sang mốc mới.
const CARD_LEAD = 0.022;
const RAIL_LEAD = 0.7;
// Chú thích viết tay bên lề từng trang sổ (song ngữ, thứ tự trang = thứ tự beats).
const JOURNAL_PAGES = [
  {
    notes: [
      {
        pos: 'tl',
        text: { vi: 'Rạch đước ven ba nhánh sông', en: 'Mangrove creeks along three river branches' },
        arrow: 'down-right',
      },
      {
        pos: 'br',
        text: {
          vi: 'Rừng đước, bần, sú, vẹt — nơi cò trắng và tôm cua trú ngụ',
          en: 'Đước, bần, sú and vẹt mangroves — home to white egrets, shrimp and crabs',
        },
        arrow: 'up-left',
      },
    ],
    doodle: 'birds',
    sketches: {
      left: '/images/history/sketch-nui-nua.webp',
      corner: '/images/history/sketch-mangrove-leaf.webp',
      right: '/images/history/sketch-reeds-water.webp',
    },
  },
  {
    notes: [
      {
        pos: 'tl',
        text: { vi: 'Ghe buồm cập bến chân núi Nứa', en: 'Sailboats landing at the foot of Nứa Mountain' },
        arrow: 'down-right',
      },
      {
        pos: 'bl',
        text: {
          vi: '* Ông Trần đi chân đất, mặc áo bà ba đen',
          en: '* Ông Trần went barefoot and wore a black áo bà ba',
        },
        compact: true,
      },
      {
        pos: 'br',
        text: {
          vi: 'Ghe Sấm: thuyền buồm lớn vượt biển, nay còn lưu tại Nhà Thuyền',
          en: 'Ghe Sấm: a large seagoing sailboat, still kept today in the Nhà Thuyền (Boat House)',
        },
        arrow: 'up-left',
      },
    ],
    doodle: 'sail',
    sketches: {
      left: '/images/history/sketch-ghe-sam.webp',
      corner: '/images/history/sketch-folded-map.webp',
      right: '/images/history/sketch-oar.webp',
    },
  },
  {
    notes: [
      {
        pos: 'tr',
        text: { vi: 'Ruộng muối phơi nắng gió', en: 'Salt fields drying in sun and wind' },
        arrow: 'down-left',
      },
      {
        pos: 'bl',
        text: {
          vi: 'Khai hoang chân núi Nứa, dựng nhà sàn gỗ lập nên ấp Bà Trao xưa',
          en: 'Clearing the foot of Nứa Mountain and building wooden stilt houses: the old Bà Trao hamlet',
        },
        arrow: 'up-right',
      },
    ],
    doodle: 'salt',
    sketches: {
      left: '/images/history/sketch-coconut-isle.webp',
      corner: '/images/history/sketch-mangrove-leaf.webp',
      right: '/images/history/sketch-rope-knot.webp',
    },
  },
  {
    notes: [
      {
        pos: 'tl',
        text: { vi: 'Mái ngói âm dương Nhà Lớn 1910', en: 'Yin-yang tiled roofs of Nhà Lớn, 1910' },
        arrow: 'down-right',
      },
      {
        pos: 'tr',
        text: { vi: '~ 2 ha · kiến trúc gỗ quý', en: '~ 2 ha · precious-timber architecture' },
        compact: true,
      },
      {
        pos: 'br',
        text: {
          vi: 'Gồm Nhà Thánh, trường học, chợ — Di tích Quốc gia năm 1991',
          en: 'With the Nhà Thánh, a school and a market — a National Relic since 1991',
        },
        arrow: 'up-left',
      },
    ],
    doodle: 'star',
    sketches: {
      left: '/images/history/sketch-lantern.webp',
      corner: '/images/history/sketch-folded-map.webp',
      right: '/images/history/sketch-nui-nua.webp',
    },
  },
];

const NoteArrow = ({ dir }) => {
  if (dir === 'down-right') {
    return (
      <svg className="fhx-note-arrow" viewBox="0 0 56 34" fill="none" aria-hidden="true">
        <path className="fhx-arrow-shaft" pathLength="100" d="M4 6 C 22 4, 38 13, 49 29" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path className="fhx-arrow-head" pathLength="100" d="M42 26 L 50 30 L 51 21" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (dir === 'down-left') {
    return (
      <svg className="fhx-note-arrow" viewBox="0 0 56 34" fill="none" aria-hidden="true">
        <path className="fhx-arrow-shaft" pathLength="100" d="M52 6 C 34 4, 18 13, 7 29" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path className="fhx-arrow-head" pathLength="100" d="M14 26 L 6 30 L 5 21" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (dir === 'up-right') {
    return (
      <svg className="fhx-note-arrow fhx-note-arrow--up" viewBox="0 0 50 34" fill="none" aria-hidden="true">
        <path className="fhx-arrow-shaft" pathLength="100" d="M6 28 C 22 28, 36 18, 43 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path className="fhx-arrow-head" pathLength="100" d="M36 8 L 43.5 4.5 L 44.5 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg className="fhx-note-arrow fhx-note-arrow--up" viewBox="0 0 50 34" fill="none" aria-hidden="true">
      <path className="fhx-arrow-shaft" pathLength="100" d="M44 28 C 28 28, 14 18, 7 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path className="fhx-arrow-head" pathLength="100" d="M14 8 L 6.5 4.5 L 5.5 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

const DOODLE_ZIG_PATH =
  'M -12 18 L 32 -12 L -14 48 L 68 -10 L -10 78 L 106 -8 L 18 96 L 136 8 L 62 98 L 146 46 L 104 98';

const MarginDoodle = ({ type, eraIdx, isActive, isPast }) => {
  const maskId = `fhxDoodleZig-${eraIdx}`;
  const stateCls = `${isActive ? 'is-active' : ''} ${isPast ? 'is-past' : ''}`;
  const posCls = type === 'salt' ? 'fhx-doodle--br' : type === 'star' ? 'fhx-doodle--bl' : 'fhx-doodle--tr';
  const vb =
    type === 'birds' ? '0 0 132 76' : type === 'sail' ? '0 0 128 84' : type === 'salt' ? '0 0 132 74' : '0 0 132 82';

  let artwork = null;
  if (type === 'birds') {
    artwork = (
      <>
        <ellipse cx="98" cy="46" rx="22" ry="11" fill="rgba(116, 134, 102, 0.14)" />
        <ellipse cx="38" cy="24" rx="16" ry="8" fill="rgba(156, 66, 43, 0.08)" />
        <path d="M12 24 Q19 15 26 22 Q33 15 41 24" stroke="#4D3E31" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M48 13 Q53 7 58 12 Q63 7 69 13" stroke="#4D3E31" strokeWidth="1.05" strokeLinecap="round" />
        <path d="M28 36 Q33 31 38 35 Q43 31 48 36" stroke="#9C422B" strokeWidth="1.0" strokeLinecap="round" opacity="0.72" />
        <path d="M76 58 C 86 48, 98 38, 118 28" stroke="#4D3E31" strokeWidth="1.25" strokeLinecap="round" />
        <path d="M90 45 C 84 37, 86 30, 93 29 C 95 36, 94 42, 90 45 Z" stroke="#4D3E31" strokeWidth="1.0" fill="rgba(116, 134, 102, 0.18)" />
        <path d="M103 37 C 102 28, 108 22, 115 24 C 113 31, 108 36, 103 37 Z" stroke="#4D3E31" strokeWidth="1.0" fill="rgba(116, 134, 102, 0.18)" />
        <path d="M97 44 C 106 42, 114 44, 118 50 C 110 51, 102 49, 97 44 Z" stroke="#4D3E31" strokeWidth="1.0" fill="rgba(116, 134, 102, 0.15)" />
        <path d="M18 63 Q46 58 74 63 Q96 66 118 61" stroke="#4D3E31" strokeWidth="0.95" strokeLinecap="round" opacity="0.48" />
        <path d="M36 69 Q62 66 90 70" stroke="#9C422B" strokeWidth="0.85" strokeLinecap="round" opacity="0.42" />
      </>
    );
  } else if (type === 'sail') {
    artwork = (
      <>
        <path d="M58 14 C 78 22, 88 38, 92 52 L 58 52 Z" fill="rgba(186, 112, 74, 0.16)" />
        <path d="M40 24 C 48 31, 52 41, 54 51 L 40 51 Z" fill="rgba(186, 112, 74, 0.11)" />
        <path d="M16 18 Q21 13 26 17 Q31 13 36 18" stroke="#4D3E31" strokeWidth="1.0" strokeLinecap="round" opacity="0.7" />
        <path d="M58 9 L 58 56 M40 20 L 40 55" stroke="#4D3E31" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M58 13 C 79 21, 90 36, 93 52 L 58 52" stroke="#4D3E31" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M40 23 C 49 30, 53 40, 55 51 L 40 51" stroke="#4D3E31" strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M59 24 Q71 27 79 31 M59 34 Q74 37 86 41 M59 44 Q75 46 90 48" stroke="#4D3E31" strokeWidth="0.8" opacity="0.6" />
        <path d="M24 56 Q60 66 102 54 L 94 64 Q60 70 31 64 Z" stroke="#4D3E31" strokeWidth="1.25" strokeLinejoin="round" fill="rgba(90, 75, 61, 0.08)" />
        <path d="M12 70 Q38 66 64 71 Q88 74 114 68" stroke="#4D3E31" strokeWidth="0.95" strokeLinecap="round" opacity="0.55" />
        <path d="M26 77 Q58 74 96 78" stroke="#9C422B" strokeWidth="0.9" strokeLinecap="round" opacity="0.5" />
      </>
    );
  } else if (type === 'salt') {
    artwork = (
      <>
        <circle cx="102" cy="18" r="11" fill="rgba(206, 152, 82, 0.2)" />
        <path d="M18 52 L38 26 L58 52 Z M50 52 L74 20 L98 52 Z" fill="rgba(232, 224, 206, 0.55)" />
        <circle cx="102" cy="18" r="6" stroke="#9C422B" strokeWidth="1.05" opacity="0.72" />
        <path d="M102 7 V10 M102 26 V29 M91 18 H94 M110 18 H113 M94 11 L96 13 M108 23 L110 25" stroke="#9C422B" strokeWidth="0.95" strokeLinecap="round" opacity="0.65" />
        <path d="M16 52 L38 25 L59 52" stroke="#4D3E31" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M49 52 L74 19 L99 52" stroke="#4D3E31" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M38 26 L46 51 M74 20 L84 51 M78 34 L88 37 M81 42 L92 45" stroke="#4D3E31" strokeWidth="0.85" opacity="0.52" />
        <path d="M8 53 Q62 50 122 54" stroke="#4D3E31" strokeWidth="1.05" strokeLinecap="round" />
        <path d="M22 61 Q54 59 88 62 M44 67 Q74 65 104 68" stroke="#9C422B" strokeWidth="0.85" strokeLinecap="round" opacity="0.5" />
      </>
    );
  } else {
    artwork = (
      <>
        <path d="M18 39 Q46 33 66 15 Q86 33 114 39 Z" fill="rgba(156, 66, 43, 0.16)" />
        <path d="M12 40 Q42 35 66 13 Q90 35 120 40" stroke="#4D3E31" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M22 40 H110" stroke="#4D3E31" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M44 29 L38 39 M55 22 L52 39 M66 15 V39 M77 22 L80 39 M88 29 L94 39" stroke="#9C422B" strokeWidth="0.8" opacity="0.58" />
        <path d="M30 40 V62 M46 40 V62 M58 40 V62 M74 40 V62 M86 40 V62 M102 40 V62" stroke="#4D3E31" strokeWidth="1.15" strokeLinecap="round" />
        <path d="M58 47 H74" stroke="#4D3E31" strokeWidth="1.1" />
        <path d="M16 62 H116 M24 68 H108" stroke="#4D3E31" strokeWidth="1.05" strokeLinecap="round" opacity="0.72" />
        <path d="M36 74 Q66 71 96 75" stroke="#9C422B" strokeWidth="0.85" strokeLinecap="round" strokeDasharray="3 4" opacity="0.55" />
      </>
    );
  }

  return (
    <svg className={`fhx-doodle ${posCls} ${stateCls}`} viewBox={vb} fill="none" aria-hidden="true">
      <defs>
        <mask id={maskId}>
          <path
            className="fhx-zigzag-path"
            pathLength="100"
            d={DOODLE_ZIG_PATH}
            stroke="#FFFFFF"
            strokeWidth="26"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>{artwork}</g>
    </svg>
  );
};

const JournalLoopTrail = () => (
  <svg className="fhx-loop-trail" viewBox="0 0 180 58" fill="none" aria-hidden="true">
    <path
      d="M 6 38 C 36 42, 58 26, 74 16 C 88 8, 92 24, 78 28 C 64 32, 66 14, 84 18 C 106 23, 134 36, 172 28"
      stroke="rgba(90, 75, 61, 0.42)"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeDasharray="2.5 5"
    />
    <path
      d="M 166 24 L 173 28 L 167 33"
      stroke="rgba(156, 66, 43, 0.58)"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const PaperclipIcon = () => (
  <svg className="fhx-paperclip" viewBox="0 0 28 58" fill="none" aria-hidden="true">
    <path
      d="M19 14 V40 C19 46.5 14 51 8.5 51 C3.5 51 2 46.5 2 41 V11 C2 5.5 6.5 2 11.5 2 C16.5 2 20 6 20 11.5 V36 C20 39.5 17.5 42 14.2 42 C11 42 9 39.5 9 36 V14"
      stroke="#6E5D4F"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
  </svg>
);

const ZigZagSketch = ({ src, maskId }) => (
  <svg className="fhx-sketch-svg" viewBox="0 0 220 150" fill="none" aria-hidden="true">
    <defs>
      <mask id={maskId}>
        <path
          className="fhx-zigzag-path"
          pathLength="100"
          d="M -14 20 L 42 -14 L -16 54 L 88 -12 L -12 92 L 136 -10 L -6 130 L 184 -8 L 32 162 L 222 12 L 78 166 L 236 56 L 128 168 L 238 102 L 178 168"
          stroke="#FFFFFF"
          strokeWidth="36"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </mask>
    </defs>
    <image
      href={src}
      x="6"
      y="6"
      width="208"
      height="138"
      preserveAspectRatio="xMidYMid meet"
      mask={`url(#${maskId})`}
    />
  </svg>
);

const ArrowIcon = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <path
      d="M3 8h9.5M8.5 4l4 4-4 4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ZoomIcon = () => (
  <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
    <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
    <path d="M10.5 10.5L14 14M7 5v4M5 7h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

const DATELINE_PLACES = {
  vi: ['Long Sơn,', 'Chân núi Nứa,', 'Ấp Bà Trao,', 'Long Sơn,'],
  en: ['Long Sơn,', 'Foot of Nứa Mountain,', 'Bà Trao hamlet,', 'Long Sơn,'],
};

const formatEra = (era) => String(era || '').replace(/\s*-\s*/g, ' – ');
// Dòng ngày tháng kiểu nhật ký: "Long Sơn, trước năm 1900" / "Long Sơn, before 1900".
const formatDatelineYear = (era, lang) => {
  const clean = formatEra(era);
  if (lang === 'en') {
    if (/^Before\s+/i.test(clean)) return clean.replace(/^Before\s+/i, 'before ');
    return clean;
  }
  if (/^Trước\s+/i.test(clean)) return clean.replace(/^Trước\s+/i, 'trước năm ');
  if (/^Năm\s+/i.test(clean)) return clean.replace(/^Năm\s+/i, 'năm ');
  return clean;
};

const noteText = (note, lang) =>
  typeof note.text === 'string' ? note.text : note.text?.[lang] || note.text?.vi || '';

// Chữ hiện lần lượt như đang viết: từ đầu bắt đầu ở giây `from`, từ cuối bắt đầu ở giây `to`.
// Bước giữa hai từ tự co theo số từ, nên câu dài hay ngắn đều viết xong đúng nhịp.
const renderHandwrittenWords = (text, from, to) =>
  String(text || '')
    .split(/\s+/)
    .filter(Boolean)
    .map((word, idx, words) => (
      <span
        key={`${word}-${idx}`}
        className="fhx-ink-word"
        style={{ '--ink-delay': `${(from + ((to - from) * idx) / Math.max(1, words.length - 1)).toFixed(3)}s` }}
      >
        {word}
      </span>
    ));

const FormationHistory = memo(function FormationHistory({
  beats = [],
  onOpenAltView,
  onOpenDossier,
  dossierLabel,
}) {
  const sectionRef = useRef(null);
  const triggerRef = useRef(null);
  const cardRefs = useRef([]);
  const progressRailRef = useRef(null);
  const { lang, t } = useI18n();
  const datelinePlaces = DATELINE_PLACES[lang] || DATELINE_PLACES.vi;
  const [active, setActive] = useState(0);
  const [lightboxBeat, setLightboxBeat] = useState(null);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 960px)').matches : true
  );
  const count = beats.length;
  // Mobile cũng dùng chồng ảnh sticky như desktop (bố cục dọc trong CSS).
  // Chỉ mobile bật giảm chuyển động mới về danh sách đọc thẳng.
  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const useDeck = isDesktop || !reducedMotion;

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 960px)');
    const onChange = (e) => setIsDesktop(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!lightboxBeat) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxBeat(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxBeat]);

  useEffect(() => {
    if (!useDeck || count === 0 || !sectionRef.current) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Mobile: thước thời gian nằm ngang, chồng ảnh xoè hẹp hơn cho vừa bề ngang màn.
    const railAxis = isDesktop ? 'scaleY' : 'scaleX';
    const spread = isDesktop ? 1 : 0.5;
    const depthStep = isDesktop ? 12 : 9;
    const lastStep = Math.max(1, count - 1);

    // Đang hiện tới đâu (số thực, đơn vị là mốc): shown do GSAP đưa tới mốc mới, lead nhích theo tay cuộn.
    const shown = { card: 0, rail: 0 };
    const lead = { card: 0, rail: 0 };
    let target = 0;
    let beatTween = null;
    // Đổi khổ màn thì dựng lại từ mốc đầu; onRefresh bên dưới đưa về đúng mốc đang xem.
    setActive(0);

    const draw = () => {
      const cardStep = shown.card + lead.card;
      const railRatio = (shown.rail + lead.rail) / lastStep;
      if (progressRailRef.current) {
        progressRailRef.current.style.transform = `${railAxis}(${Math.max(0.02, Math.min(1, railRatio)).toFixed(4)})`;
      }

      cardRefs.current.forEach((el, i) => {
        if (!el) return;
        const baseRot = REST_ANGLES[i % REST_ANGLES.length];
        const delta = cardStep - i;

        if (prefersReduced) {
          el.style.opacity = i === target ? '1' : '0';
          el.style.transform = `translate3d(0, 0, 0) rotate(${baseRot}deg)`;
          el.style.zIndex = String(count - i);
          return;
        }

        if (delta <= 0) {
          const depth = Math.min(3, -delta);
          const scale = 1 - depth * 0.032;
          const yOff = depth * depthStep;
          const xOff = depth * (REST_X_OFFSETS[i % REST_X_OFFSETS.length] * 0.72 * spread);
          el.style.opacity = '1';
          el.style.transform = `translate3d(${xOff.toFixed(1)}px, ${yOff.toFixed(1)}px, 0) rotate(${baseRot}deg) scale(${scale.toFixed(3)})`;
          el.style.zIndex = String(count - i);
        } else {
          const t = Math.min(1, delta);
          const ease = 1 - Math.pow(1 - t, 2.2);
          const dir = i % 2 === 0 ? -1 : 1;
          // Desktop: ảnh cũ bay lên. Mobile: rút sang ngang, vì dòng năm và thước năm nằm ngay
          // trên chồng ảnh, bay lên sẽ che mất.
          const move = isDesktop
            ? `${(dir * ease * 42).toFixed(1)}px, ${(-ease * 165).toFixed(1)}%`
            : `${(dir * ease * 128).toFixed(1)}%, ${(-ease * 9).toFixed(1)}%`;
          const rot = baseRot + dir * ease * (isDesktop ? 7 : 11);
          el.style.opacity = t >= 0.995 ? '0' : '1';
          el.style.transform = `translate3d(${move}, 0) rotate(${rot.toFixed(2)}deg) scale(${(1 - ease * 0.04).toFixed(3)})`;
          el.style.zIndex = String(count + 2 - i);
        }
      });
    };

    const onScroll = (progress) => {
      const exact = progress * lastStep;
      const next = Math.min(count - 1, Math.round(exact));
      const ahead = Math.max(0, exact - next); // 0 → 0.5: đã cuộn quá mốc hiện tại bao nhiêu
      const changed = next !== target;
      const nextLead = { card: ahead * CARD_LEAD, rail: ahead * RAIL_LEAD };

      if (prefersReduced) {
        target = next;
        shown.card = next;
        shown.rail = exact;
      } else {
        if (changed) {
          target = next;
          // Bù phần nhích để ảnh và thước chạy tiếp từ đúng chỗ đang đứng, không giật.
          shown.card += lead.card - nextLead.card;
          shown.rail += lead.rail - nextLead.rail;
          beatTween?.kill();
          beatTween = gsap.to(shown, {
            card: next,
            rail: next,
            duration: BEAT_S,
            ease: 'power1.inOut',
            onUpdate: draw,
          });
        }
        Object.assign(lead, nextLead);
      }

      if (changed) setActive(next);
      draw();
    };

    draw();

    const st = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => onScroll(self.progress),
      onRefresh: (self) => onScroll(self.progress),
    });

    triggerRef.current = st;
    return () => {
      st.kill();
      beatTween?.kill();
      triggerRef.current = null;
    };
  }, [isDesktop, useDeck, count]);

  const goTo = useCallback(
    (idx) => {
      const st = triggerRef.current;
      if (!st || count <= 1) return;
      const ratio = idx / (count - 1);
      const y = st.start + ratio * (st.end - st.start);
      window.scrollTo({ top: y, behavior: 'smooth' });
    },
    [count]
  );

  if (count === 0) return null;

  const actions = (
    <div className="fhx-actions">
      {typeof onOpenAltView === 'function' && (
        <button type="button" className="fhx-alt" onClick={onOpenAltView}>
          <svg
            className="fhx-alt-loop"
            viewBox="0 0 240 52"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M18 40 C 66 47, 178 46, 224 34 C 237 29, 236 14, 214 9 C 166 2, 54 4, 16 14 C 3 18, 4 35, 26 41"
              stroke="currentColor"
              strokeWidth="1.35"
              strokeLinecap="round"
              pathLength="100"
            />
          </svg>
          <span className="fhx-alt-label">{t('history.altView')}</span>
          <svg className="fhx-alt-arrow" viewBox="0 0 28 16" fill="none" aria-hidden="true">
            <path
              d="M2 9.5 C 9 8.5, 17 7.5, 25 8"
              stroke="currentColor"
              strokeWidth="1.35"
              strokeLinecap="round"
            />
            <path
              d="M19.5 4.2 L 25.5 8 L 20 12.2"
              stroke="currentColor"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}
    </div>
  );

  if (!useDeck) {
    return (
      <section className="fhx-stack" aria-label={t('general.historyLabel')}>
        {beats.map((b) => (
          <article key={b.id} className="fhx-stack-item">
            <figure className="fhx-stack-fig">
              <img
                src={b.photo || b.mobileImage}
                alt={b.photoAlt || b.title}
                loading="lazy"
                decoding="async"
              />
            </figure>
            <p className="fhx-era-mobile">{formatEra(b.era)}</p>
            <h3 className="fhx-title">{b.title}</h3>
            <p className="fhx-caption">{b.caption}</p>
          </article>
        ))}
        {actions}
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      className="fhx"
      style={{ '--fhx-count': count }}
      aria-label={t('general.historyLabel')}
    >
      <div className="fhx-stage">
        <div className="fhx-inner">
          <div className="fhx-left">
            <div className="fhx-era-display" aria-live="polite">
              {beats.map((b, i) => (
                <div
                  key={b.id}
                  className={`fhx-era-big ${i === active ? 'is-active' : ''} ${i < active ? 'is-past' : ''}`}
                  aria-hidden={i !== active}
                >
                  <span className="fhx-dateline-place">{datelinePlaces[i] || 'Long Sơn,'}</span>
                  <span className="fhx-dateline-year">{formatDatelineYear(b.era, lang)}</span>
                </div>
              ))}
            </div>

            <div className="fhx-timeline-wrap">
              <div className="fhx-timeline-rail" aria-hidden="true">
                <div ref={progressRailRef} className="fhx-timeline-fill" />
              </div>
              <ol className="fhx-index" aria-label={t('history.indexLabel')}>
                {beats.map((b, i) => (
                  <li key={b.id}>
                    <button
                      type="button"
                      className={`fhx-index-btn ${i === active ? 'is-active' : ''} ${i < active ? 'is-passed' : ''}`}
                      aria-current={i === active ? 'step' : undefined}
                      onClick={() => goTo(i)}
                    >
                      <span className="fhx-index-dot" aria-hidden="true" />
                      <span className="fhx-index-era">{formatEra(b.era)}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
            <JournalLoopTrail />
            <div className="fhx-sketch-inline fhx-sketch-inline--left" aria-hidden="true">
              {JOURNAL_PAGES.map((page, i) => (
                <div
                  key={`sk-l-${i}`}
                  className={`fhx-sketch-item fhx-sketch-item--era-${i} ${i === active ? 'is-active' : ''} ${i < active ? 'is-past' : ''}`}
                >
                  <ZigZagSketch src={page.sketches.left} maskId={`fhxZig-l-${i}`} />
                </div>
              ))}
            </div>
          </div>

          <div className="fhx-deck-col">
            {JOURNAL_PAGES.map((page, eraIdx) =>
              (page.notes || [])
                .filter((n) => n.pos === 'tl' || n.pos === 'tr')
                .map((note, idx) => (
                  <div
                    key={`nt-t-${eraIdx}-${note.pos}-${idx}`}
                    className={`fhx-margin-note fhx-margin-note--${note.pos} ${note.compact ? 'is-compact' : ''} ${eraIdx === active ? 'is-active' : ''} ${eraIdx < active ? 'is-past' : ''}`}
                    aria-hidden="true"
                  >
                    {note.pos === 'tr' && note.arrow && <NoteArrow dir={note.arrow} />}
                    <span className="fhx-margin-note__text">{noteText(note, lang)}</span>
                    {note.pos === 'tl' && note.arrow && <NoteArrow dir={note.arrow} />}
                  </div>
                ))
            )}

            <div className="fhx-deck">
              {beats.map((b, i) => {
                const isCurrent = i === active;
                return (
                  <figure
                    key={b.id}
                    ref={(el) => {
                      cardRefs.current[i] = el;
                    }}
                    className={`fhx-card ${isCurrent ? 'is-active' : ''}`}
                    onClick={isCurrent ? () => setLightboxBeat(b) : undefined}
                    role={isCurrent ? 'button' : undefined}
                    tabIndex={isCurrent ? 0 : -1}
                    aria-label={isCurrent ? t('history.zoomPhoto', { title: b.title }) : undefined}
                    onKeyDown={
                      isCurrent
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setLightboxBeat(b);
                            }
                          }
                        : undefined
                    }
                  >
                    <span className={`fhx-washi-tape fhx-washi-tape--era-${i % 4}`} aria-hidden="true" />
                    {i % 2 === 0 && <PaperclipIcon />}
                    <div className="fhx-card-img-wrap">
                      <img
                        src={b.photo || b.mobileImage}
                        alt={isCurrent ? b.photoAlt || b.title : ''}
                        decoding="async"
                        loading={i < 2 ? 'eager' : 'lazy'}
                      />
                      {isCurrent && (
                        <span className="fhx-card-zoom" aria-hidden="true">
                          <ZoomIcon />
                        </span>
                      )}
                    </div>
                  </figure>
                );
              })}
            </div>

            {JOURNAL_PAGES.map((page, eraIdx) =>
              (page.notes || [])
                .filter((n) => n.pos === 'bl' || n.pos === 'br')
                .map((note, idx) => (
                  <div
                    key={`nt-b-${eraIdx}-${note.pos}-${idx}`}
                    className={`fhx-margin-note fhx-margin-note--${note.pos} ${note.compact ? 'is-compact' : ''} ${eraIdx === active ? 'is-active' : ''} ${eraIdx < active ? 'is-past' : ''}`}
                    aria-hidden="true"
                  >
                    {note.pos === 'br' && note.arrow && <NoteArrow dir={note.arrow} />}
                    <span className="fhx-margin-note__text fhx-margin-note__text--bottom">
                      {noteText(note, lang)}
                    </span>
                    {note.pos === 'bl' && note.arrow && <NoteArrow dir={note.arrow} />}
                  </div>
                ))
            )}

            {JOURNAL_PAGES.map((page, eraIdx) =>
              page.doodle ? (
                <MarginDoodle
                  key={`doodle-${eraIdx}`}
                  type={page.doodle}
                  eraIdx={eraIdx}
                  isActive={eraIdx === active}
                  isPast={eraIdx < active}
                />
              ) : null
            )}
          </div>

          <div className="fhx-right">
            <div className="fhx-copy-stack" aria-live="polite">
              {beats.map((b, i) => (
                <div
                  key={b.id}
                  className={`fhx-copy ${i === active ? 'is-active' : ''} ${i < active ? 'is-past' : ''}`}
                  aria-hidden={i !== active}
                >
                  <h3 className="fhx-title">
                    <span className="fhx-title-words">
                      {renderHandwrittenWords(b.title, 0, BEAT_S * 0.3)}
                    </span>
                    <svg
                      className="fhx-title-underline"
                      viewBox="0 0 220 12"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 8.5 C 58 3.2, 138 10.5, 217 5.2"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        pathLength="100"
                      />
                    </svg>
                  </h3>
                  <p className="fhx-caption">
                    {renderHandwrittenWords(b.caption, 0.04, BEAT_S - INK_CAPTION_S)}
                  </p>
                </div>
              ))}
            </div>

            {actions}

            <div className="fhx-sketch-inline fhx-sketch-inline--right" aria-hidden="true">
              {JOURNAL_PAGES.map((page, i) => (
                <div
                  key={`sk-r-${i}`}
                  className={`fhx-sketch-item fhx-sketch-item--era-${i} ${i === active ? 'is-active' : ''} ${i < active ? 'is-past' : ''}`}
                >
                  <ZigZagSketch src={page.sketches.right} maskId={`fhxZig-r-${i}`} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {lightboxBeat &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fhx-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={lightboxBeat.title}
            onClick={() => setLightboxBeat(null)}
          >
            <button
              type="button"
              className="fhx-lightbox-close"
              onClick={() => setLightboxBeat(null)}
              aria-label={t('history.closePhoto')}
            >
              ×
            </button>
            <figure className="fhx-lightbox-fig" onClick={(e) => e.stopPropagation()}>
              <img
                src={lightboxBeat.photo || lightboxBeat.mobileImage}
                alt={lightboxBeat.photoAlt || lightboxBeat.title}
              />
              <figcaption className="fhx-lightbox-cap">
                <span className="fhx-lightbox-era">{formatEra(lightboxBeat.era)}</span>
                <span>{lightboxBeat.photoAlt || lightboxBeat.title}</span>
              </figcaption>
            </figure>
          </div>,
          document.body
        )}
    </section>
  );
});

export default FormationHistory;
