import { Clock, ExternalLink, Eye, Loader2, LogOut } from 'lucide-react';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { getAt, isTranslated, locate, nodeAt, setAt } from '../content/model.js';
import { SECTIONS } from '../content/schema.js';
import { ConflictDialog, HistoryDialog, ImagePicker, PublishDialog } from './dialogs.jsx';
import { editText, insertItem, markReviewed, moveItem, removeItem, revert, setMany } from './editing.js';
import { fieldId } from './fields.jsx';
import { Block, openKeysFor } from './forms.jsx';
import Preview from './Preview.jsx';
import SearchBox from './SearchBox.jsx';
import { cls, formatDate } from './ui.jsx';
import { useDeploy, useDraft } from './useDraft.js';

const WIDE = '(min-width: 1120px)';
// Nhớ lựa chọn giữa các lần mở.
const useRemembered = (key, fallback) => {
  const [value, set] = useState(() => localStorage.getItem(`ls_admin_${key}`) || fallback);
  return [
    value,
    (next) => {
      localStorage.setItem(`ls_admin_${key}`, next);
      set(next);
    },
  ];
};

function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const query = window.matchMedia(WIDE);
    const update = () => setWide(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return wide;
}

// Chỗ trên trang ứng với một ô (xem SECTIONS trong schema.js).
function anchorFor(doc, path) {
  const block = locate(path)?.block;
  if (!block) return null;
  const parts = path.split('.');
  const index = parts.findIndex((part) => /^\d+$/.test(part));
  if (index < 0 || !block.at.item) return block.at;
  const list = getAt(doc, parts.slice(0, index).join('.'));
  const at = block.at.item(Number(parts[index]), list.length);
  return at.map ? { ...at, id: list[at.point]?.id } : at;
}

