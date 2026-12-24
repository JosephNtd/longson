// API của trang quản trị: một địa chỉ /api/admin?op=…, dùng chung cho Vercel (api/admin.js) và dev server
// (server/contentPlugin.js). Mọi việc kiểm tra đều làm lại ở đây, không tin dữ liệu trình duyệt gửi lên.
import { createHash } from 'node:crypto';
import { diff, eachField, FILES, fromFiles, toFiles, unknownKeys, UPLOAD_DIR, validate } from '../../src/content/model.js';
import { AdminError, BranchMoved } from './errors.js';
import { commitMessage, readMessage } from './message.js';

const MB = 1024 * 1024;
const MAX_IMAGE = 4 * MB; // Vercel chặn body quá 4,5 MB
const UPLOAD = new RegExp(`^${UPLOAD_DIR}\\d{4}-\\d{2}/[a-z0-9-]{1,48}-([0-9a-f]{8})\\.(webp|jpg|png)$`);

const reply = (status, body, cookie) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...(cookie ? { 'set-cookie': cookie } : {}) },
  });

// Nhìn vào mấy byte đầu của file chứ không tin đuôi file.
function imageType(b) {
  if (b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.toString('latin1', 0, 8) === '\x89PNG\r\n\x1a\n') return 'png';
  return null;
}

async function readBody(request, max) {
  if (Number(request.headers.get('content-length')) > max) throw new AdminError(413, 'too_big', 'File quá nặng.');
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length > max) throw new AdminError(413, 'too_big', 'File quá nặng.');
  return bytes;
}

async function readJson(request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new AdminError(415, 'bad_request', 'Yêu cầu không hợp lệ.');
  try {
    const data = JSON.parse(await readBody(request, 2 * MB));
    if (data && typeof data === 'object') return data;
  } catch (error) {
    if (error instanceof AdminError) throw error;
  }
  throw new AdminError(400, 'bad_request', 'Yêu cầu không hợp lệ.');
}

// Trang khác không gọi được: cookie đã là SameSite=Strict, đây là lớp chặn thứ hai.
function sameOrigin(request) {
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || new URL(request.url).host;
  try {
    return new URL(request.headers.get('origin')).host === host;
  } catch {
    return false;
  }
}

