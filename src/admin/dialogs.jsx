import { ArrowRight, Loader2, Search } from 'lucide-react';
import { Fragment, useEffect, useState } from 'react';
import { eachField, fromFiles, isTranslated, locate, nodeAt, unknownKeys, validate } from '../content/model.js';
import { api } from './api.js';
import { fold, wordDiff } from './editing.js';
import { cls, Dialog, formatDate, Notice } from './ui.jsx';

const LANG_NAME = { vi: 'tiếng Việt', en: 'tiếng Anh' };
const joined = (value) => (Array.isArray(value) ? value.join(' / ') : String(value ?? ''));

// ---------- Một thay đổi, hiện kiểu "cũ → mới" ----------
function ChangeBody({ change, photos }) {
  const { type, path, from, to } = change;
  if (type === 'add') return <p className="adm-change__line">Thêm mới</p>;
  if (type === 'remove') return <p className="adm-change__line is-old">Xoá</p>;
  if (type === 'move') return <p className="adm-change__line">Đổi thứ tự</p>;
  if (type === 'review') return <p className="adm-change__line">Đã xem lại bản Anh</p>;
  const node = nodeAt(path);
  if (node.kind === 'image') {
    return (
      <p className="adm-change__photos">
        {from && <img src={photos.get(from)?.url || from} alt="Ảnh cũ" />}
        <ArrowRight size={16} aria-hidden />
        {to && <img src={photos.get(to)?.url || to} alt="Ảnh mới" />}
      </p>
    );
  }
  if (node.widget === 'position') return <p className="adm-change__line">Dời sang chỗ khác</p>;
  if (node.kind === 'choice') {
    const name = (value) => node.options.find(([option]) => option === value)?.[1];
    return (
      <p className="adm-change__line">
        <del>{name(from)}</del> <ins>{name(to)}</ins>
      </p>
    );
  }
  return (
    <p className="adm-change__line">
      {wordDiff(joined(from), joined(to)).map(({ text, kind }, i) => {
        const Tag = { same: Fragment, old: 'del', new: 'ins' }[kind];
        return <Tag key={i}>{text}</Tag>;
      })}
    </p>
  );
}

function Changes({ changes, photos, onJump }) {
  const sections = new Map();
  for (const change of changes) {
    const title = locate(change.path)?.section.title || '';
    sections.set(title, [...(sections.get(title) || []), change]);
  }
  return [...sections].map(([title, list]) => (
    <section key={title} className="adm-changes">
      <h3>{title}</h3>
      <ul>
        {list.map((change, i) => {
          const canJump = Boolean(onJump) && change.type !== 'remove';
          return (
            <li key={i} className="adm-change">
              {canJump ? (
                <button
                  type="button"
                  className="adm-change__jump"
                  title="Bấm để quay lại sửa mục này"
                  onClick={() => onJump({ path: change.path, lang: change.lang || 'vi' })}
                >
                  <span className="adm-change__where">
                    {change.trail.join(' › ')}
                    {change.lang && ` · ${LANG_NAME[change.lang]}`}
                  </span>
                  <span className="adm-change__edit">Sửa lại</span>
                </button>
              ) : (
                <span className="adm-change__where">
                  {change.trail.join(' › ')}
                  {change.lang && ` · ${LANG_NAME[change.lang]}`}
                </span>
              )}
              <ChangeBody change={change} photos={photos} />
            </li>
          );
        })}
      </ul>
    </section>
  ));
}

// ---------- Xuất bản ----------
function trailOf(doc, path) {
  let trail = [];
  eachField(doc, (field) => {
    if (field.path === path) trail = field.trail;
  });
  return [locate(path)?.section.title, ...(trail.length ? trail : [nodeAt(path)?.label])].filter(Boolean).join(' › ');
}