export default function Editor({ user, mode, onSignedOut, onLogout }) {
  const draft = useDraft(onSignedOut);
  const { base, doc, update, photos, changes, issues } = draft;
  const deploy = useDeploy(base, draft.releasePhotos);
  const wide = useWide();

  const [sectionId, setSectionId] = useState(() => window.location.hash.slice(1) || SECTIONS[0].id);
  const section = SECTIONS.find((s) => s.id === sectionId) || SECTIONS[0];
  const [opened, setOpened] = useState(() => new Set());
  const [lang, setLang] = useState('vi');
  const [device, setDevice] = useRemembered('device', 'phone');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [target, setTarget] = useState({ at: section.blocks[0].at });
  const [dialog, setDialog] = useState(null); // { kind: 'publish' | 'history' | 'images', ... }
  const [toast, setToast] = useState(null);
  const [showMissing, setShowMissing] = useState(false);
  const [published, setPublished] = useState(false);
  const jumpRef = useRef(null);
  const navRef = useRef(null);
  const [, redraw] = useReducer((n) => n + 1, 0);
  const docRef = useRef(doc);
  docRef.current = doc;
  const isLoaded = Boolean(doc);

  const openSection = useCallback((id) => {
    setSectionId(id);
    window.history.replaceState(null, '', `#${id}`);
  }, []);

  // still: ô này vừa được bấm ngay trong khung xem thử, chỗ cần xem đang ở trước mắt nên khung không cuộn.
  const look = useCallback((path, still = false) => {
    const value = getAt(docRef.current, path);
    const node = nodeAt(path);
    const shown = node && isTranslated(node) ? value?.vi : value;
    const mark = node?.kind === 'image' ? { src: value } : typeof shown === 'string' ? { text: shown } : undefined;
    setTarget((now) => (now?.path === path ? now : { path, at: anchorFor(docRef.current, path), mark, still }));
  }, []);

  // Nhảy tới một ô: đổi mục, mở các lớp bên ngoài, cuộn tới, đặt con trỏ vào.
  const jump = useCallback(
    ({ path, lang: where }) => {
      const { section: to } = locate(path);
      openSection(to.id);
      setOpened((now) => new Set([...now, ...openKeysFor(docRef.current, path)]));
      setPreviewOpen(false);
      setDialog(null);
      jumpRef.current = { path, lang: where || 'vi' };
      redraw(); // ô có thể đang hiện sẵn, không có gì đổi: vẫn phải vẽ lại để effect dưới chạy
    },
    [openSection]
  );

  // Màn nhỏ thì dãy mục nằm ngang và cả trang cuộn chứ không riêng cột giữa: đổi mục thì kéo dãy tới
  // mục đó, trang về đầu.
  useEffect(() => {
    navRef.current?.querySelector('[aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
    if (!jumpRef.current) window.scrollTo(0, 0);
  }, [section.id, isLoaded]);

  useEffect(() => {
    const to = jumpRef.current;
    const field = to && document.getElementById(fieldId(to.path));
    if (!field) return;
    jumpRef.current = null;
    field.scrollIntoView({ block: 'center' });
    const input = document.getElementById(`${fieldId(to.path)}-${to.lang}`) || field.querySelector('textarea, input, button');
    input?.focus({ preventScroll: true });
    field.classList.remove('is-found');
    void field.offsetWidth; // chạy lại hiệu ứng nhấp nháy
    field.classList.add('is-found');
  });

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(timer);
  }, [toast]);

  const actions = useMemo(
    () => ({
      look,
      show: (block) => {
        setTarget({ at: block.at });
        setPreviewOpen(true);
      },
      toggle: (key, path) => {
        setOpened((now) => {
          const next = new Set(now);
          if (!next.delete(key)) next.add(key);
          return next;
        });
        look(path);
      },
      edit: (path, where, value) => update((d) => editText(d, base.doc, path, where, value)),
      set: (path, value) => update((d) => setAt(d, path, value)),
      place: (path, at) => update((d) => setMany(d, path.slice(0, path.lastIndexOf('.')), at)),
      revert: (path) => update((d) => revert(d, base.doc, path)),
      reviewed: (path) => update((d) => markReviewed(d, path)),
      add: (path, node) => {
        const items = getAt(docRef.current, path) || [];
        const first = Object.keys(node.item.fields).find((key) => node.item.fields[key].kind === 'text');
        update((d) => insertItem(d, path, items.length, node.blank(items)));
        requestAnimationFrame(() => jump({ path: `${path}.${items.length}.${first}` })); // đợi vẽ xong phần tử mới
      },
      move: (path, from, to) => update((d) => moveItem(d, path, from, to)),
      remove: (path, index) => {
        const item = getAt(docRef.current, path)[index];
        const node = nodeAt(path);
        update((d) => removeItem(d, path, index));
        setToast({ text: `Đã xoá ${node.title?.(item) || node.noun}.`, label: 'Lấy lại', run: () => update((d) => insertItem(d, path, index, item)) });
      },
      browse: (path, node) => setDialog({ kind: 'images', path, node }),
      async addImage(path, node, file) {
        const { path: src, width, height, small } = await draft.addPhoto(file, node.size);
        actions.putImage(path, src, { width, height });
        return { width, small };
      },
      putImage: (path, src, size) => {
        const [parent, key] = [path.slice(0, path.lastIndexOf('.')), path.slice(path.lastIndexOf('.') + 1)];
        const hasSize = nodeAt(parent).fields.width?.partOf === key; // logo cần biết kích thước ảnh
        update((d) => (hasSize ? setMany(d, parent, { [key]: src, ...size }) : setAt(d, path, src)));
      },
    }),
    [base, update, look, jump, draft.addPhoto]
  );

  // Ô còn trống của phần tử vừa thêm chỉ báo đỏ sau khi đã bấm Xuất bản, để không la mắng khi đang nhập dở.
  const problems = useMemo(() => {
    const map = new Map();
    for (const issue of issues) {
      if (issue.missing && !showMissing) continue;
      map.set(issue.path, { any: issue.message, ...map.get(issue.path), [issue.lang || 'any']: issue.message });
    }
    return map;
  }, [issues, showMissing]);

  const onPick = useCallback(
    (hit) => {
      look(hit.path, true);
      jump(hit);
    },
    [look, jump]
  );

  if (draft.error && !doc) {
    return (
      <div className="adm-gate">
        <h1>Chưa mở được nội dung</h1>
        <p>{draft.error}</p>
        <button type="button" className="adm-btn adm-btn--main" onClick={draft.load}>
          Thử lại
        </button>
      </div>
    );
  }
  if (!doc) {
    return (
      <div className="adm-gate" role="status">
        <Loader2 className="adm-spin" size={22} aria-hidden /> Đang mở nội dung
      </div>
    );
  }

  const ctx = { doc, base, problems, actions, photos, opened };
  const count = (id) => changes.filter((c) => locate(c.path)?.section.id === id).length;
  const status = !draft.canSave
    ? ['wrong', 'Trình duyệt không cho lưu nháp. Đừng đóng trang trước khi xuất bản.']
    : deploy === 'late'
      ? ['wrong', 'Bản mới nhất vẫn chưa lên trang. Vào Vercel xem bản dựng gần đây có lỗi không.']
      : deploy === 'waiting'
        ? ['busy', 'Đang đưa lên trang']
        : published && deploy === 'live' && !changes.length
          ? ['done', 'Đã lên trang']
          : ['', changes.length ? 'Bản nháp đã lưu trên máy này' : `Cập nhật gần nhất: ${formatDate(base.date)}`];

  const publishButton = (
    <button
      type="button"
      className="adm-btn adm-btn--main"
      disabled={!changes.length}
      onClick={() => {
        setShowMissing(true);
        setDialog({ kind: 'publish' });
      }}
    >
      Xuất bản{changes.length > 0 && <span className="adm-count">{changes.length}</span>}
    </button>
  );
  const showPreview = wide || previewOpen;
  const search = <SearchBox doc={doc} onPick={jump} />;

  return (
    <div className={cls('adm', `has-${device}`)}>
      <header className="adm-top">
        <div className="adm-top__brand">
          <img src="/images/brand/logo-doan-tncs-hcm.webp" alt="" width="26" height="29" />
          <span>
            Long Sơn <small>Quản lý nội dung</small>
          </span>
        </div>
        {wide && search}
        <p className={cls('adm-status', `is-${status[0]}`)} role="status">
          {status[0] === 'busy' && <Loader2 className="adm-spin" size={14} aria-hidden />}
          {status[1]}
        </p>
        {!wide && (
          <button type="button" className="adm-btn" onClick={() => setPreviewOpen(true)}>
            <Eye size={16} aria-hidden /> Xem thử
          </button>
        )}
        {publishButton}
      </header>

      <nav ref={navRef} className="adm-nav" aria-label="Các phần của trang">
        {!wide && search}
        <ul>
          {SECTIONS.map(({ id, title }) => (
            <li key={id}>
              <button
                type="button"
                className={cls('adm-nav__item', id === section.id && 'is-on')}
                aria-current={id === section.id ? 'true' : undefined}
                onClick={() => {
                  openSection(id);
                  setTarget({ at: SECTIONS.find((s) => s.id === id).blocks[0].at });
                }}
              >
                {title}
                {count(id) > 0 && (
                  <span className="adm-count" title={`${count(id)} thay đổi`}>
                    {count(id)}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
        <div className="adm-nav__foot">
          <button type="button" className="adm-link" onClick={() => setDialog({ kind: 'history' })}>
            <Clock size={15} aria-hidden /> Các lần xuất bản
          </button>
          <a className="adm-link" href="/" target="_blank" rel="noreferrer">
            <ExternalLink size={15} aria-hidden /> Mở trang
          </a>
          {mode === 'local' ? (
            <span className="adm-nav__user">{user.name}</span>
          ) : (
            <button type="button" className="adm-link" onClick={onLogout} title={user.email}>
              <LogOut size={15} aria-hidden /> Đăng xuất ({user.name})
            </button>
          )}
        </div>
      </nav>

      <main className="adm-main" key={section.id}>
        <h1>{section.title}</h1>
        {section.blocks.map((block) => (
          <Block key={block.title} block={block} ctx={ctx} />
        ))}
      </main>

      {showPreview && (
        <Preview
          doc={doc}
          photos={photos}
          kind={section.view || 'page'}
          lang={lang}
          setLang={setLang}
          device={device}
          setDevice={setDevice}
          target={target}
          onPick={onPick}
          onClose={wide ? null : () => setPreviewOpen(false)}
        />
      )}

      {draft.conflicts.length > 0 && <ConflictDialog key={draft.conflicts[0].path + draft.conflicts[0].lang} draft={draft} />}
      {dialog?.kind === 'publish' && !draft.conflicts.length && (
        <PublishDialog
          draft={draft}
          mode={mode}
          onJump={jump}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            setShowMissing(false);
            setPublished(true);
          }}
        />
      )}
      {dialog?.kind === 'history' && (
        <HistoryDialog
          draft={draft}
          onClose={() => setDialog(null)}
          onRestored={(row) => {
            setDialog(null);
            setToast({ text: `Đã mở bản ${formatDate(row.date)} thành bản nháp. Bấm Xuất bản để dùng lại bản này.` });
          }}
        />
      )}
      {dialog?.kind === 'images' && (
        <ImagePicker
          draft={draft}
          current={getAt(doc, dialog.path)}
          onClose={() => setDialog(null)}
          onPick={async (path) => {
            const { path: field } = dialog;
            setDialog(null);
            const img = new Image();
            img.src = photos.get(path)?.url || path;
            await img.decode().catch(() => {});
            actions.putImage(field, path, { width: img.naturalWidth || 1, height: img.naturalHeight || 1 });
          }}
        />
      )}
      {toast && (
        <div className="adm-toast" role="status">
          {toast.text}
          {toast.run && (
            <button
              type="button"
              className="adm-link"
              onClick={() => {
                toast.run();
                setToast(null);
              }}
            >
              {toast.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
