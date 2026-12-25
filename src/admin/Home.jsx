// Trang tổng quan: giờ ở đảo, việc đang chờ, lối tắt, các phần của trang, các lần xuất bản gần đây.
import { ArrowRight, CalendarPlus, Images, Languages, Link2, Loader2, MapPinned, PenLine, Route, Soup, TriangleAlert } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { dayInfo, festivalText, lunarDateText, nowMs } from '../components/footer/nowText.js';
import { getAt, locate, nodeAt } from '../content/model.js';
import { SECTIONS } from '../content/schema.js';
import { translate } from '../i18n/ui.js';
import { fmtClock, vnParts } from '../shared/skyClock.js';
import { coverOf, iconOf } from './sections.js';
import { bareLinks, trailOf, waiting } from './todo.js';
import { Avatar, cls, formatDate, TornEdge } from './ui.jsx';

const IslandNow = lazy(() => import('./IslandNow.jsx'));
const t = (key, vars) => translate('vi', key, vars);

const greetingAt = (hour) => {
  if (hour >= 4 && hour < 11) return 'Chào buổi sáng';
  if (hour >= 11 && hour < 13) return 'Chào buổi trưa';
  if (hour >= 13 && hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
};

// Giờ hiện tại, đổi khi sang phút mới và khi quay lại thẻ đang mở dở.
function useNow() {
  const [ms, setMs] = useState(nowMs);
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      clearTimeout(timer);
      setMs(nowMs());
      timer = setTimeout(tick, 60040 - (nowMs() % 60000));
    };
    const onShow = () => !document.hidden && tick();
    tick();
    document.addEventListener('visibilitychange', onShow);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onShow);
    };
  }, []);
  return ms;
}

// doc: bản đang chạy, không phải bản nháp, vì nháp có thể có ngày lễ mới điền dở.
function Hello({ doc, name }) {
  const ms = useNow();
  const festivals = doc.siteFooter.festivals.map((f) => ({ ...f, name: f.name?.vi }));
  const { minute } = vnParts(ms);
  const { lunar, festival } = dayInfo(ms, festivals);
  return (
    <header className="adm-hello">
      <div className="adm-hello__island">
        <Suspense fallback={null}>
          <IslandNow ms={ms} />
        </Suspense>
        <TornEdge />
      </div>
      <div className="adm-hello__note">
        <h1>
          {greetingAt(Math.floor(minute / 60))}
          {name && `, ${name}`}
        </h1>
        <p className="adm-hello__now">
          Ở Long Sơn đang là {fmtClock(minute)}, {lunarDateText(lunar, t).replace(/^./, (c) => c.toLowerCase())}
        </p>
        <p>{festivalText(festival, festivals, t)}</p>
      </div>
    </header>
  );
}

