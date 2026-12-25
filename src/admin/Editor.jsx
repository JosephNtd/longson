import { CircleCheck, Eye, Loader2, Menu, PanelRightOpen, Search, Stamp, TriangleAlert, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { getAt, isTranslated, locate, nodeAt, setAt } from '../content/model.js';
import { SECTIONS } from '../content/schema.js';
import { api } from './api.js';
import { ConflictDialog, HistoryDialog, ImagePicker, PublishDialog } from './dialogs.jsx';
import { editText, insertItem, markReviewed, moveItem, removeItem, revert, setMany } from './editing.js';
import { fieldId } from './fields.jsx';
import { openKeysFor } from './forms.jsx';
import Gate from './Gate.jsx';
import Home from './Home.jsx';
import Preview from './Preview.jsx';
import PublishProgress from './PublishProgress.jsx';
import SearchBox from './SearchBox.jsx';
import SectionPage, { useSpot } from './SectionPage.jsx';
import { blockId, HOME } from './sections.js';
import Sidebar from './Sidebar.jsx';
import { cls, Drawer, formatDate } from './ui.jsx';
import { useDeploy, useDraft } from './useDraft.js';
import { useScreen } from './useScreen.js';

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

// Các lần xuất bản gần đây cho trang tổng quan: chỉ hỏi khi cần, mỗi bản một lần.
function useRecent({ base, attempt }, isNeeded) {
  const [recent, setRecent] = useState({});
  const commit = base?.commit;
  useEffect(() => {
    if (!isNeeded || !commit || recent.commit === commit) return;
    const keep = (rows) => setRecent({ commit, rows });
    attempt(api.history).then(keep, () => keep([]));
  }, [isNeeded, commit, recent.commit, attempt]);
  return recent.rows;
}

function Status({ draft, deploy, published }) {
  const { base, changes, canSave } = draft;
  const [tone, text] = !canSave
    ? ['wrong', 'Trình duyệt không cho lưu nháp. Đừng đóng trang trước khi xuất bản.']
    : deploy === 'late'
      ? ['wrong', 'Bản mới nhất vẫn chưa lên trang. Vào Vercel xem bản dựng gần đây có lỗi không.']
      : deploy === 'waiting'
        ? ['busy', 'Đang đưa lên trang']
        : published && deploy === 'live' && !changes.length
          ? ['done', 'Đã lên trang']
          : changes.length
            ? ['draft', 'Bản nháp đã lưu trên máy này']
            : ['idle', `Cập nhật gần nhất: ${formatDate(base.date)}`];
  const Icon = { wrong: TriangleAlert, busy: Loader2, done: CircleCheck }[tone];
  return (
    <p className={`adm-status is-${tone}`} role="status">
      {Icon && <Icon className={cls(tone === 'busy' && 'adm-spin')} size={16} aria-hidden />}
      {text}
    </p>
  );
}

// Khung trống hiện trong lúc tải nội dung, đúng hình trang sắp mở nên không giật.
const Skeleton = ({ isBeside }) => (
  <>
    <div className="adm-top" />
    <div className="adm-main" role="status">
      <span className="adm-hidden">Đang mở nội dung</span>
      <div className="adm-cover adm-bone" />
      <div className="adm-block adm-bone" />
      <div className="adm-block adm-bone" />
    </div>
    {isBeside && <div className="adm-preview" />}
  </>
);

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
  const screen = useScreen();
  const isPhone = screen === 'phone';
  const isWide = screen === 'laptop' || screen === 'desktop'; // khung xem thử đứng cạnh form thay vì mở đè lên

  const [sectionId, setSectionId] = useState(() => window.location.hash.slice(1));
  const section = SECTIONS.find((s) => s.id === sectionId); // không có: đang ở trang tổng quan
  const [spot, goToBlock] = useSpot(section);
  const recent = useRecent(draft, !section);
  const [opened, setOpened] = useState(() => new Set());
  const [lang, setLang] = useState('vi');
  const [device, setDevice] = useRemembered('device', 'phone');
  const [beside, setBeside] = useRemembered('preview', 'on'); // màn rộng: khung xem thử đang bày hay đã cất
  const [picking, setPicking] = useRemembered('pick', 'on');
  const [previewOpen, setPreviewOpen] = useState(false); // màn hẹp: khung xem thử đang mở đè lên trang
  const openPreview = useCallback(() => (isWide ? setBeside('on') : setPreviewOpen(true)), [isWide]);
  const [target, setTarget] = useState({ at: (section || SECTIONS[0]).blocks[0].at });
  const [dialog, setDialog] = useState(null); // { kind: 'publish' | 'history' | 'images' | 'menu', ... }
  const [searching, setSearching] = useState(false); // điện thoại: ô tìm đang mở
  const [toast, setToast] = useState(null);
  const [showMissing, setShowMissing] = useState(false);
  const [published, setPublished] = useState(null); // { count, open }: vừa xuất bản mấy thay đổi, tấm báo còn mở không
  const jumpRef = useRef(null);
  const [, redraw] = useReducer((n) => n + 1, 0);
  const docRef = useRef(doc);
  docRef.current = doc;
  const isLoaded = Boolean(doc);

  const openSection = useCallback((id) => {
    setSectionId(id);
    if (window.location.hash !== `#${id}`) window.history.pushState(null, '', `#${id}`);
  }, []);

  // Nút Quay lại của trình duyệt: về phần vừa mở trước đó.
  useEffect(() => {
    const back = () => {
      setSectionId(window.location.hash.slice(1));
      setPreviewOpen(false);
      setDialog((now) => (now?.kind === 'menu' ? null : now));
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);

  // still: ô này vừa được bấm ngay trong khung xem thử, chỗ cần xem đang ở trước mắt nên khung không cuộn.
  const look = useCallback((path, still = false) => {
    const value = getAt(docRef.current, path);
    const node = nodeAt(path);
    const shown = node && isTranslated(node) ? value?.vi : value;
    const mark = node?.kind === 'image' ? { src: value } : typeof shown === 'string' ? { text: shown } : undefined;
    setTarget((now) => (now?.path === path ? now : { path, at: anchorFor(docRef.current, path), mark, still }));
  }, []);

  // Nhảy tới một ô: đổi mục, mở các lớp bên ngoài, cuộn tới, đặt con trỏ vào. line: dòng thứ mấy của ô nhiều dòng.
  const jump = useCallback(
    ({ path, lang: where, line }) => {
      const { section: to } = locate(path);
      openSection(to.id);
      setOpened((now) => new Set([...now, ...openKeysFor(docRef.current, path)]));
      setPreviewOpen(false);
      setDialog(null);
      setSearching(false);
      jumpRef.current = { path, box: `${where || 'vi'}${line ? `-${line}` : ''}` };
      redraw(); // ô có thể đang hiện sẵn, không có gì đổi: vẫn phải vẽ lại để effect dưới chạy
    },
    [openSection]
  );

  // Trên điện thoại cả trang cuộn chứ không riêng cột giữa: đổi phần thì về đầu trang.
  useEffect(() => {
    if (!jumpRef.current) window.scrollTo(0, 0);
  }, [section, isLoaded]);

  useEffect(() => {
    const to = jumpRef.current;
    if (to?.block) {
      jumpRef.current = null;
      document.getElementById(to.block)?.scrollIntoView();
      return;
    }
    const field = to && document.getElementById(fieldId(to.path));
    if (!field) return;
    jumpRef.current = null;
    field.scrollIntoView({ block: 'center' });
    const input = document.getElementById(`${fieldId(to.path)}-${to.box}`) || field.querySelector('textarea, input') || field.querySelector('button');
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
        openPreview();
      },
      open: (path) => jump({ path: `${path}.${Object.keys(nodeAt(path).fields).find((key) => nodeAt(`${path}.${key}`).kind === 'text')}` }),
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
    [base, update, look, jump, openPreview, draft.addPhoto]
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

  const closeProgress = useCallback(() => setPublished((now) => ({ ...now, open: false })), []);

  // Số thay đổi theo mã phần, và theo từng khối ("mã phần/thứ tự").
  const counts = useMemo(() => {
    const all = {};
    for (const { path } of changes) {
      const at = locate(path);
      for (const key of at ? [at.section.id, `${at.section.id}/${at.index}`] : []) all[key] = (all[key] || 0) + 1;
    }
    return all;
  }, [changes]);

  if (draft.error && !doc) {
    return (
      <Gate title="Chưa mở được nội dung">
        <p>{draft.error}</p>
        <button type="button" className="adm-btn adm-btn--main" onClick={draft.load}>
          Thử lại
        </button>
      </Gate>
    );
  }

  const isBeside = isWide && beside === 'on';
  const isRail = screen === 'tablet' || (isBeside && (screen === 'laptop' || device === 'desktop'));
  const layout = cls('adm', isPhone && 'is-phone', isRail && 'is-rail', isBeside && `has-${device}`);
  const go = (id, block) => {
    const at = SECTIONS.find((s) => s.id === id) || SECTIONS[0];
    openSection(id);
    setTarget({ at: at.blocks[block || 0].at });
    setDialog(null);
    setSearching(false);
    if (block) jumpRef.current = { block: blockId(at, block) };
  };
  const askPublish = () => {
    setShowMissing(true);
    setDialog({ kind: 'publish' });
  };

  const sidebar = (
    <Sidebar
      current={section?.id || HOME}
      spot={spot}
      counts={counts}
      user={user}
      mode={mode}
      onOpen={go}
      onBlock={(i) => {
        setDialog(null);
        goToBlock(i);
      }}
      onHistory={() => setDialog({ kind: 'history' })}
      onLogout={onLogout}
    />
  );
  if (!doc) {
    return (
      <div className={layout}>
        {!isPhone && sidebar}
        <Skeleton isBeside={isBeside} />
      </div>
    );
  }

  const ctx = { doc, base, problems, actions, photos, opened };
  const search = <SearchBox doc={doc} onPick={jump} onGo={go} autoFocus={isPhone} />;
  const tools = (
    <>
      <Status draft={draft} deploy={deploy} published={published} />
      {!isBeside && (
        <button type="button" className="adm-btn" onClick={openPreview}>
          {isWide ? <PanelRightOpen size={17} aria-hidden /> : <Eye size={17} aria-hidden />} Xem thử
        </button>
      )}
      <button type="button" className="adm-btn adm-btn--main" disabled={!changes.length} onClick={askPublish}>
        <Stamp size={17} aria-hidden /> Xuất bản{changes.length > 0 && <span className="adm-count">{changes.length}</span>}
      </button>
    </>
  );

  return (
    <div className={layout}>
      {!isPhone && sidebar}
      <header className="adm-top">
        {isPhone ? (
          <>
            <button type="button" className="adm-icon" onClick={() => setDialog({ kind: 'menu' })} aria-label="Mở danh sách các phần">
              <Menu size={21} aria-hidden />
            </button>
            <span className="adm-top__title">{section?.title || 'Tổng quan'}</span>
            <button type="button" className="adm-icon" onClick={() => setSearching(!searching)} aria-expanded={searching} aria-label={searching ? 'Đóng ô tìm' : 'Tìm chữ trên trang'}>
              {searching ? <X size={20} aria-hidden /> : <Search size={20} aria-hidden />}
            </button>
            {searching && search}
          </>
        ) : (
          <>
            {search}
            {tools}
          </>
        )}
      </header>

      {section ? (
        <SectionPage key={section.id} section={section} ctx={ctx} counts={counts} spot={spot} onBlock={goToBlock} hasTabs={isPhone || isRail} onOpen={go} />
      ) : (
        <Home
          draft={draft}
          deploy={deploy}
          name={mode === 'local' ? '' : user.name}
          counts={counts}
          recent={recent}
          actions={actions}
          onOpen={go}
          onJump={(to) => {
            if (to.message) setShowMissing(true); // tới một chỗ đang sai: phải thấy báo đỏ
            jump(to);
          }}
          onPublish={askPublish}
          onHistory={() => setDialog({ kind: 'history' })}
        />
      )}
      {isPhone && <footer className="adm-bar">{tools}</footer>}

      {(isBeside || (previewOpen && !isWide)) && (
        <Preview
          doc={doc}
          photos={photos}
          kind={section?.view || 'page'}
          lang={lang}
          setLang={setLang}
          device={device}
          setDevice={setDevice}
          picking={picking === 'on'}
          setPicking={(on) => setPicking(on ? 'on' : 'off')}
          target={target}
          onPick={onPick}
          isOver={!isWide}
          onClose={() => (isWide ? setBeside('off') : setPreviewOpen(false))}
        />
      )}

      {dialog?.kind === 'menu' && (
        <Drawer label="Các phần của trang" onClose={() => setDialog(null)}>
          {sidebar}
        </Drawer>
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
            setPublished({ count: changes.length, open: true });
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
      {published?.open && <PublishProgress count={published.count} deploy={deploy} mode={mode} onClose={closeProgress} />}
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
