// Tấm báo sau khi bấm Xuất bản: con tem được đóng dấu, rồi ba chặng cho tới lúc khách xem được. Không chặn
// việc đang làm; xong thì tự cất sau ít giây.
import { Check, ExternalLink, Loader2, TriangleAlert, X } from 'lucide-react';
import { useEffect } from 'react';
import { Postmark, Stamp } from './Postage.jsx';

const LINGER = 12000;

function Step({ state, children }) {
  const Icon = { done: Check, busy: Loader2, wrong: TriangleAlert }[state];
  return (
    <li className={`is-${state}`}>
      <span>{Icon && <Icon className={state === 'busy' ? 'adm-spin' : undefined} size={14} strokeWidth={2.6} aria-hidden />}</span>
      {children}
    </li>
  );
}

export default function PublishProgress({ count, deploy, mode, onClose }) {
  const isLive = deploy === 'live';
  useEffect(() => {
    if (!isLive) return undefined;
    const timer = setTimeout(onClose, LINGER);
    return () => clearTimeout(timer);
  }, [isLive, onClose]);

  return (
    <aside className="adm-sent" aria-label="Tình trạng xuất bản">
      <div className="adm-sent__post">
        <Stamp />
        <Postmark text="ĐÃ GỬI ĐI" />
      </div>
      <div className="adm-sent__body">
        <h2>{isLive ? 'Đã lên trang' : 'Đã xuất bản'}</h2>
        <ol>
          <Step state="done">{mode === 'local' ? 'Ghi vào thư mục dự án' : `Gửi ${count} thay đổi`}</Step>
          <Step state={isLive ? 'done' : deploy === 'late' ? 'wrong' : 'busy'}>{deploy === 'late' ? 'Dựng lại trang: lâu bất thường, vào Vercel xem có lỗi không' : 'Dựng lại trang'}</Step>
          <Step state={isLive ? 'done' : 'next'}>Khách xem được bản mới</Step>
        </ol>
        {isLive && (
          <a className="adm-link" href="/" target="_blank" rel="noreferrer">
            Mở trang xem <ExternalLink size={14} aria-hidden />
          </a>
        )}
      </div>
      <button type="button" className="adm-icon" onClick={onClose} aria-label="Cất tấm báo này">
        <X size={17} aria-hidden />
      </button>
    </aside>
  );
}
