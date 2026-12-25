// Một phần của trang: ảnh đầu mục, các khối ô nhập, lối sang phần kế tiếp.
import { ArrowRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SECTIONS } from '../content/schema.js';
import { Block } from './forms.jsx';
import { blockId, coverOf, iconOf } from './sections.js';
import { cls, TornEdge } from './ui.jsx';

const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Khối nào đang ở trước mắt, để thanh bên và dãy khối đánh dấu theo.
export function useSpot(section) {
  // Ghi kèm phần: sang phần khác là số cũ hết giá trị ngay từ lần vẽ đầu, vì phần mới có thể ít khối hơn.
  const [at, setAt] = useState({ section, index: 0 });
  const spot = at.section === section ? at.index : 0;
  const setSpot = useCallback((index) => setAt((now) => (now.section === section && now.index === index ? now : { section, index })), [section]);
  // Vừa bấm chọn một khối: giữ lựa chọn đó trong lúc trang cuộn tới, trang dừng hẳn mới thôi.
  const hold = useRef(0);
  const keep = useCallback(() => {
    clearTimeout(hold.current);
    hold.current = setTimeout(() => {
      hold.current = 0;
    }, 180);
  }, []);

  useEffect(() => {
    setSpot(0);
    if (!section) return undefined;
    let raf = 0;
    const look = () => {
      raf = 0;
      const line = window.innerHeight * 0.4;
      const passed = section.blocks.filter((_, i) => document.getElementById(blockId(section, i))?.getBoundingClientRect().top < line);
      setSpot(Math.max(0, passed.length - 1));
    };
    const onScroll = () => {
      if (hold.current) keep();
      else raf ||= requestAnimationFrame(look);
    };
    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll, { capture: true });
      cancelAnimationFrame(raf);
    };
  }, [section, keep, setSpot]);

  const goTo = useCallback(
    (i) => {
      keep();
      setSpot(i);
      document.getElementById(blockId(section, i))?.scrollIntoView({ behavior: isCalm() ? 'auto' : 'smooth', block: 'start' });
    },
    [section, keep, setSpot]
  );
  return [spot, goTo];
}

// Dãy khối nằm ngang, thay cho phần mở rộng ở thanh bên khi thanh bên thu gọn.
function BlockTabs({ section, spot, onBlock }) {
  const ref = useRef(null);
  useEffect(() => {
    const [row, tab] = [ref.current, ref.current.children[spot]];
    row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.clientWidth) / 2, behavior: isCalm() ? 'auto' : 'smooth' });
  }, [spot]);
  return (
    <div className="adm-tabs" ref={ref} role="group" aria-label={`Các khối của phần ${section.title}`}>
      {section.blocks.map((block, i) => (
        <button key={block.title} type="button" className={cls('adm-tabs__item', i === spot && 'is-here')} aria-current={i === spot ? 'location' : undefined} onClick={() => onBlock(i)}>
          {block.title}
        </button>
      ))}
    </div>
  );
}

export default function SectionPage({ section, ctx, counts, spot, onBlock, hasTabs, onOpen }) {
  const Icon = iconOf(section.id);
  const next = SECTIONS[SECTIONS.indexOf(section) + 1];
  return (
    <main className="adm-main">
      <header className="adm-cover">
        <img src={coverOf(section, ctx.doc, ctx.photos)} alt="" />
        <span className="adm-cover__mark">
          <Icon size={22} aria-hidden />
        </span>
        <div>
          <h1>{section.title}</h1>
          <p>{section.about}</p>
        </div>
        <TornEdge />
      </header>
      {hasTabs && section.blocks.length > 1 && <BlockTabs section={section} spot={spot} onBlock={onBlock} />}
      {section.blocks.map((block, i) => (
        <Block key={block.title} id={blockId(section, i)} block={block} count={counts[`${section.id}/${i}`]} ctx={ctx} />
      ))}
      {next && (
        <button type="button" className="adm-next" onClick={() => onOpen(next.id)}>
          <span>
            Phần tiếp theo <strong>{next.title}</strong>
          </span>
          <ArrowRight size={20} aria-hidden />
        </button>
      )}
    </main>
  );
}