const listed = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} và ${names.at(-1)}` : names[0]);

// Mỗi việc: { tone, icon, title, note, label, run }. Không có label thì chỉ để biết.
function useTodo({ doc, changes, issues, deploy, onJump, onPublish }) {
  const todo = useMemo(() => ({ ...waiting(doc), links: bareLinks(doc) }), [doc]);
  const sections = [...new Set(changes.map((c) => locate(c.path)?.section.title).filter(Boolean))];
  return [
    deploy === 'late' && { tone: 'wrong', icon: TriangleAlert, title: 'Bản mới nhất vẫn chưa lên trang', note: 'Vào Vercel xem bản dựng gần đây có lỗi không.' },
    deploy === 'waiting' && { tone: 'busy', icon: Loader2, title: 'Bản mới đang lên trang', note: 'Trang được dựng lại, sau ít phút khách mới thấy.' },
    issues.length > 0 && { tone: 'wrong', icon: TriangleAlert, title: `${issues.length} chỗ phải sửa trước khi xuất bản`, note: `${trailOf(doc, issues[0].path)}: ${issues[0].message}`, label: issues.length > 1 ? 'Tới chỗ đầu tiên' : 'Tới chỗ đó', run: () => onJump(issues[0]) },
    changes.length > 0 && { tone: 'main', icon: PenLine, title: `${changes.length} thay đổi chưa xuất bản`, note: `Nằm ở ${listed(sections)}. Khách chưa thấy.`, label: 'Xem lại', run: onPublish },
    todo.stale.length > 0 && { tone: 'warn', icon: Languages, title: `${todo.stale.length} câu tiếng Anh cần xem lại`, note: 'Tiếng Việt đã đổi sau lần dịch trước.', label: 'Xem lại', run: () => onJump(todo.stale[0]) },
    todo.untranslated.length > 0 && { tone: 'warn', icon: Languages, title: `${todo.untranslated.length} câu chưa có bản Anh`, note: 'Bản tiếng Anh đang hiện tạm câu tiếng Việt.', label: 'Dịch', run: () => onJump(todo.untranslated[0]) },
    todo.links.length > 0 && { tone: 'warn', icon: Link2, title: `${listed(todo.links.map((l) => l.name))} chưa dẫn tới trang riêng`, note: 'Nút đang mở trang chủ của dịch vụ. Chưa có trang thì để trống, nút sẽ ẩn.', label: 'Điền liên kết', run: () => onJump(todo.links[0]) },
  ].filter(Boolean);
}

function Todo({ jobs, isLive }) {
  return (
    <section className="adm-card">
      <h2>Việc đang chờ</h2>
      {jobs.length ? (
        <ul className="adm-todo">
          {jobs.map(({ tone, icon: Icon, title, note, label, run }) => (
            <li key={title} className={`is-${tone}`}>
              <span className="adm-todo__icon">
                <Icon className={cls(tone === 'busy' && 'adm-spin')} size={18} aria-hidden />
              </span>
              <p>
                <strong>{title}</strong> {note}
              </p>
              {label && (
                <button type="button" className="adm-btn" onClick={run}>
                  {label}
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="adm-calm">
          <img src="/images/history/sketch-lantern.webp" alt="" />
          <p>
            Không có việc gì đang chờ.
            {isLive && ' Khách đang xem đúng bản mới nhất.'}
          </p>
        </div>
      )}
    </section>
  );
}

const SHORTCUTS = [
  { icon: MapPinned, label: 'Thêm điểm bản đồ', add: 'waypoints' },
  { icon: Soup, label: 'Thêm món lên mâm xoay', add: 'culinaryShowcase.landSpread.dishes' },
  { icon: CalendarPlus, label: 'Thêm ngày lễ', add: 'siteFooter.festivals' },
  { icon: Route, label: 'Sửa lịch trình một ngày', to: 'dayItinerary' },
  { icon: Images, label: 'Đổi ảnh đầu trang', to: 'hero.image' },
  { icon: Link2, label: 'Sửa liên kết mạng xã hội', to: 'socialLinks.0.href' },
];

function Shortcuts({ doc, actions, onJump }) {
  return (
    <section className="adm-card">
      <h2>Làm nhanh</h2>
      <ul className="adm-quick">
        {SHORTCUTS.map(({ icon: Icon, label, add, to }) => {
          const node = add && nodeAt(add);
          const isFull = node && getAt(doc, add).length >= node.max;
          return (
            <li key={label}>
              <button type="button" disabled={isFull} title={isFull ? `Đã đủ ${node.max} ${node.noun}` : undefined} onClick={() => (add ? actions.add(add, node) : onJump({ path: to }))}>
                <Icon size={18} aria-hidden /> {label}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Places({ doc, photos, counts, onOpen }) {
  return (
    <section>
      <h2>Các phần của trang</h2>
      <ul className="adm-places">
        {SECTIONS.map((section) => {
          const Icon = iconOf(section.id);
          return (
            <li key={section.id}>
              <button type="button" className="adm-polaroid" onClick={() => onOpen(section.id)}>
                <img src={coverOf(section, doc, photos)} alt="" loading="lazy" />
                <strong>
                  <Icon size={17} aria-hidden /> {section.title}
                </strong>
                <span>{section.about}</span>
                {counts[section.id] > 0 && <em>{counts[section.id]} thay đổi</em>}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Recent({ rows, onHistory }) {
  if (rows?.length === 0) return null;
  return (
    <section className="adm-card">
      <h2>Các lần xuất bản gần đây</h2>
      <ol className="adm-recent" aria-busy={!rows}>
        {(rows?.slice(0, 4) || [null, null, null]).map((row, i) =>
          row ? (
            <li key={row.commit}>
              <Avatar name={row.by} />
              <p>
                <strong>{row.title}</strong> {row.by}, {formatDate(row.date)}
              </p>
            </li>
          ) : (
            <li key={i} className="adm-bone" />
          )
        )}
      </ol>
      {rows && (
        <button type="button" className="adm-link" onClick={onHistory}>
          Xem tất cả, mở lại bản cũ <ArrowRight size={15} aria-hidden />
        </button>
      )}
    </section>
  );
}

export default function Home({ draft, deploy, name, counts, recent, actions, onOpen, onJump, onPublish, onHistory }) {
  const { base, doc, photos, changes, issues } = draft;
  const jobs = useTodo({ doc, changes, issues, deploy, onJump, onPublish });
  return (
    <main className="adm-main is-home">
      <Hello doc={base.doc} name={name} />
      <div className="adm-home__pair">
        <Todo jobs={jobs} isLive={deploy === 'live'} />
        <Shortcuts doc={doc} actions={actions} onJump={onJump} />
      </div>
      <Places doc={doc} photos={photos} counts={counts} onOpen={onOpen} />
      <Recent rows={recent} onHistory={onHistory} />
    </main>
  );
}
