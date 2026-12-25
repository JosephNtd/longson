// Thanh bên: các phần của trang nối nhau thành một lộ trình, đúng thứ tự khách cuộn qua; phần đang mở bày
// thêm từng khối bên trong. Trên điện thoại nằm trong ngăn kéo.
import { ExternalLink, History, Laptop, LogOut } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { SECTIONS } from '../content/schema.js';
import { HOME, iconOf } from './sections.js';
import { Avatar, cls } from './ui.jsx';

function Stop({ id, title, count, isOn, onOpen, children }) {
  const Icon = iconOf(id);
  return (
    <li className={cls('adm-nav__stop', isOn && 'is-on')}>
      <button type="button" className="adm-nav__item" aria-current={isOn ? 'page' : undefined} title={title} onClick={() => onOpen(id)}>
        <span className="adm-nav__icon">
          <Icon size={18} aria-hidden />
        </span>
        <span className="adm-nav__text">{title}</span>
        {count > 0 && (
          <span className="adm-count" title={`${count} thay đổi chưa xuất bản`}>
            {count}
          </span>
        )}
      </button>
      {children}
    </li>
  );
}

// current: mã phần đang mở. spot: khối đang ở trước mắt. counts: số thay đổi theo mã phần.
export default function Sidebar({ current, spot, counts, user, mode, onOpen, onBlock, onHistory, onLogout }) {
  const listRef = useRef(null);
  useEffect(() => {
    listRef.current.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, [current]);

  const stop = (section) => (
    <Stop key={section.id} id={section.id} title={section.title} count={counts[section.id]} isOn={section.id === current} onOpen={onOpen}>
      {section.id === current && section.blocks.length > 1 && (
        <ul className="adm-nav__sub">
          {section.blocks.map((block, i) => (
            <li key={block.title}>
              <button type="button" className={cls(i === spot && 'is-here')} aria-current={i === spot ? 'location' : undefined} onClick={() => onBlock(i)}>
                {block.title}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Stop>
  );

  return (
    <nav className="adm-nav" aria-label="Các phần của trang">
      <div className="adm-nav__brand">
        <span className="adm-nav__logo">
          <img src="/images/brand/logo-doan-tncs-hcm.webp" alt="" width="29" height="32" />
        </span>
        <span className="adm-nav__text">
          Long Sơn <small>Quản lý nội dung</small>
        </span>
      </div>
      <div className="adm-nav__list" ref={listRef}>
        <ul>
          <Stop id={HOME} title="Tổng quan" isOn={!SECTIONS.some((s) => s.id === current)} onOpen={onOpen} />
        </ul>
        <p className="adm-nav__label" id="adm-lo-trinh">
          Theo lượt cuộn trang
        </p>
        <ul className="adm-nav__route" aria-labelledby="adm-lo-trinh">
          {SECTIONS.filter((s) => !s.shared).map(stop)}
        </ul>
        <p className="adm-nav__label" id="adm-dung-chung">
          Dùng chung
        </p>
        <ul aria-labelledby="adm-dung-chung">{SECTIONS.filter((s) => s.shared).map(stop)}</ul>
      </div>
      <div className="adm-nav__foot">
        <button type="button" className="adm-nav__tool" title="Các lần xuất bản" onClick={onHistory}>
          <History size={17} aria-hidden /> <span className="adm-nav__text">Các lần xuất bản</span>
        </button>
        <a className="adm-nav__tool" href="/" target="_blank" rel="noreferrer" title="Mở trang đang chạy">
          <ExternalLink size={17} aria-hidden /> <span className="adm-nav__text">Mở trang đang chạy</span>
        </a>
        <div className="adm-nav__user">
          {mode === 'local' ? (
            <span className="adm-avatar">
              <Laptop size={17} aria-hidden />
            </span>
          ) : (
            <Avatar name={user.name} />
          )}
          <span className="adm-nav__text">
            {user.name}
            {user.email && <small>{user.email}</small>}
          </span>
          {mode !== 'local' && (
            <button type="button" className="adm-nav__out" onClick={onLogout} aria-label="Đăng xuất" title="Đăng xuất">
              <LogOut size={17} aria-hidden />
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
