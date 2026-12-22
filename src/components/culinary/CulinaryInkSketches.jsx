import { memo } from 'react';

const CulinaryInkSketches = memo(function CulinaryInkSketches({ dishId }) {
  if (dishId === 'hau-sua') {
    return (
      <div className="culinary-ink-layer" aria-hidden="true">
        <svg className="culinary-ink-item culinary-ink-item--a" viewBox="0 0 160 140" fill="none">
          <path
            d="M24 88 C16 64, 24 40, 46 28 C68 16, 102 14, 124 26 C142 36, 144 58, 132 78 C118 102, 86 118, 54 114 C36 112, 28 102, 24 88 Z"
            stroke="currentColor"
            strokeWidth="1.35"
          />
          <path
            d="M34 86 C28 66, 36 46, 56 36 C78 25, 108 25, 126 36 M44 92 C40 74, 48 56, 66 46 C86 36, 110 38, 124 48 M54 96 C52 80, 60 66, 76 58 C92 50, 108 52, 118 60"
            stroke="currentColor"
            strokeWidth="0.95"
          />
          <path
            d="M66 88 C62 76, 72 64, 88 60 C102 57, 114 64, 110 76 C106 90, 86 98, 72 94 Z"
            stroke="#9C422B"
            strokeWidth="1.2"
          />
          <path
            d="M30 74 L38 78 M34 62 L44 68 M42 50 L52 58 M54 40 L62 49 M114 84 L122 89 M102 94 L110 100 M86 102 L92 108"
            stroke="currentColor"
            strokeWidth="0.8"
          />
          <circle cx="82" cy="74" r="2.2" fill="#9C422B" />
          <circle cx="94" cy="70" r="1.6" fill="#9C422B" />
          <circle cx="88" cy="82" r="1.4" fill="currentColor" />
        </svg>

        <svg className="culinary-ink-item culinary-ink-item--b" viewBox="0 0 130 120" fill="none">
          <path d="M18 72 A46 46 0 0 1 110 48 Z" stroke="currentColor" strokeWidth="1.3" />
          <path d="M25 68 A39 39 0 0 1 102 48" stroke="currentColor" strokeWidth="0.85" strokeDasharray="3 2" />
          <path
            d="M64 60 L34 54 M64 60 L44 38 M64 60 L60 28 M64 60 L78 30 M64 60 L92 40"
            stroke="currentColor"
            strokeWidth="0.85"
          />
          <ellipse cx="52" cy="50" rx="2.4" ry="1.3" transform="rotate(-35 52 50)" fill="#9C422B" />
          <ellipse cx="70" cy="46" rx="2.4" ry="1.3" transform="rotate(25 70 46)" fill="#9C422B" />
          <path d="M88 64 C98 58, 114 62, 116 74 C106 80, 92 76, 88 64 Z" stroke="currentColor" strokeWidth="1.1" />
          <path d="M90 66 C100 68, 108 70, 114 73" stroke="currentColor" strokeWidth="0.75" />
        </svg>

        <svg className="culinary-ink-item culinary-ink-item--c" viewBox="0 0 130 110" fill="none">
          <path d="M18 92 C42 74, 68 52, 104 22" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
          <path d="M40 74 C34 58, 42 44, 54 42 C56 56, 50 68, 40 74 Z" stroke="currentColor" strokeWidth="1.1" />
          <path d="M42 70 C45 58, 48 50, 52 45" stroke="currentColor" strokeWidth="0.7" />
          <path d="M58 60 C68 62, 82 58, 88 48 C78 44, 66 48, 58 60 Z" stroke="currentColor" strokeWidth="1.1" />
          <path d="M62 58 C70 55, 78 52, 85 49" stroke="currentColor" strokeWidth="0.7" />
          <path d="M74 44 C70 30, 78 18, 90 16 C90 28, 84 38, 74 44 Z" stroke="#9C422B" strokeWidth="1.1" />
          <ellipse cx="32" cy="36" rx="6" ry="4" transform="rotate(-20 32 36)" stroke="currentColor" strokeWidth="1" />
          <path d="M27 36 L37 36" stroke="currentColor" strokeWidth="0.7" />
          <ellipse cx="96" cy="82" rx="5.5" ry="3.8" transform="rotate(18 96 82)" stroke="#9C422B" strokeWidth="1" />
        </svg>

        <svg className="culinary-ink-item culinary-ink-item--d" viewBox="0 0 140 100" fill="none">
          <path
            d="M22 72 C20 64, 28 58, 38 56 L66 44 C70 43, 73 46, 74 50 L44 68 C34 74, 24 76, 22 72 Z"
            stroke="currentColor"
            strokeWidth="1.25"
          />
          <path d="M66 44 L72 41 L78 49 L74 50" stroke="#9C422B" strokeWidth="1.15" />
          <path d="M72 41 L118 22 C122 21, 124 23, 120 27 L78 49" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M32 64 L58 51 M36 67 L60 55" stroke="currentColor" strokeWidth="0.7" />
          <circle cx="38" cy="64" r="1.4" fill="#9C422B" />
          <circle cx="50" cy="58" r="1.4" fill="#9C422B" />
        </svg>
      </div>
    );
  }

  if (dishId === 'so-huyet') {
    return (
      <div className="culinary-ink-layer" aria-hidden="true">
        <svg className="culinary-ink-item culinary-ink-item--a" viewBox="0 0 150 140" fill="none">
          <path
            d="M28 74 C26 44, 48 24, 76 24 C104 24, 126 44, 124 74 C122 102, 100 116, 76 116 C50 116, 30 100, 28 74 Z"
            stroke="currentColor"
            strokeWidth="1.35"
          />
          <path d="M62 24 C68 16, 84 16, 90 24" stroke="currentColor" strokeWidth="1.2" />
          <path
            d="M76 24 L76 116 M74 24 L60 113 M78 24 L92 113 M71 25 L46 105 M81 25 L106 105 M67 27 L36 92 M85 27 L116 92 M63 30 L30 76 M89 30 L122 76"
            stroke="currentColor"
            strokeWidth="0.85"
          />
          <path
            d="M36 62 C50 74, 102 74, 116 62 M34 82 C52 94, 100 94, 118 82"
            stroke="currentColor"
            strokeWidth="0.75"
            strokeDasharray="2 3"
          />
          <path
            d="M14 96 C12 82, 24 72, 38 74 C44 86, 40 102, 26 106 C18 108, 15 102, 14 96 Z"
            stroke="#9C422B"
            strokeWidth="1.15"
          />
        </svg>

        <svg className="culinary-ink-item culinary-ink-item--b" viewBox="0 0 140 130" fill="none">
          <path
            d="M22 96 C26 78, 36 70, 50 66 C64 62, 70 46, 86 36 C100 28, 112 34, 108 48 C104 60, 88 64, 76 74 C64 84, 58 98, 42 104 C28 108, 20 104, 22 96 Z"
            stroke="#9C422B"
            strokeWidth="1.3"
          />
          <path
            d="M42 86 C48 80, 56 80, 60 86 M66 68 C72 62, 80 62, 84 68 M88 48 C92 42, 98 42, 102 48"
            stroke="#9C422B"
            strokeWidth="0.85"
          />
          <path d="M26 42 L74 22" stroke="currentColor" strokeWidth="1" />
          <ellipse cx="36" cy="33" rx="5" ry="2.5" transform="rotate(-25 36 33)" stroke="currentColor" strokeWidth="0.85" />
          <ellipse cx="48" cy="28" rx="5" ry="2.5" transform="rotate(-25 48 28)" stroke="currentColor" strokeWidth="0.85" />
          <ellipse cx="60" cy="23" rx="5" ry="2.5" transform="rotate(-25 60 23)" stroke="currentColor" strokeWidth="0.85" />
          <ellipse cx="42" cy="41" rx="5" ry="2.5" transform="rotate(15 42 41)" stroke="currentColor" strokeWidth="0.85" />
          <ellipse cx="54" cy="36" rx="5" ry="2.5" transform="rotate(15 54 36)" stroke="currentColor" strokeWidth="0.85" />
        </svg>

        <svg className="culinary-ink-item culinary-ink-item--c" viewBox="0 0 110 100" fill="none">
          <path
            d="M20 68 C36 66, 58 54, 78 32 C84 26, 90 30, 84 38 C68 62, 46 78, 20 74 Z"
            stroke="#9C422B"
            strokeWidth="1.25"
          />
          <path d="M81 32 C88 26, 94 22, 98 18" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
          <circle cx="44" cy="26" r="7" stroke="#9C422B" strokeWidth="1.1" />
          <circle cx="44" cy="26" r="2.2" fill="#9C422B" />
          <circle cx="62" cy="18" r="5.5" stroke="currentColor" strokeWidth="1" />
        </svg>

        <svg className="culinary-ink-item culinary-ink-item--d" viewBox="0 0 120 110" fill="none">
          <path d="M56 20 C56 32, 34 42, 34 62 C34 78, 46 86, 60 86 C74 86, 86 78, 86 62 C86 42, 64 32, 64 20" stroke="currentColor" strokeWidth="1.2" />
          <path d="M60 22 C54 42, 48 64, 52 84 M60 22 C66 42, 72 64, 68 84" stroke="currentColor" strokeWidth="0.8" />
          <path d="M46 86 C48 92, 72 92, 74 86" stroke="currentColor" strokeWidth="0.85" />
          <path d="M18 78 C14 68, 22 58, 30 62 C32 72, 26 82, 18 78 Z" stroke="#9C422B" strokeWidth="1.05" />
          <path d="M90 76 C92 66, 102 64, 106 72 C104 82, 94 84, 90 76 Z" stroke="currentColor" strokeWidth="1" />
        </svg>
      </div>
    );
  }

  return (
    <div className="culinary-ink-layer" aria-hidden="true">
      <svg className="culinary-ink-item culinary-ink-item--a" viewBox="0 0 160 140" fill="none">
        <path
          d="M24 98 C16 66, 42 30, 92 20 C112 16, 120 32, 106 54 C88 82, 54 108, 24 98 Z"
          stroke="currentColor"
          strokeWidth="1.35"
        />
        <path
          d="M34 90 C32 66, 52 40, 88 30 M44 86 C44 68, 60 48, 86 40 M56 80 C58 66, 68 54, 84 48"
          stroke="currentColor"
          strokeWidth="0.85"
        />
        <path
          d="M66 112 C62 88, 86 64, 124 56 C138 54, 142 66, 130 82 C116 102, 88 118, 66 112 Z"
          stroke="#9C422B"
          strokeWidth="1.2"
        />
        <path d="M78 104 C82 88, 98 74, 122 66" stroke="#9C422B" strokeWidth="0.8" strokeDasharray="3 2" />
      </svg>

      <svg className="culinary-ink-item culinary-ink-item--b" viewBox="0 0 140 130" fill="none">
        <path d="M22 104 L98 22 M30 110 L106 28" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M22 104 C20 110, 26 114, 30 110" stroke="currentColor" strokeWidth="1.2" />
        <path d="M56 68 C62 66, 66 70, 64 76 M76 46 C82 44, 86 48, 84 54" stroke="currentColor" strokeWidth="0.85" />
        <path d="M46 112 L116 42 M52 118 L122 48" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
        <ellipse cx="34" cy="42" rx="9" ry="5.5" transform="rotate(-30 34 42)" stroke="#9C422B" strokeWidth="1.15" />
        <ellipse cx="34" cy="42" rx="5" ry="2.8" transform="rotate(-30 34 42)" stroke="#9C422B" strokeWidth="0.8" />
        <ellipse cx="54" cy="28" rx="7.5" ry="4.5" transform="rotate(-25 54 28)" stroke="currentColor" strokeWidth="1" />
      </svg>

      <svg className="culinary-ink-item culinary-ink-item--c" viewBox="0 0 120 110" fill="none">
        <path d="M22 90 C44 72, 66 52, 92 24" stroke="currentColor" strokeWidth="1.15" />
        <path d="M44 70 C34 56, 38 42, 52 42 C56 54, 52 64, 44 70 Z" stroke="currentColor" strokeWidth="1.1" />
        <path d="M62 56 C74 58, 86 52, 88 40 C76 38, 66 44, 62 56 Z" stroke="currentColor" strokeWidth="1.1" />
        <path d="M74 42 C68 28, 74 16, 86 16 C90 26, 84 36, 74 42 Z" stroke="#9C422B" strokeWidth="1.1" />
        <path
          d="M24 34 C20 26, 28 20, 36 24 C40 26, 44 26, 48 24 C56 20, 62 28, 56 36 C50 42, 42 40, 38 38 C34 38, 28 40, 24 34 Z"
          stroke="currentColor"
          strokeWidth="1.1"
        />
        <path d="M28 28 L34 35 M34 25 L40 36 M44 26 L50 37 M50 24 L55 32" stroke="currentColor" strokeWidth="0.65" />
      </svg>

      <svg className="culinary-ink-item culinary-ink-item--d" viewBox="0 0 150 100" fill="none">
        <path d="M16 54 C46 64, 102 58, 134 38 C122 64, 98 76, 66 76 C38 76, 22 66, 16 54 Z" stroke="currentColor" strokeWidth="1.25" />
        <path d="M16 54 C44 42, 98 36, 134 38" stroke="currentColor" strokeWidth="1.1" />
        <path d="M44 48 L48 59 M72 44 L76 58 M98 41 L101 52" stroke="currentColor" strokeWidth="0.95" />
        <path d="M68 24 L118 76" stroke="#9C422B" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M112 70 C118 72, 126 80, 124 86 C118 88, 110 80, 112 70 Z" stroke="#9C422B" strokeWidth="1.05" />
        <path d="M14 84 C44 80, 74 86, 104 80" stroke="currentColor" strokeWidth="0.8" strokeDasharray="4 3" />
      </svg>
    </div>
  );
});

export default CulinaryInkSketches;
