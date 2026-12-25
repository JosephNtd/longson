// Dựng form từ schema.js: khối → nhóm → danh sách → ô.
import { ArrowDown, ArrowUp, ChevronDown, Eye, Plus, Trash2 } from 'lucide-react';
import { counterpart, fit, getAt, nodeAt, same } from '../content/model.js';
import { unitPaths } from './editing.js';
import { Field, fieldId } from './fields.jsx';
import MapBoard from './MapBoard.jsx';
import { cls } from './ui.jsx';

const INLINE_FIELDS = 3; // phần tử có chừng này ô trở xuống thì bày thẳng ra, nhiều hơn thì gập lại

const isVisible = (node) =>
  node.kind !== 'fixed' && !node.partOf && (node.kind !== 'group' || Object.values(node.fields).some(isVisible));

const visibleFields = (node, value) =>
  Object.entries(node.fields).filter(([key, child]) => isVisible(child) && !(child.optional && child.kind !== 'link' && value?.[key] === undefined));

const isInline = (node) => {
  const children = Object.values(node.item.fields).filter(isVisible);
  return children.length <= INLINE_FIELDS && children.every((child) => child.kind !== 'list' && child.kind !== 'group');
};

// Khoá bền của một phần tử: theo mã nếu mã không sửa được, không thì theo vị trí.
const itemKey = (node, item, index) => (node.keyBy && node.item.fields[node.keyBy].kind === 'fixed' ? item[node.keyBy] : index);

// Khoá đóng mở của mọi phần tử trên đường tới path, để nhảy tới một ô thì mở đủ các lớp bên ngoài.
export function openKeysFor(doc, path) {
  const keys = [];
  const parts = path.split('.');
  let id = '';
  parts.forEach((part, i) => {
    const node = i ? nodeAt(parts.slice(0, i).join('.')) : null;
    const isItem = node?.kind === 'list';
    const item = getAt(doc, parts.slice(0, i + 1).join('.'));
    id += `/${isItem ? itemKey(node, item || {}, Number(part)) : part}`;
    if (isItem) keys.push(id);
  });
  return keys;
}

function Leaf({ path, node, ctx, locked }) {
  const { doc, base, problems, actions, photos } = ctx;
  const published = counterpart(doc, base.doc, path);
  const plain = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? [v.vi, v.en] : v);
  const changed = published !== undefined && unitPaths(path).some((p) => !same(plain(getAt(doc, p)), plain(counterpart(doc, base.doc, p))));
  const parent = path.slice(0, path.lastIndexOf('.'));
  const own = getAt(doc, parent);
  const extra =
    node.widget === 'position'
      ? { item: own, others: getAt(doc, parent.replace(/\.\d+$/, '')).filter((_, i) => !parent.endsWith(`.${i}`)) }
      : null;
  return (
    <Field id={fieldId(path)} path={path} node={fit(node, own)} value={getAt(doc, path)} changed={changed} problem={problems.get(path)} actions={actions} photos={photos} locked={locked} {...extra} />
  );
}

function Group({ path, node, ctx, locked }) {
  const fields = visibleFields(node, getAt(ctx.doc, path));
  const render = ([key, child]) => <Node key={key} path={`${path}.${key}`} node={child} ctx={ctx} locked={locked} />;
  const advanced = fields.filter(([, child]) => child.advanced);
  return (
    <div className="adm-fields">
      {fields.filter(([, child]) => !child.advanced).map(render)}
      {advanced.length > 0 && (
        <details className="adm-more">
          <summary>Góc nhìn khi bản đồ bay tới</summary>
          <div className="adm-fields">{advanced.map(render)}</div>
        </details>
      )}
    </div>
  );
}

function ItemTools({ path, node, item, index, count, ctx }) {
  const { actions } = ctx;
  const title = node.title?.(item) || node.item.label;
  const locked = node.locked?.(item);
  const few = count <= node.min;
  return (
    <span className="adm-tools">
      <button type="button" className="adm-icon" disabled={index === 0} onClick={() => actions.move(path, index, index - 1)} aria-label={`Đưa ${title} lên trên`} title="Đưa lên trên">
        <ArrowUp size={16} aria-hidden />
      </button>
      <button type="button" className="adm-icon" disabled={index === count - 1} onClick={() => actions.move(path, index, index + 1)} aria-label={`Đưa ${title} xuống dưới`} title="Đưa xuống dưới">
        <ArrowDown size={16} aria-hidden />
      </button>
      <button
        type="button"
        className="adm-icon is-danger"
        disabled={Boolean(locked) || few}
        onClick={() => actions.remove(path, index)}
        aria-label={`Xoá ${title}`}
        title={locked || (few ? `Cần ít nhất ${node.min} ${node.noun}` : 'Xoá')}
      >
        <Trash2 size={16} aria-hidden />
      </button>
    </span>
  );
}

