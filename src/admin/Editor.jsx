import { ChevronDown, Clock, ExternalLink, Eye, Hand, Layers, Loader2, LogOut, Monitor, MoreHorizontal, MousePointerClick, RotateCcw, Smartphone } from 'lucide-react';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { eachField, getAt, isTranslated, locate, nodeAt, setAt } from '../content/model.js';
import { SECTIONS } from '../content/schema.js';
import { ConflictDialog, HistoryDialog, ImagePicker, PublishDialog } from './dialogs.jsx';
import { editText, insertItem, markReviewed, moveItem, removeItem, revert, setMany } from './editing.js';
import { fieldId } from './fields.jsx';
import { Block, openKeysFor } from './forms.jsx';
import Preview from './Preview.jsx';
import SearchBox from './SearchBox.jsx';
import { cls, formatDate, Segmented } from './ui.jsx';
import { useDeploy, useDraft } from './useDraft.js';

const WIDE = '(min-width: 1120px)';
const DEFAULT_PANEL_W = 420;
const clampPanelW = (w) => {
  const max = Math.max(360, Math.min(820, window.innerWidth - 380));
  return Math.round(Math.max(340, Math.min(max, w)));
};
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
  const [blockTitle, setBlockTitle] = useState(() => section.blocks[0].title);
  const [navOpen, setNavOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [opened, setOpened] = useState(() => new Set());
  const [rawEditMode, setEditMode] = useRemembered('edit_mode', 'vi'); // 'vi' | 'en'
  const editMode = rawEditMode === 'en' ? 'en' : 'vi';
  const [lang, setLang] = useState(() => (localStorage.getItem('ls_admin_edit_mode') === 'en' ? 'en' : 'vi'));
  const [device, setDevice] = useRemembered('device', 'desktop');
  const [picking, setPicking] = useState(true);
  const [previewBusy, setPreviewBusy] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [target, setTarget] = useState({ at: section.blocks[0].at });
  const [dialog, setDialog] = useState(null); // { kind: 'publish' | 'history' | 'images', ... }
  const [toast, setToast] = useState(null);
  const [showMissing, setShowMissing] = useState(false);
  const [published, setPublished] = useState(false);
  const [panelWidth, setPanelWidth] = useState(() => {
    const saved = Number(localStorage.getItem('ls_admin_panel_w'));
    return Number.isFinite(saved) && saved >= 340 ? saved : null;
  });
  const [resizing, setResizing] = useState(false);
  const jumpRef = useRef(null);
  const navDropRef = useRef(null);
  const moreDropRef = useRef(null);
  const mainRef = useRef(null);
  const lastWarnedCountRef = useRef(0);
  const changesCountRef = useRef(0);
  changesCountRef.current = changes.length;
  const [, redraw] = useReducer((n) => n + 1, 0);
  const docRef = useRef(doc);
  docRef.current = doc;
  const isLoaded = Boolean(doc);

  const warnUnpublished = useCallback(() => {
    const n = changesCountRef.current;
    if (n > 0 && n !== lastWarnedCountRef.current) {
      lastWarnedCountRef.current = n;
      setToast({
        text: `Bạn có ${n} thay đổi chưa xuất bản (đã giữ tạm trên máy).`,
        label: 'Xem lại & Xuất bản',
        run: () => {
          setShowMissing(true);
          setDialog({ kind: 'publish' });
        },
      });
    }
  }, []);

  const openSection = useCallback(
    (id, nextBlockTitle, keepOpened = false) => {
      const nextSec = SECTIONS.find((s) => s.id === id) || SECTIONS[0];
      if (!keepOpened) {
        if (nextSec.id !== section.id || (nextBlockTitle && nextBlockTitle !== blockTitle)) warnUnpublished();
        setOpened(new Set());
      }
      setSectionId(nextSec.id);
      setBlockTitle(nextBlockTitle || nextSec.blocks[0].title);
      setNavOpen(false);
      window.history.replaceState(null, '', `#${nextSec.id}`);
    },
    [section.id, blockTitle, warnUnpublished]
  );

  // still: ô này vừa được bấm ngay trong khung xem thử, chỗ cần xem đang ở trước mắt nên khung không cuộn.
  const look = useCallback((path, still = false) => {
    const value = getAt(docRef.current, path);
    const node = nodeAt(path);
    const shown = node && isTranslated(node) ? value?.vi : value;
    const mark = node?.kind === 'image' ? { src: value } : typeof shown === 'string' ? { text: shown } : undefined;
    setTarget((now) => (now?.path === path ? now : { path, at: anchorFor(docRef.current, path), mark, still }));
  }, []);

  // Nhảy tới một ô: đổi mục, chuyển đúng khối, chỉ mở đúng đường dẫn tới ô đó (tự đóng các mục cũ).
  const jump = useCallback(
    ({ path, lang: where }) => {
      const hit = locate(path);
      if (!hit) return;
      if (hit.section.id !== section.id || hit.block?.title !== blockTitle) warnUnpublished();
      openSection(hit.section.id, hit.block?.title, true);
      if (where === 'en' && editMode === 'vi') setEditMode('both');
      if (where === 'vi' && editMode === 'en') setEditMode('vi');
      setOpened(new Set(openKeysFor(docRef.current, path)));
      setPreviewOpen(false);
      setDialog(null);
      jumpRef.current = { path, lang: where || 'vi' };
      redraw(); // ô có thể đang hiện sẵn, không có gì đổi: vẫn phải vẽ lại để effect dưới chạy
    },
    [openSection, editMode, setEditMode, section.id, blockTitle, warnUnpublished]
  );

  // Đóng menu chọn mục khi bấm ra ngoài hoặc nhấn Escape.
  useEffect(() => {
    if (!navOpen) return undefined;
    const onDown = (event) => {
      if (navOpen && !navDropRef.current?.contains(event.target)) setNavOpen(false);
      if (moreOpen && !moreDropRef.current?.contains(event.target)) setMoreOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setNavOpen(false);
        setMoreOpen(false);
      }
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [navOpen, moreOpen]);

  // Đổi khối hoặc đổi mục thì cuộn bảng sửa về đầu (trừ lúc đang nhảy tới 1 ô cụ thể).
  useEffect(() => {
    if (jumpRef.current) return;
    if (wide) mainRef.current?.scrollTo({ top: 0 });
    else window.scrollTo(0, 0);
  }, [section.id, blockTitle, isLoaded, wide]);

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
    const timer = setTimeout(() => setToast(null), 6500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Chặn Ctrl+S / Cmd+S của trình duyệt để người quen tay gõ Word không bị bật cửa sổ "Lưu trang HTML".
  useEffect(() => {
    const onSaveKey = (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return;
      event.preventDefault();
      const n = changesCountRef.current;
      if (n > 0) {
        setToast({
          text: `Đã tự lưu nháp ${n} thay đổi trên máy — bấm Xuất bản để đưa lên web thật.`,
          label: 'Xem lại & Xuất bản',
          run: () => {
            setShowMissing(true);
            setDialog({ kind: 'publish' });
          },
        });
      } else {
        setToast({ text: 'Mọi nội dung đã khớp với trang chính (hệ thống luôn tự lưu nháp).' });
      }
    };
    window.addEventListener('keydown', onSaveKey);
    return () => window.removeEventListener('keydown', onSaveKey);
  }, []);

  // Cảnh báo nếu người dùng đóng hoặc tải lại tab khi còn thay đổi chưa xuất bản.
  useEffect(() => {
    if (!changes.length) {
      lastWarnedCountRef.current = 0;
      return undefined;
    }
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [changes.length]);

  const actions = useMemo(
    () => ({
      look,
      show: (block) => {
        setTarget({ at: block.at });
        setPreviewOpen(true);
      },
      toggle: (key, path) => {
        setOpened((now) => {
          const next = new Set();
          const parent = key.slice(0, key.lastIndexOf('/'));
          const prefix = `${parent}/`;
          const wasOpen = now.has(key);
          for (const k of now) {
            if (wasOpen) {
              // Đóng mục này và các mục con bên trong nó.
              if (k !== key && !k.startsWith(`${key}/`)) next.add(k);
            } else {
              // Accordion: mở mục mới thì tự đóng toàn bộ mục anh em cùng cấp (và mục con của chúng).
              if (!k.startsWith(prefix)) next.add(k);
            }
          }
          if (!wasOpen) {
            next.add(key);
            if ([...now].some((k) => k.startsWith(prefix))) warnUnpublished();
          }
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
        update((d) => insertItem(d, path, items.length, node.blank(items, path, docRef.current)));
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
    [base, update, look, jump, draft.addPhoto, warnUnpublished]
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

  const changeEditMode = useCallback(
    (next) => {
      const normalized = next === 'en' ? 'en' : 'vi';
      setEditMode(normalized);
      setLang(normalized);
    },
    [setEditMode]
  );

  const effectivePanelW = clampPanelW(panelWidth ?? DEFAULT_PANEL_W);

  const startResize = useCallback(
    (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      const handle = event.currentTarget;
      handle.setPointerCapture?.(event.pointerId);
      const startX = event.clientX;
      const startW = effectivePanelW;
      setResizing(true);

      const onMove = (e) => {
        const next = clampPanelW(startW + (startX - e.clientX));
        setPanelWidth(next);
      };
      const onUp = (e) => {
        const next = clampPanelW(startW + (startX - e.clientX));
        setPanelWidth(next);
        localStorage.setItem('ls_admin_panel_w', String(next));
        setResizing(false);
        handle.releasePointerCapture?.(e.pointerId);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [effectivePanelW]
  );

  const resetPanelWidth = useCallback(() => {
    localStorage.removeItem('ls_admin_panel_w');
    setPanelWidth(null);
  }, []);

  const onSplitKeyDown = useCallback(
    (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        const next = clampPanelW(effectivePanelW + (event.key === 'ArrowLeft' ? 28 : -28));
        setPanelWidth(next);
        localStorage.setItem('ls_admin_panel_w', String(next));
      } else if (event.key === 'Home') {
        event.preventDefault();
        resetPanelWidth();
      }
    },
    [effectivePanelW, resetPanelWidth]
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

  const ctx = { doc, base, problems, actions, photos, opened, editMode, onSwitchLang: changeEditMode };
  const activeBlock = section.blocks.find((b) => b.title === blockTitle) || section.blocks[0];
  let blockStaleEn = 0;
  eachField(doc, ({ path, node, value }) => {
    if ((node.kind === 'text' || node.kind === 'lines') && isTranslated(node) && value?.stale) {
      const hit = locate(path);
      if (hit?.section.id === section.id && hit?.block.title === activeBlock.title) blockStaleEn += 1;
    }
  });
  const count = (id) => changes.filter((c) => locate(c.path)?.section.id === id).length;
  const blockCount = (secId, title) =>
    changes.filter((c) => {
      const hit = locate(c.path);
      return hit?.section.id === secId && hit?.block.title === title;
    }).length;
  const status = !draft.canSave
    ? ['wrong', 'Trình duyệt không cho lưu nháp. Đừng đóng trang trước khi xuất bản.']
    : deploy === 'late'
      ? ['wrong', 'Quá 10 phút trang chính chưa đổi nội dung. Hãy báo người phụ trách kỹ thuật kiểm tra.']
      : deploy === 'waiting'
        ? ['busy', 'Đang cập nhật trang chính (~1–2 phút)']
        : published && deploy === 'live' && !changes.length
          ? ['done', 'Đã lên trang chính']
          : changes.length
            ? ['draft', `Nháp: ${changes.length} chỗ chưa đăng`]
            : ['', `Cập nhật ${formatDate(base.date)}`];

  const discardAllChanges = () => {
    setMoreOpen(false);
    if (!changes.length) return;
    if (!window.confirm(`Bỏ toàn bộ ${changes.length} thay đổi nháp chưa xuất bản và quay về bản đang hiển thị trên web?`)) return;
    update(base.doc);
    setOpened(new Set());
    setToast({ text: 'Đã bỏ bản nháp và khôi phục về nội dung đang hiển thị trên trang chính.' });
  };

  const publishButton = (
    <button
      type="button"
      className="adm-btn adm-btn--main"
      disabled={!changes.length}
      title={changes.length ? 'Xem lại danh sách thay đổi trước khi đăng lên trang chính' : 'Chưa có thay đổi mới nào để xuất bản'}
      onClick={() => {
        setShowMissing(true);
        setDialog({ kind: 'publish' });
      }}
    >
      Xuất bản
      {changes.length > 0 && <span className="adm-count">{changes.length}</span>}
    </button>
  );
  const showPreview = wide || previewOpen;
  const search = <SearchBox doc={doc} onPick={jump} />;

  return (
    <div
      className={cls('adm', `has-${device}`, resizing && 'is-resizing')}
      style={wide ? { '--panel-w': `${effectivePanelW}px` } : undefined}
    >
      <header className="adm-top">
        <div className="adm-top__left">
          <div className="adm-top__brand">
            <img src="/images/brand/logo-doan-tncs-hcm.webp" alt="" width="24" height="27" />
            <span>Long Sơn</span>
          </div>

          <span className="adm-top__sep" aria-hidden />

          <div className="adm-nav-drop" ref={navDropRef}>
            <button
              type="button"
              className={cls('adm-sec-btn', navOpen && 'is-open')}
              aria-expanded={navOpen}
              aria-haspopup="menu"
              title="Chuyển sang phần khác của trang web"
              onClick={() => setNavOpen((v) => !v)}
            >
              <Layers size={14} aria-hidden />
              <span>{section.title}</span>
              {count(section.id) > 0 && <span className="adm-count">{count(section.id)}</span>}
              <ChevronDown size={14} className="adm-sec-btn__arrow" aria-hidden />
            </button>

            {navOpen && (
              <nav className="adm-nav-menu" aria-label="Các phần của trang">
                {[
                  ['page', 'Nội dung trang (từ trên xuống)'],
                  ['system', 'Bản đồ & Cài đặt chung'],
                ].map(([grp, heading], gi) => (
                  <div key={grp} className={cls('adm-nav-group', gi > 0 && 'is-sep')}>
                    <p className="adm-nav-menu__title">{heading}</p>
                    <ul>
                      {SECTIONS.filter((s) => (s.group || 'page') === grp).map(({ id, title, sub, blocks }) => (
                        <li key={id}>
                          <button
                            type="button"
                            className={cls('adm-nav__item', id === section.id && 'is-on')}
                            aria-current={id === section.id ? 'true' : undefined}
                            onClick={() => {
                              openSection(id);
                              setTarget({ at: blocks[0].at });
                            }}
                          >
                            <span className="adm-nav__text">
                              <span>{title}</span>
                              {sub && <small className="adm-nav__sub">{sub}</small>}
                            </span>
                            {count(id) > 0 && (
                              <span className="adm-count" title={`${count(id)} thay đổi`}>
                                {count(id)}
                              </span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </nav>
            )}
          </div>

          {wide && search}
        </div>

        {wide && (
          <div className="adm-top__canvas">
            <Segmented
              label="Cỡ màn hình"
              value={device}
              onChange={setDevice}
              options={[
                ['phone', <Smartphone key="phone" size={14} aria-hidden />, 'Xem cỡ điện thoại'],
                ['desktop', <Monitor key="desktop" size={14} aria-hidden />, 'Xem cỡ máy tính'],
              ]}
            />
            <span className="adm-top__sep" aria-hidden />
            <Segmented
              label="Cách tương tác khung xem thử"
              value={picking ? 'pick' : 'play'}
              onChange={(m) => setPicking(m === 'pick')}
              options={[
                [
                  'pick',
                  <span key="pick" className="adm-seg-label">
                    <MousePointerClick size={14} aria-hidden /> Chạm sửa
                  </span>,
                  'Bấm trực tiếp vào chữ hoặc ảnh trên trang để sửa',
                ],
                [
                  'play',
                  <span key="play" className="adm-seg-label">
                    <Hand size={14} aria-hidden /> Dùng thử
                  </span>,
                  'Lướt và bấm nút như khách xem thật',
                ],
              ]}
            />
            <span className={cls('adm-top__spin-slot', previewBusy && 'is-busy')} aria-hidden={!previewBusy}>
              {previewBusy && <Loader2 className="adm-spin adm-top__spin" size={14} aria-label="Đang cập nhật xem thử" />}
            </span>
          </div>
        )}

        <div className="adm-top__right">
          {status[0] === 'draft' ? (
            <button
              type="button"
              className="adm-status-pill"
              title="Các sửa đổi đã tự lưu nháp trên máy, bấm để xem lại và đăng lên trang chính"
              onClick={() => {
                setShowMissing(true);
                setDialog({ kind: 'publish' });
              }}
            >
              <span className="adm-status-pill__dot" aria-hidden />
              {status[1]}
            </button>
          ) : (
            <p className={cls('adm-status', `is-${status[0]}`)} role="status" title={status[1]}>
              {status[0] === 'busy' && <Loader2 className="adm-spin" size={13} aria-hidden />}
              {status[1]}
            </p>
          )}

          {!wide && (
            <button type="button" className="adm-btn" onClick={() => setPreviewOpen(true)}>
              <Eye size={15} aria-hidden /> Xem thử
            </button>
          )}

          {publishButton}

          <div className="adm-more-drop" ref={moreDropRef}>
            <button
              type="button"
              className={cls('adm-icon', moreOpen && 'is-open')}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              aria-label="Lịch sử, trang thật và tài khoản"
              title="Lịch sử xuất bản, mở trang thật và tài khoản"
              onClick={() => setMoreOpen((v) => !v)}
            >
              <MoreHorizontal size={17} aria-hidden />
            </button>

            {moreOpen && (
              <div className="adm-more-menu" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  className="adm-more-menu__item"
                  onClick={() => {
                    setMoreOpen(false);
                    setDialog({ kind: 'history' });
                  }}
                >
                  <Clock size={15} aria-hidden />
                  <span>Các lần xuất bản (khôi phục)</span>
                </button>
                <a className="adm-more-menu__item" role="menuitem" href="/" target="_blank" rel="noreferrer" onClick={() => setMoreOpen(false)}>
                  <ExternalLink size={15} aria-hidden />
                  <span>Mở trang web thật</span>
                </a>
                {changes.length > 0 && (
                  <button type="button" role="menuitem" className="adm-more-menu__item is-danger" onClick={discardAllChanges}>
                    <RotateCcw size={15} aria-hidden />
                    <span>Bỏ tất cả {changes.length} sửa đổi nháp</span>
                  </button>
                )}
                <div className="adm-more-menu__foot">
                  {mode === 'local' ? (
                    <span className="adm-nav__user">{user.name}</span>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      className="adm-more-menu__item"
                      onClick={() => {
                        setMoreOpen(false);
                        onLogout();
                      }}
                      title={user.email}
                    >
                      <LogOut size={15} aria-hidden />
                      <span>Đăng xuất ({user.name})</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {showPreview && (
        <Preview
          doc={doc}
          photos={photos}
          kind={section.view || 'page'}
          lang={lang}
          setLang={setLang}
          showLangToggle={false}
          device={device}
          setDevice={setDevice}
          picking={picking}
          setPicking={setPicking}
          onBusyChange={setPreviewBusy}
          hideBar={wide}
          target={target}
          onPick={onPick}
          onClose={wide ? null : () => setPreviewOpen(false)}
        />
      )}

      {wide && (
        <div
          className={cls('adm-split', resizing && 'is-on')}
          role="separator"
          aria-orientation="vertical"
          aria-label="Kéo sang trái hoặc phải để chỉnh độ rộng bảng sửa (nhấp đúp để đặt lại)"
          title="Kéo để chỉnh độ rộng · Nhấp đúp để đặt lại mặc định"
          tabIndex={0}
          onPointerDown={startResize}
          onDoubleClick={resetPanelWidth}
          onKeyDown={onSplitKeyDown}
        />
      )}

      <main className="adm-main" key={`${section.id}:${activeBlock.title}`}>
        <div className="adm-main__head">
          {!wide && <div className="adm-main__search">{search}</div>}
          <div className="adm-main__bar">
            {section.blocks.length > 1 ? (
              <div className="adm-block-pills" role="tablist" aria-label={`Các khối trong ${section.title}`}>
                {section.blocks.map((block) => {
                  const active = block.title === activeBlock.title;
                  const changedCount = blockCount(section.id, block.title);
                  return (
                    <button
                      key={block.title}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={cls('adm-pill', active && 'is-on')}
                      onClick={() => {
                        if (block.title !== activeBlock.title) {
                          warnUnpublished();
                          setOpened(new Set());
                        }
                        setBlockTitle(block.title);
                        setTarget({ at: block.at });
                      }}
                    >
                      <span>{block.title}</span>
                      {changedCount > 0 && <span className="adm-pill__dot" aria-label={`${changedCount} thay đổi`} />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <span className="adm-main__single-title">{activeBlock.title}</span>
            )}
            <div className="adm-lang-wrap">
              <span className="adm-lang-label">Nội dung</span>
              <Segmented
                label="Ngôn ngữ nội dung đang sửa"
                value={editMode}
                onChange={changeEditMode}
                options={[
                  ['vi', 'Việt', 'Soạn Tiếng Việt (tự mở ô Tiếng Anh bên dưới câu vừa sửa)'],
                  [
                    'en',
                    <span key="en" className="adm-seg-label">
                      Anh
                      {blockStaleEn > 0 && <span className="adm-en-dot" aria-label={`${blockStaleEn} câu tiếng Anh cần xem lại`} />}
                    </span>,
                    blockStaleEn > 0 ? `Có ${blockStaleEn} câu tiếng Anh cần cập nhật theo bản Việt mới sửa` : 'Soạn Tiếng Anh (kèm dòng Tiếng Việt để đối chiếu)',
                  ],
                ]}
              />
            </div>
          </div>
        </div>

        <div className="adm-main__body" ref={mainRef}>
          <Block block={activeBlock} ctx={ctx} hidePreviewLink={wide} />
        </div>
      </main>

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
            setToast({ text: 'Đã gửi xuất bản! Trang chính sẽ tự cập nhật sau khoảng 1–2 phút.' });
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
