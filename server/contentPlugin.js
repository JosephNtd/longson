// Plugin Vite lo phần nội dung trong src/content:
//   lúc build   kiểm tra nội dung (sai khuôn thì dừng, Vercel giữ nguyên bản đang chạy), ghi
//               /content-version.json để trang quản trị biết bản mới đã lên trang chưa
//   index.html  thay %HERO_IMAGE% bằng ảnh nền đầu trang, để ảnh tải trước luôn đúng ảnh đang dùng
//   chạy ở máy  phục vụ /api/admin, ghi thẳng vào file, không cần đăng nhập
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { normalizePath } from 'vite';
import { FILES, fromFiles, unevenLists, unknownKeys, validate } from '../src/content/model.js';
import { localAuth } from './admin/auth.js';
import { gitSha } from './admin/githubStore.js';
import { createAdminApi } from './admin/handler.js';
import { localStore } from './admin/localStore.js';

const VERSION_FILE = 'content-version.json';
const SELF_WRITE_MS = 3000;

export function contentPlugin() {
  let config;
  const selfWrites = new Map(); // file trang quản trị vừa tự ghi → lúc ghi

  const readFiles = () =>
    Object.fromEntries(Object.values(FILES).map((p) => [p, readFileSync(join(config.root, p), 'utf8').replace(/\r\n/g, '\n')]));
  const version = () =>
    JSON.stringify({ builtAt: new Date().toISOString(), files: Object.fromEntries(Object.entries(readFiles()).map(([p, text]) => [p, gitSha(text)])) });

  function serveAdmin(server) {
    const api = createAdminApi({
      mode: 'local',
      auth: localAuth,
      store: localStore(config.root, (file) => selfWrites.set(normalizePath(file), Date.now())),
    });
    async function answer(req, res, next) {
      const { pathname, search } = new URL(req.originalUrl || req.url, 'http://localhost');
      if (pathname === '/admin') {
        res.writeHead(302, { location: `/admin/${search}` }).end();
        return;
      }
      if (pathname === `/${VERSION_FILE}`) {
        res.setHeader('content-type', 'application/json');
        res.end(version());
        return;
      }
      if (pathname !== '/api/admin') return next();

      // Không có đăng nhập, nên chỉ nhận kết nối từ chính máy này và chỉ qua tên localhost.
      const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
      if (!local || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || '')) {
        res.writeHead(403, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ code: 'bad_origin', message: 'Bản chạy ở máy chỉ mở được bằng http://localhost trên chính máy đó.' }));
        return;
      }
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const request = new Request(`http://${req.headers.host}${pathname}${search}`, {
        method: req.method,
        headers: Object.entries(req.headers).filter(([, v]) => typeof v === 'string'),
        body: chunks.length ? Buffer.concat(chunks) : undefined,
      });
      const response = await api(request);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    }
    // Đóng thẻ giữa lúc đang gửi ảnh thì đọc body báo lỗi: chuyển cho Vite, đừng để sập dev server.
    server.middlewares.use((req, res, next) => answer(req, res, next).catch(next));
  }

  return {
    name: 'long-son-content',
    configResolved(resolved) {
      config = resolved;
    },

    buildStart() {
      const files = readFiles();
      const issues = validate(fromFiles(files));
      const say = (i) => `${i.path}${i.lang ? ` (${i.lang})` : ''}: ${i.message}`;
      issues.filter((i) => i.soft).forEach((i) => this.warn(`Nội dung: ${say(i)}`));
      const broken = [
        ...unknownKeys(files).map((key) => `${key}: chưa khai báo trong src/content/schema.js`),
        ...unevenLists(files),
        ...issues.filter((i) => !i.soft).map(say),
      ];
      if (!broken.length) return;
      const report = `Nội dung trong src/content sai khuôn:\n  ${broken.join('\n  ')}`;
      if (config.command === 'build') this.error(report);
      else this.warn(report);
    },

    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html.replace('%HERO_IMAGE%', () => JSON.parse(readFiles()[FILES.vi]).hero.image),
    },

    generateBundle() {
      if (config.mode !== 'admin') this.emitFile({ type: 'asset', fileName: VERSION_FILE, source: version() });
    },

    configureServer: serveAdmin,
    configurePreviewServer: serveAdmin,

    // Trang quản trị vừa ghi file nội dung: đừng tải lại chính nó. Trang chính mở ở thẻ khác thì bấm F5.
    handleHotUpdate({ file }) {
      if (Date.now() - (selfWrites.get(file) || 0) < SELF_WRITE_MS) return [];
    },
  };
}
