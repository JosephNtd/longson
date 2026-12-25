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

// Trong lúc đợi.
export const Splash = ({ children }) => (
  <div className="adm-splash" role="status">
    <img src="/images/brand/loading.webp" alt="" width="132" height="132" />
    {children}
  </div>
);
