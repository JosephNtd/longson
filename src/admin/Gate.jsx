import { Component } from 'react';
import { Postmark, Stamp } from './Postage.jsx';

// Tấm bưu thiếp cho những màn đứng ngoài trang soạn: đăng nhập, chưa cài đặt, báo lỗi.
export default function Gate({ title, children }) {
  return (
    <div className="adm-gate">
      <div className="adm-gate__card">
        <div className="adm-gate__photo">
          <img src="/images/hero-assets/hero-river.webp" alt="" />
          <p>
            <img src="/images/brand/logo-doan-tncs-hcm.webp" alt="" width="40" height="44" />
            <span>
              Long Sơn <small>Quản lý nội dung</small>
            </span>
          </p>
        </div>
        <main className="adm-gate__side">
          <div className="adm-gate__post">
            <Postmark text="QUẢN LÝ NỘI DUNG" />
            <Stamp />
          </div>
          <h1>{title}</h1>
          {children}
        </main>
      </div>
    </div>
  );
}

// Lỗi bất ngờ lúc vẽ trang thì React gỡ sạch, chỉ còn nền trống. Thay bằng lời báo và lối làm tiếp.
export class Guard extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <Gate title="Trang quản trị vừa gặp lỗi">
        <p>Bản nháp tự lưu trên máy này, tải lại trang là làm tiếp được. Vẫn lỗi thì chụp màn này gửi người phụ trách trang.</p>
        <code>{String(error)}</code>
        <div className="adm-gate__ways">
          <button type="button" className="adm-btn adm-btn--main" onClick={() => window.location.reload()}>
            Tải lại trang
          </button>
          <button type="button" className="adm-btn" onClick={() => window.location.assign(window.location.pathname)}>
            Về trang Tổng quan
          </button>
        </div>
      </Gate>
    );
  }
}

// Trong lúc đợi.
export const Splash = ({ children }) => (
  <div className="adm-splash" role="status">
    <img src="/images/brand/loading.webp" alt="" width="132" height="132" />
    {children}
  </div>
);
