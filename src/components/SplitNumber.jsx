import { memo } from 'react';
import { useI18n } from '../i18n/I18nContext';

const SYMBOL_REEL_POOL = ['+', '−', '×', '÷', '~', '–'];
// Ô đơn vị cũng "quay" như số: chạy qua vài đơn vị khác rồi dừng ở đơn vị thật (phần tử cuối).
const UNIT_REEL_MAP = {
  'km²': ['m²', 'ha', 'km', 'm', 'km²'],
  ha: ['m²', 'km²', 'm', 'km', 'ha'],
  km: ['m', 'ha', 'giờ', 'km²', 'km'],
  m: ['cm', 'km', 'ha', 'km²', 'm'],
  'giờ': ['giây', 'phút', 'ngày', 'km', 'giờ'],
  'dòng sông': ['kênh', 'rạch', 'vịnh', 'cửa biển', 'dòng sông'],
  // Bản tiếng Anh
  hrs: ['sec', 'min', 'days', 'km', 'hrs'],
  rivers: ['canals', 'creeks', 'bays', 'inlets', 'rivers'],
};
// "km" dùng chung cho cả hai ngôn ngữ nhưng cuộn của nó có chữ "giờ": bản tiếng Anh thay bằng "hrs".
const UNIT_REEL_OVERRIDES = {
  en: { km: ['m', 'ha', 'hrs', 'km²', 'km'] },
};

const SplitNumber = memo(function SplitNumber({ text }) {
  const { lang } = useI18n();
  let reelCounter = 0;
  const tokens =
    String(text || '').match(
      /dòng sông|rivers|hrs|km²|ha|km|giờ|\bm\b|[0-9]|[~+\-–*\/÷×·,]|[^\s0-9~+\-–*\/÷×·,]+|\s+/g
    ) || [String(text || '')];

  return (
    <span className="char-ledger" aria-label={text}>
      {tokens.map((tok, idx) => {
        const isDigit = /^[0-9]$/.test(tok);
        const isMathSymbol = /^[~+\-–*\/÷×·]$/.test(tok);
        const isUnit = Object.prototype.hasOwnProperty.call(UNIT_REEL_MAP, tok);

        if (!isDigit && !isMathSymbol && !isUnit) {
          return (
            <span key={idx} className="char-static" aria-hidden="true">
              {tok.replace(/ /g, '\u00A0')}
            </span>
          );
        }

        const isEven = reelCounter % 2 === 0;
        const orderIndex = reelCounter;
        reelCounter += 1;

        let steps;
        if (isDigit) {
          const target = Number(tok);
          steps = [
            (target + 6) % 10,
            (target + 7) % 10,
            (target + 8) % 10,
            (target + 9) % 10,
            target,
          ];
        } else if (isUnit) {
          steps = UNIT_REEL_OVERRIDES[lang]?.[tok] || UNIT_REEL_MAP[tok];
        } else {
          const others = SYMBOL_REEL_POOL.filter((s) => s !== tok);
          const offset = orderIndex % others.length;
          steps = [
            others[offset % others.length],
            others[(offset + 1) % others.length],
            others[(offset + 2) % others.length],
            others[(offset + 3) % others.length],
            tok,
          ];
        }

        const reelCells = isEven ? [...steps].reverse() : steps;

        return (
          <span
            key={idx}
            className={`digit-reel-window ${isUnit ? 'is-unit' : ''}`}
            aria-hidden="true"
          >
            <span
              className="digit-reel-strip"
              data-dir={isEven ? 'down' : 'up'}
              data-order={orderIndex}
            >
              {reelCells.map((cell, sIdx) => (
                <span key={sIdx} className="digit-reel-cell">
                  {cell}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
});

export default SplitNumber;