export function PublishDialog({ draft, mode, onJump, onDone, onClose }) {
  const { doc, changes, issues, photos } = draft;
  const [state, setState] = useState({}); // { busy, wrong }
  const [discarding, setDiscarding] = useState(false);
  const stale = [];
  eachField(doc, ({ path, node, value, trail }) => {
    if ((node.kind === 'text' || node.kind === 'lines') && isTranslated(node) && value?.stale) stale.push({ path, trail });
  });

  const publish = async () => {
    setState({ busy: true });
    try {
      if (await draft.publish()) onDone();
      else setState({});
    } catch (error) {
      setState({ wrong: error.message });
    }
  };

  if (discarding) {
    return (
      <Dialog
        title="Bỏ hết thay đổi?"
        size="small"
        onClose={() => setDiscarding(false)}
        footer={
          <>
            <button type="button" className="adm-btn adm-btn--quiet" onClick={() => setDiscarding(false)}>
              Giữ lại
            </button>
            <button
              type="button"
              className="adm-btn is-danger"
              onClick={() => {
                draft.update(draft.base.doc);
                onClose();
              }}
            >
              Bỏ {changes.length} thay đổi
            </button>
          </>
        }
      >
        <p>Mọi ô trở về nội dung đang dùng. Việc này không lấy lại được.</p>
      </Dialog>
    );
  }

  return (
    <Dialog
      title="Xuất bản"
      size="large"
      closable={!state.busy}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="adm-btn adm-btn--quiet is-left" disabled={state.busy || !changes.length} onClick={() => setDiscarding(true)}>
            Bỏ hết thay đổi
          </button>
          <button type="button" className="adm-btn adm-btn--quiet" disabled={state.busy} onClick={onClose}>
            Để sau
          </button>
          <button type="button" className="adm-btn adm-btn--main" disabled={state.busy || issues.length > 0 || !changes.length} onClick={publish}>
            {state.busy && <Loader2 className="adm-spin" size={16} aria-hidden />}
            {state.busy ? 'Đang gửi' : 'Xuất bản'}
          </button>
        </>
      }
    >
      {state.wrong && <Notice tone="wrong">{state.wrong} Bản nháp vẫn còn nguyên.</Notice>}
      {draft.merged && !state.busy && <Notice tone="warn">Vừa có người khác xuất bản. Phần sửa của họ đã được gộp vào đây. Xem lại danh sách rồi bấm Xuất bản lần nữa.</Notice>}
      {issues.length > 0 && (
        <Notice tone="wrong">
          <p>Còn {issues.length} chỗ phải sửa trước khi xuất bản:</p>
          <ul className="adm-jumps">
            {issues.map((issue, i) => (
              <li key={i}>
                <button type="button" className="adm-link" onClick={() => onJump(issue)}>
                  {trailOf(doc, issue.path)}
                </button>{' '}
                {issue.message}
              </li>
            ))}
          </ul>
        </Notice>
      )}
      {stale.length > 0 && (
        <details className="adm-notice is-warn">
          <summary>{stale.length} câu đã sửa tiếng Việt mà chưa xem lại bản Anh. Vẫn xuất bản được.</summary>
          <ul className="adm-jumps">
            {stale.map(({ path, trail }) => (
              <li key={path}>
                <button type="button" className="adm-link" onClick={() => onJump({ path, lang: 'en' })}>
                  {[locate(path)?.section.title, ...trail].join(' › ')}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {changes.length > 0 ? <Changes changes={changes} photos={photos} onJump={onJump} /> : <p>Chưa có gì thay đổi so với nội dung đang dùng.</p>}
      {changes.length > 0 && (
        <p className="adm-field__hint">
          {mode === 'local' ? 'Bản chạy ở máy: nội dung ghi thẳng vào thư mục dự án.' : 'Xuất bản xong, trang được dựng lại nên sau ít phút khách mới thấy nội dung mới.'}
        </p>
      )}
    </Dialog>
  );
}

// ---------- Hai người cùng sửa một chỗ ----------
export function ConflictDialog({ draft }) {
  const { conflicts, settle, photos } = draft;
  const conflict = conflicts[0];
  const section = locate(conflict.path)?.section.title;
  const node = nodeAt(conflict.path);
  const show = (value) => {
    if (value === undefined) return <em>Đã xoá</em>;
    if (node?.kind === 'image') return <img src={photos.get([value].flat()[0])?.url || [value].flat()[0]} alt="" />;
    if (node?.kind === 'choice') return node.options.find(([option]) => option === value)?.[1];
    return joined(value);
  };
  return (
    <Dialog title="Hai người cùng sửa một chỗ" closable={false} onClose={() => {}}>
      <p>
        {[section, ...conflict.trail].filter(Boolean).join(' › ')}
        {conflict.lang && ` · ${LANG_NAME[conflict.lang]}`}
        {conflicts.length > 1 && ` (còn ${conflicts.length} chỗ)`}
      </p>
      <div className="adm-versus">
        <section>
          <h3>Bản của bạn</h3>
          <div>{show(conflict.mine)}</div>
          <button type="button" className="adm-btn" onClick={() => settle(conflict, false)}>
            Giữ bản này
          </button>
        </section>
        <section>
          <h3>Bản người kia vừa xuất bản</h3>
          <div>{show(conflict.theirs)}</div>
          <button type="button" className="adm-btn" onClick={() => settle(conflict, true)}>
            Lấy bản này
          </button>
        </section>
      </div>
    </Dialog>
  );
}

// ---------- Các lần xuất bản ----------
export function HistoryDialog({ draft, onRestored, onClose }) {
  const [rows, setRows] = useState(null);
  const [wrong, setWrong] = useState('');
  const [asking, setAsking] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    draft.attempt(api.history).then(setRows, (error) => setWrong(error.message));
  }, []);

  const restore = async (row) => {
    setBusy(true);
    setWrong('');
    try {
      const { files } = await draft.attempt(() => api.version(row.commit));
      const doc = unknownKeys(files).length ? null : fromFiles(files);
      if (!doc || validate(doc).some((issue) => issue.broken)) throw new Error('Bản này có từ trước khi trang đổi khuôn nội dung nên không mở lại được.');
      draft.update(doc);
      onRestored(row);
    } catch (error) {
      setWrong(error.message);
      setAsking(null);
      setBusy(false);
    }
  };

  return (
    <Dialog title="Các lần xuất bản" size="large" onClose={onClose}>
      {wrong && <Notice tone="wrong">{wrong}</Notice>}
      {!rows && !wrong && <p>Đang tải…</p>}
      {rows?.length === 0 && <p>Chưa có lần xuất bản nào.</p>}
      <ol className="adm-history">
        {rows?.map((row, i) => (
          <li key={row.commit}>
            <div>
              <strong>{formatDate(row.date)}</strong> · {row.by}
              <p>{row.title}</p>
              {row.lines.length > 0 && (
                <details>
                  <summary>{row.lines.length} thay đổi</summary>
                  <ul>
                    {row.lines.map((line, j) => (
                      <li key={j}>{line}</li>
                    ))}
                  </ul>
                </details>
              )}
              {asking === row.commit && (
                <Notice tone="warn">
                  <p>{draft.changes.length ? `Bản nháp hiện có ${draft.changes.length} thay đổi sẽ bị thay bằng bản này.` : 'Bản này sẽ mở ra thành bản nháp.'} Trang chưa đổi gì cho tới khi bạn bấm Xuất bản.</p>
                  <button type="button" className="adm-btn" disabled={busy} onClick={() => restore(row)}>
                    {busy ? 'Đang mở' : 'Mở bản này'}
                  </button>
                </Notice>
              )}
            </div>
            {i === 0 ? (
              <span className="adm-tag">Mới nhất</span>
            ) : (
              asking !== row.commit && (
                <button type="button" className="adm-btn adm-btn--quiet" onClick={() => setAsking(row.commit)}>
                  Mở lại
                </button>
              )
            )}
          </li>
        ))}
      </ol>
    </Dialog>
  );
}

// ---------- Chọn ảnh có sẵn ----------
const HIDDEN = /^\/images\/(paper-theater|diorama|diorama-v2|diorama-v3|brand|sketches|hero-assets|culinary\/frames)/; // mảnh ghép của cảnh vẽ, không phải ảnh nội dung

export function ImagePicker({ draft, current, onPick, onClose }) {
  const [filter, setFilter] = useState('');
  const used = new Set();
  eachField(draft.doc, ({ node, value }) => node.kind === 'image' && used.add(value));
  const all = new Set([...draft.photos.keys(), ...draft.base.images.map((i) => i.path)]);
  const query = fold(filter.trim());
  const paths = [...all]
    .filter((path) => used.has(path) || !HIDDEN.test(path))
    .filter((path) => !query || fold(path.split('/').pop()).includes(query))
    .sort((a, b) => b.includes('/uploads/') - a.includes('/uploads/') || a.localeCompare(b));
  return (
    <Dialog title="Chọn ảnh có sẵn" size="large" onClose={onClose}>
      <div className="adm-gallery-head">
        <div className="adm-gallery-search">
          <Search size={15} aria-hidden />
          <input
            type="search"
            value={filter}
            placeholder="Tìm theo tên ảnh…"
            aria-label="Tìm theo tên ảnh"
            onChange={(event) => setFilter(event.target.value)}
          />
        </div>
        <span className="adm-field__hint">{paths.length} ảnh</span>
      </div>
      {paths.length === 0 ? (
        <p className="adm-field__hint">Không tìm thấy ảnh nào khớp “{filter.trim()}”.</p>
      ) : (
        <ul className="adm-gallery">
          {paths.map((path) => {
            const name = path.split('/').pop();
            return (
              <li key={path}>
                <button type="button" className={cls('adm-gallery__pick', path === current && 'is-on')} aria-pressed={path === current} onClick={() => onPick(path)}>
                  <img src={draft.photos.get(path)?.url || path} alt="" loading="lazy" />
                  <span>{name.replace(/(-[0-9a-f]{8})?\.\w+$/, '')}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}