function Item({ listPath, node, item, index, count, ctx }) {
  const path = `${listPath}.${index}`;
  const inline = isInline(node);
  const flexible = node.min !== node.max && !node.frozen;
  const locked = node.locked?.(item) || '';
  const published = counterpart(ctx.doc, ctx.base.doc, path);
  const isNew = flexible && published === undefined;
  const openKey = openKeysFor(ctx.doc, path).at(-1);
  const isOpen = inline || ctx.opened.has(openKey);
  const isWrong = [...ctx.problems.keys()].some((p) => p.startsWith(`${path}.`));
  const title = node.title?.(item);
  const about = node.about?.(item);
  const thumb = node.thumb?.(item);
  const tools = flexible && <ItemTools path={listPath} node={node} item={item} index={index} count={count} ctx={ctx} />;
  const tags = (
    <>
      {isNew && <span className="adm-tag is-new">Mới</span>}
      {!isNew && !same(item, published) && <span className="adm-tag">Đã sửa</span>}
      {isWrong && <span className="adm-tag is-wrong">Cần sửa</span>}
    </>
  );

  if (inline) {
    return (
      <li className={cls('adm-item is-inline', flexible && 'has-tools')}>
        {(flexible || count > 1) && (
          <div className="adm-item__head">
            <span className="adm-item__no">{index + 1}</span>
            {flexible && <span className="adm-item__name">{node.item.label}</span>}
            {isNew && <span className="adm-tag is-new">Mới</span>}
            {tools}
          </div>
        )}
        <Group path={path} node={node.item} ctx={ctx} locked={locked} />
      </li>
    );
  }
  return (
    <li className={cls('adm-item', isOpen && 'is-open')}>
      <div className="adm-item__head">
        <button type="button" className="adm-item__toggle" aria-expanded={isOpen} onClick={() => ctx.actions.toggle(openKey, path)}>
          <span className="adm-item__no">{index + 1}</span>
          {node.thumb && <span className={cls('adm-item__thumb', node.item.fields.image?.ratio === '1:1' && 'is-round')}>{thumb && <img src={ctx.photos.get(thumb)?.url || thumb} alt="" loading="lazy" />}</span>}
          <span className="adm-item__words">
            <span className="adm-item__title">{title || 'Chưa đặt tên'}</span>
            {about && <span className="adm-item__about">{about}</span>}
          </span>
          {tags}
          <ChevronDown className="adm-item__arrow" size={18} aria-hidden />
        </button>
        {tools}
      </div>
      {isOpen && (
        <div className="adm-item__body">
          <Group path={path} node={node.item} ctx={ctx} locked={locked} />
        </div>
      )}
    </li>
  );
}

function List({ path, node, ctx, bare }) {
  const items = getAt(ctx.doc, path) || [];
  const flexible = node.min !== node.max && !node.frozen;
  const problem = ctx.problems.get(path);
  return (
    <div className="adm-list" id={fieldId(path)}>
      {!bare && <h3>{node.label}</h3>}
      {node.hint && <p className="adm-field__hint">{node.hint}</p>}
      {node.widget === 'map' && (
        <MapBoard items={items} isOpen={(i) => ctx.opened.has(openKeysFor(ctx.doc, `${path}.${i}`).at(-1))} onOpen={(i) => ctx.actions.open(`${path}.${i}`)} />
      )}
      <ol>
        {items.map((item, i) => (
          <Item key={itemKey(node, item, i)} listPath={path} node={node} item={item} index={i} count={items.length} ctx={ctx} />
        ))}
      </ol>
      {problem && <p className="adm-box__problem">{problem.any}</p>}
      {flexible && (
        <div className="adm-list__add">
          <button type="button" className="adm-btn" disabled={items.length >= node.max} onClick={() => ctx.actions.add(path, node)}>
            <Plus size={16} aria-hidden /> Thêm {node.noun}
          </button>
          {items.length >= node.max && <span className="adm-field__hint">Nhiều nhất {node.max} {node.noun}.</span>}
        </div>
      )}
    </div>
  );
}

function Node({ path, node, ctx, locked, top }) {
  if (node.kind === 'list') return <List path={path} node={node} ctx={ctx} bare={top} />;
  if (node.kind !== 'group') return <Leaf path={path} node={node} ctx={ctx} locked={locked} />;
  if (top) return <Group path={path} node={node} ctx={ctx} />;
  return (
    <fieldset className="adm-group">
      <legend>{node.label}</legend>
      <Group path={path} node={node} ctx={ctx} />
    </fieldset>
  );
}

// count: số thay đổi chưa xuất bản trong khối.
export function Block({ id, block, count, ctx }) {
  const nodes = block.paths.map((path) => [path, nodeAt(path)]);
  // Đang gõ ở ô nào thì khung xem thử cuộn tới chỗ đó.
  const follow = (event) => {
    const field = event.target.closest('.adm-field');
    if (field) ctx.actions.look(field.id.slice(2).replace(/-/g, '.'));
  };
  return (
    <section className="adm-block" id={id} onFocus={follow}>
      <header className="adm-block__head">
        <h2>
          {block.title}
          {count > 0 && <span className="adm-tag">{count} thay đổi</span>}
        </h2>
        <button type="button" className="adm-see" onClick={() => ctx.actions.show(block)}>
          <Eye size={16} aria-hidden /> Xem trên trang
        </button>
        {block.note && <p className="adm-field__hint">{block.note}</p>}
      </header>
      <div className="adm-fields">
        {nodes.map(([path, node]) => (
          <Node key={path} path={path} node={node} ctx={ctx} top={nodes.length === 1} />
        ))}
      </div>
    </section>
  );
}