// auth, store: xem auth.js, githubStore.js, localStore.js. needs: tên các biến môi trường còn thiếu.
export function createAdminApi({ auth, store, mode, needs = [] }) {
  const publicState = ({ commit, date, files, shas, images }) => ({ commit, date, files, shas, images });

  // Trang vừa được dev cập nhật thêm trường mới mà máy chủ này còn bản cũ: ghi đè sẽ mất trường đó.
  function checkLayout(files) {
    if (unknownKeys(files).length) throw new AdminError(503, 'updating', 'Trang vừa được cập nhật và đang lên bản mới. Đợi ít phút rồi tải lại.');
  }

  const get = {
    async state() {
      const now = await store.read();
      checkLayout(now.files);
      return publicState(now);
    },
    history: async () => (await store.history()).map(readMessage),
    async version({ query }) {
      const commit = query.get('commit') || '';
      if (!/^[0-9a-f]{7,40}$/.test(commit)) throw new AdminError(400, 'bad_request', 'Không có bản này.');
      const { files } = await store.version(commit);
      return { commit, files };
    },
  };

  const post = {
    async image({ request, query }) {
      const path = query.get('path') || '';
      const [, hash, ext] = path.match(UPLOAD) || [];
      const bytes = await readBody(request, MAX_IMAGE);
      if (!hash || imageType(bytes) !== ext) throw new AdminError(400, 'bad_image', 'File này không phải ảnh WebP, JPG hay PNG.');
      if (!createHash('sha256').update(bytes).digest('hex').startsWith(hash)) throw new AdminError(400, 'bad_image', 'Ảnh bị hỏng trên đường gửi. Thử lại.');
      const sha = await store.saveImage(path, bytes);
      return { path, sha, stamp: auth.stamp(`${path}\n${sha}`) };
    },

    // body: { doc, base: { shas, date } của bản đang mở, images: [kết quả của op=image] }
    async publish({ request, user }) {
      const { doc: sent, base, images = [] } = await readJson(request);
      const issues = validate(sent);
      if (issues.length) throw new AdminError(422, 'invalid', 'Còn ô chưa hợp lệ.', { issues: issues.slice(0, 50) });
      if (!Array.isArray(images) || images.some((i) => !UPLOAD.test(i?.path) || !auth.stamped(`${i.path}\n${i.sha}`, i.stamp))) {
        throw new AdminError(400, 'bad_image', 'Ảnh tải lên không hợp lệ. Thử lại.');
      }
      const next = toFiles(sent);
      const doc = fromFiles(next);

      for (let attempt = 1; ; attempt += 1) {
        const now = await store.read();
        checkLayout(now.files);
        if (Object.values(FILES).some((p) => now.shas[p] !== base?.shas?.[p])) {
          // GitHub có khi vẫn trả về bản cũ trong vài giây sau lần xuất bản trước. Đó không phải là
          // người khác sửa: đợi rồi đọc lại, không thì phần vừa xuất bản sẽ bị gộp ngược về như cũ.
          if (now.date < base?.date && attempt < 4) {
            await new Promise((done) => setTimeout(done, 1500));
            continue;
          }
          throw new AdminError(409, 'conflict', 'Vừa có người khác xuất bản.', publicState(now));
        }
        const files = Object.fromEntries(Object.entries(next).filter(([p, text]) => text !== now.files[p]));
        if (!Object.keys(files).length) return { commit: now.commit, date: now.date, shas: now.shas, unchanged: true };

        const have = new Set(now.images.map((i) => i.path));
        const used = new Set();
        eachField(doc, ({ node, value }) => node.kind === 'image' && value && used.add(value));
        const added = images.filter((i) => used.has(i.path) && !have.has(i.path));
        const lost = [...used].filter((p) => !have.has(p) && !added.some((i) => i.path === p));
        if (lost.length) throw new AdminError(422, 'lost_image', `Không tìm thấy ảnh ${lost[0]}. Chọn lại ảnh đó.`, { lost });

        const message = commitMessage(diff(fromFiles(now.files), doc), user.name);
        try {
          return await store.commit({ parent: now, files, images: added, message });
        } catch (error) {
          if (!(error instanceof BranchMoved)) throw error;
          if (attempt >= 4) throw new AdminError(503, 'github_busy', 'Repo đang có người đẩy code lên liên tục. Thử lại sau ít phút.');
        }
      }
    },
  };

  return async function handle(request) {
    try {
      const query = new URL(request.url, 'http://localhost').searchParams;
      const op = query.get('op') || '';
      const isPost = request.method === 'POST';
      if (!isPost && request.method !== 'GET') return reply(405, { code: 'bad_request', message: 'Yêu cầu không hợp lệ.' });
      if (isPost && !sameOrigin(request)) return reply(403, { code: 'bad_origin', message: 'Yêu cầu không hợp lệ.' });
      if (needs.length) return reply(503, { code: 'setup', message: 'Trang quản trị chưa được cài đặt xong.', needs });

      if (isPost && op === 'login') {
        const { credential } = await readJson(request);
        const result = await auth.login(String(credential)).catch((error) => {
          console.error('login', error.code || error.name);
          return {};
        });
        if (result.denied) return reply(403, { code: 'denied', message: `Tài khoản ${result.denied} chưa được cấp quyền.` });
        if (!result.user) return reply(401, { code: 'bad_login', message: 'Google không xác nhận được lần đăng nhập này. Thử lại.' });
        return reply(200, { user: { name: result.user.name, email: result.user.email }, mode }, result.cookie);
      }
      if (isPost && op === 'logout') return reply(200, {}, auth.logout);

      const user = await auth.user(request);
      if (!isPost && op === 'session') {
        return reply(200, { user: user && { name: user.name, email: user.email }, clientId: auth.clientId, mode }, user?.cookie);
      }
      if (!user) return reply(401, { code: 'signed_out', message: 'Phiên đăng nhập đã hết. Đăng nhập lại để tiếp tục.' });

      const run = (isPost ? post : get)[op];
      if (!run || !Object.hasOwn(isPost ? post : get, op)) return reply(404, { code: 'bad_request', message: 'Yêu cầu không hợp lệ.' });
      return reply(200, await run({ request, query, user }));
    } catch (error) {
      if (error instanceof AdminError) return reply(error.status, { code: error.code, message: error.message, ...error.extra });
      console.error(error);
      return reply(500, { code: 'crash', message: 'Máy chủ gặp lỗi. Thử lại sau ít phút.' });
    }
  };
}
