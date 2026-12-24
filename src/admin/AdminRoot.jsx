import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import Editor from './Editor.jsx';
import { Notice } from './ui.jsx';

const GOOGLE = 'https://accounts.google.com/gsi/client?hl=vi';

let loading;
const loadGoogle = () =>
  (loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GOOGLE;
    script.async = true;
    script.onload = () => resolve(window.google.accounts.id);
    script.onerror = () => {
      loading = undefined;
      reject(new Error('Không tải được nút đăng nhập của Google. Kiểm tra mạng hoặc tiện ích chặn quảng cáo rồi tải lại trang.'));
    };
    document.head.append(script);
  }));

function Login({ clientId, message, onUser }) {
  const buttonRef = useRef(null);
  const [wrong, setWrong] = useState('');
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);

  // Cửa sổ đăng nhập bị trình duyệt chặn thì Google chỉ ghi vào Console, người bấm không thấy gì. Google mở
  // cửa sổ bằng window.open của trang này, bị chặn thì hàm đó không trả về cửa sổ nào.
  useEffect(() => {
    const { open } = window;
    window.open = (...args) => {
      const popup = open.apply(window, args);
      setBlocked(!popup || popup.closed);
      return popup;
    };
    return () => {
      window.open = open;
    };
  }, []);

  useEffect(() => {
    let gone = false;
    loadGoogle().then(
      (google) => {
        if (gone) return;
        google.initialize({
          client_id: clientId,
          ux_mode: 'popup',
          callback: async ({ credential }) => {
            setBusy(true);
            setBlocked(false);
            setWrong('');
            try {
              onUser(await api.login(credential));
            } catch (error) {
              setWrong(error.message);
              setBusy(false);
            }
          },
        });
        google.renderButton(buttonRef.current, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', locale: 'vi' });
      },
      (error) => setWrong(error.message)
    );
    return () => {
      gone = true;
    };
  }, [clientId, onUser]);

  return (
    <div className="adm-gate">
      <img src="/images/brand/logo-doan-tncs-hcm.webp" alt="" width="58" height="64" />
      <h1>Quản lý nội dung trang Long Sơn</h1>
      <p>Đăng nhập bằng tài khoản Google đã được cấp quyền.</p>
      {(wrong || message) && <Notice tone={wrong ? 'wrong' : 'warn'}>{wrong || message}</Notice>}
      <div ref={buttonRef} className="adm-gate__google" aria-busy={busy} />
      <div role="status">
        {blocked && (
          <Notice tone="warn">
            Trình duyệt đang chặn cửa sổ đăng nhập. Hãy cho phép trang này mở cửa sổ bật lên (pop-up) rồi bấm lại. Trên máy tính, nút cho phép thường nằm ở
            cuối thanh địa chỉ.
          </Notice>
        )}
      </div>
    </div>
  );
}

function Setup({ needs }) {
  return (
    <div className="adm-gate">
      <h1>Trang quản trị chưa cài đặt xong</h1>
      <p>Trên Vercel, vào Settings → Environment Variables và thêm:</p>
      <ul>
        {needs.map((name) => (
          <li key={name}>
            <code>{name}</code>
          </li>
        ))}
      </ul>
      <p>Thêm xong phải Redeploy thì mới có tác dụng. Cách lấy từng giá trị nằm trong README.md, mục “Trang quản trị”.</p>
    </div>
  );
}

export default function AdminRoot() {
  const [state, setState] = useState({ step: 'loading' });

  const check = useCallback(async (message) => {
    try {
      const session = await api.session();
      setState({ step: session.user ? 'editor' : 'login', message, ...session });
    } catch (error) {
      setState(error.code === 'setup' ? { step: 'setup', needs: error.needs } : { step: 'failed', message: error.message });
    }
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  const signIn = useCallback((session) => setState((now) => ({ ...now, ...session, step: 'editor', message: '' })), []);
  const signedOut = useCallback(() => check('Phiên đăng nhập đã hết. Đăng nhập lại để làm tiếp, bản nháp vẫn còn.'), [check]);
  const logout = useCallback(async () => {
    await api.logout().catch(() => {});
    check();
  }, [check]);

  if (state.step === 'editor') return <Editor user={state.user} mode={state.mode} onSignedOut={signedOut} onLogout={logout} />;
  if (state.step === 'login') return <Login clientId={state.clientId} message={state.message} onUser={signIn} />;
  if (state.step === 'setup') return <Setup needs={state.needs} />;
  if (state.step === 'failed') {
    return (
      <div className="adm-gate">
        <h1>Chưa mở được trang quản trị</h1>
        <p>{state.message}</p>
        <button type="button" className="adm-btn adm-btn--main" onClick={() => check()}>
          Thử lại
        </button>
      </div>
    );
  }
  return (
    <div className="adm-gate" role="status">
      <Loader2 className="adm-spin" size={22} aria-hidden /> Đang mở
    </div>
  );
}
