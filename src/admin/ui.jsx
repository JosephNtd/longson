// Vài mảnh giao diện nhỏ dùng chung trong trang quản trị.
import { Undo2, X } from 'lucide-react';
import { useEffect, useRef } from 'react';

export const cls = (...names) => names.filter(Boolean).join(' ');

// Khung của một ô nhập: tên gọi, gợi ý, nút trả về nội dung đang dùng.
export function Shell({ id, node, changed, onRevert, half, note, children }) {
  return (
    <div id={id} className={cls('adm-field', half && 'is-half', changed && 'is-changed')}>
      <div className="adm-field__head">
        <span className="adm-field__label" id={`${id}-ten`}>
          {node.label}
        </span>
        {changed && (
          <button type="button" className="adm-link" onClick={onRevert} title="Trả ô này về nội dung đang dùng">
            <Undo2 size={14} aria-hidden /> Trả về cũ
          </button>
        )}
      </div>
      {node.hint && <p className="adm-field__hint">{node.hint}</p>}
      {children}
      {note}
    </div>
  );
}

// options: [[giá trị, nội dung hiện, tên đầy đủ?]]
export function Segmented({ label, value, onChange, options }) {
  return (
    <div className="adm-segmented" role="group" aria-label={label}>
      {options.map(([option, content, name]) => (
        <button
          key={option}
          type="button"
          className={cls('adm-segmented__item', value === option && 'is-on')}
          aria-pressed={value === option}
          aria-label={name}
          title={name}
          onClick={() => onChange(option)}
        >
          {content}
        </button>
      ))}
    </div>
  );
}

// <dialog> có sẵn của trình duyệt: tự giữ focus bên trong, Esc hoặc bấm ra ngoài để đóng.
function Modal({ className, label, closable = true, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el.open) el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        if (closable) onClose();
      }}
      onMouseDown={(event) => closable && event.target === ref.current && onClose()}
    >
      {children}
    </dialog>
  );
}

export function Dialog({ title, onClose, children, footer, size = 'medium', closable = true }) {
  return (
    <Modal className={`adm-dialog is-${size}`} label={title} closable={closable} onClose={onClose}>
      <div className="adm-dialog__inner">
        <header className="adm-dialog__head">
          <h2>{title}</h2>
          {closable && (
            <button type="button" className="adm-icon" onClick={onClose} aria-label="Đóng">
              <X size={18} aria-hidden />
            </button>
          )}
        </header>
        <div className="adm-dialog__body">{children}</div>
        {footer && <footer className="adm-dialog__foot">{footer}</footer>}
      </div>
    </Modal>
  );
}

// Ngăn kéo từ mép trái, cho menu trên điện thoại.
export const Drawer = ({ label, onClose, children }) => (
  <Modal className="adm-drawer" label={label} onClose={onClose}>
    {children}
  </Modal>
);

export function Notice({ tone = 'info', children }) {
  return <div className={`adm-notice is-${tone}`}>{children}</div>;
}

// Mép giấy xé phủ lên cạnh dưới của ảnh, kéo giãn theo bề ngang.
const EDGE = Array.from({ length: 121 }, (_, i) => [1200 - i * 10, 11 + 4 * Math.sin(i / 15) + 2.5 * Math.sin(i / 4.3 + 2) + ((i * 37) % 11) * 0.5]);
const edge = (lift) => `M1200,30H0V30${EDGE.slice().reverse().map(([x, y]) => `L${x},${(y - lift).toFixed(1)}`).join('')}Z`;
const [FIBER, PAPER] = [edge(3), edge(0)];

export const TornEdge = () => (
  <svg className="adm-torn" viewBox="0 0 1200 30" preserveAspectRatio="none" aria-hidden="true">
    <path className="adm-torn__fiber" d={FIBER} />
    <path d={PAPER} />
  </svg>
);

// Hình tròn mang chữ cái đầu của hai từ cuối trong tên: "Nguyễn Văn Một" → VM.
export const Avatar = ({ name }) => (
  <span className="adm-avatar" aria-hidden="true">
    {name.trim().split(/\s+/).slice(-2).map((word) => word[0]).join('').toUpperCase()}
  </span>
);

const midnight = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
export function formatDate(iso) {
  const date = new Date(iso);
  const clock = date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const days = Math.round((midnight(new Date()) - midnight(date)) / 86400000);
  if (days === 0) return `${clock} hôm nay`;
  if (days === 1) return `${clock} hôm qua`;
  return `${clock} ${date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}`;
}
