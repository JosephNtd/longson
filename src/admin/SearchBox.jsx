// Tìm chữ trong toàn bộ nội dung, không cần gõ dấu. Hữu ích nhất khi một con số xuất hiện ở nhiều nơi
// (độ cao Núi Nứa, năm dựng Nhà Lớn...): thấy hết để sửa cho đồng bộ. Gõ tên một phần thì có luôn lối đi
// tới đó. Chưa gõ gì thì liệt kê các câu cần xem lại bản Anh.
import { CornerDownRight, Search } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { eachField, isTranslated, locate } from '../content/model.js';
import { SECTIONS } from '../content/schema.js';
import { fold } from './editing.js';
import { waiting } from './todo.js';

const MAX = 60;
const text = (value) => (Array.isArray(value) ? value.join(' ') : value || '');
const tidy = (query) => fold(query.trim().replace(/\s+/g, ' '));

function search(doc, query) {
  const want = tidy(query);
  const found = [];
  eachField(doc, ({ path, node, value, trail }) => {
    if (node.kind !== 'text' && node.kind !== 'lines') return;
    for (const lang of isTranslated(node) ? ['vi', 'en'] : ['vi']) {
      const words = text(isTranslated(node) ? value?.[lang] : value).normalize('NFC');
      const at = fold(words).indexOf(want);
      if (at < 0 || !locate(path)) continue; // không khối nào chứa ô này thì bấm vào cũng không có chỗ để tới
      const chars = [...words];
      const from = Math.max(0, at - 28);
      found.push({
        path,
        lang,
        trail,
        before: (from ? '…' : '') + chars.slice(from, at).join(''),
        hit: chars.slice(at, at + want.length).join(''),
        after: chars.slice(at + want.length, at + want.length + 60).join(''),
      });
    }
  });
  return found;
}

// Phần và khối có tên khớp: { section, index } (không có index là cả phần).
const places = (query) => {
  const want = tidy(query);
  return SECTIONS.flatMap((section) => [
    ...(fold(section.title).includes(want) ? [{ section }] : []),
    ...section.blocks.flatMap((block, index) => (fold(block.title).includes(want) ? [{ section, index }] : [])),
  ]).slice(0, 5);
};

function Rows({ rows, onPick }) {
  return rows.slice(0, MAX).map((row, i) => (
    <button key={`${row.path}-${row.lang}-${i}`} type="button" className="adm-search__row" onClick={() => onPick(row)}>
      <span className="adm-search__where">
        {[locate(row.path)?.section.title, ...row.trail].join(' › ')}
        {row.lang === 'en' && <span className="adm-tag is-en">EN</span>}
      </span>
      <span className="adm-search__text">
        {row.before}
        {row.hit && <mark>{row.hit}</mark>}
        {row.after}
      </span>
    </button>
  ));
}

// onPick(ô): nhảy tới một ô. onGo(mã phần, thứ tự khối): mở một phần. autoFocus: vừa bấm nút tìm trên điện thoại.
export default function SearchBox({ doc, onPick, onGo, autoFocus }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const inputRef = useRef(null);
  const asked = useDeferredValue(query);
  const enough = asked.trim().length > 1;
  const found = useMemo(() => (open && enough ? search(doc, asked) : []), [open, enough, doc, asked]);
  const ways = useMemo(() => (open && enough ? places(asked) : []), [open, enough, asked]);
  const todo = useMemo(() => (open && !enough ? waiting(doc) : null), [open, enough, doc]);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current.focus();
        inputRef.current.select();
      }
    };
    const onDown = (event) => !boxRef.current.contains(event.target) && setOpen(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, []);

  const leave = (go) => {
    setOpen(false);
    go();
  };
  const pick = (row) => leave(() => onPick(row));
  const walk = (event) => {
    if (event.key === 'Escape') {
      setOpen(false);
      inputRef.current.blur();
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const stops = [inputRef.current, ...boxRef.current.querySelectorAll('.adm-search__row')];
    const next = stops.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1);
    stops[Math.max(0, Math.min(stops.length - 1, next))].focus();
  };

  return (
    <div className="adm-search" ref={boxRef} role="search" onKeyDown={walk}>
      <Search size={17} aria-hidden />
      <input
        ref={inputRef}
        type="search"
        value={query}
        placeholder="Tìm chữ, hoặc tên phần cần sửa"
        aria-label="Tìm chữ trên trang"
        spellCheck={false}
        autoFocus={autoFocus}
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
      />
      {!query && <kbd aria-hidden="true">Ctrl K</kbd>}
      {open && (
        <div className="adm-search__panel">
          {enough ? (
            <>
              {ways.map(({ section, index }) => (
                <button key={`${section.id}-${index}`} type="button" className="adm-search__row is-way" onClick={() => leave(() => onGo(section.id, index))}>
                  <CornerDownRight size={16} aria-hidden />
                  {[section.title, section.blocks[index]?.title].filter(Boolean).join(' › ')}
                </button>
              ))}
              <p className="adm-search__count" role="status">
                {found.length ? `${found.length} chỗ có “${asked.trim()}”` : `Không có chỗ nào ghi “${asked.trim()}”`}
              </p>
              <Rows rows={found} onPick={pick} />
              {found.length > MAX && <p className="adm-search__count">Còn {found.length - MAX} chỗ nữa, gõ thêm chữ để thu hẹp.</p>}
            </>
          ) : (
            <>
              <p className="adm-search__count">Gõ từ hai ký tự, không cần dấu.</p>
              {todo?.stale.length > 0 && <p className="adm-search__count">Bản Anh cần xem lại: {todo.stale.length}</p>}
              <Rows rows={todo?.stale || []} onPick={pick} />
              {todo?.untranslated.length > 0 && <p className="adm-search__count">Chưa có bản Anh: {todo.untranslated.length}</p>}
              <Rows rows={todo?.untranslated || []} onPick={pick} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
