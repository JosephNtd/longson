import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { contentPlugin } from './server/contentPlugin.js';

// npm run build chạy hai lượt: trang chính, rồi trang quản trị (--mode admin) vào dist/admin.
// Tách riêng để trang quản trị không làm đổi cách chia file và thứ tự CSS của trang chính.
const adminBuild = {
  rollupOptions: { input: ['admin/index.html', 'admin/preview.html'] },
  assetsDir: 'admin/assets',
  emptyOutDir: false,
  copyPublicDir: false,
};

export default defineConfig(({ mode }) => ({
  plugins: [react(), contentPlugin()],
  build: mode === 'admin' ? adminBuild : {},
}));
