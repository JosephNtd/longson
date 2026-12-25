import { useSyncExternalStore } from 'react';

// Cỡ màn quyết định cách bày cả trang, nên hỏi ở một chỗ rồi gắn class cho CSS dùng (is-phone, is-rail…):
//   phone    menu thành ngăn kéo, nút chính nằm dưới đáy, cả trang cuộn
//   tablet   menu thu còn dải biểu tượng, xem thử mở đè lên
//   laptop   thêm khung xem thử bên phải
//   desktop  menu đầy đủ và khung xem thử
const SIZES = [
  ['desktop', 1340],
  ['laptop', 1120],
  ['tablet', 760],
].map(([name, min]) => [name, window.matchMedia(`(min-width: ${min}px)`)]);

const read = () => SIZES.find(([, query]) => query.matches)?.[0] || 'phone';
const subscribe = (tell) => {
  SIZES.forEach(([, query]) => query.addEventListener('change', tell));
  return () => SIZES.forEach(([, query]) => query.removeEventListener('change', tell));
};

export const useScreen = () => useSyncExternalStore(subscribe, read);
