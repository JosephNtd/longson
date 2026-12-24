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

// Hộp thoại dùng <dialog> có sẵn của trình duyệt: tự giữ focus bên trong, Esc để đóng.
export function Dialog({ title, onClose, children, footer, size = 'medium', closable = true }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el.open) el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`adm-dialog is-${size}`}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        if (closable) onClose();
      }}
      onMouseDown={(event) => closable && event.target === ref.current && onClose()}
    >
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
    </dialog>
  );
}

export function Notice({ tone = 'info', children }) {
  return <div className={`adm-notice is-${tone}`}>{children}</div>;
}

const dateFormat = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
export const formatDate = (iso) => dateFormat.format(new Date(iso));
