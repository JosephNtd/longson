// Bản chạy ở máy (npm run dev): đọc và ghi thẳng vào file trong thư mục dự án. Lịch sử lấy từ git.
import { execFile } from 'node:child_process';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { FILES } from '../../src/content/model.js';
import { AdminError } from './errors.js';
import { gitSha } from './githubStore.js';

const run = promisify(execFile);
const PATHS = Object.values(FILES);
const lf = (text) => text.replace(/\r\n/g, '\n');

// onWrite(đường dẫn tuyệt đối): gọi ngay trước khi ghi, để dev server biết mà không tải lại trang quản trị.
export function localStore(root, onWrite = () => {}) {
  const git = async (...args) => (await run('git', ['-C', root, ...args], { maxBuffer: 1e8 })).stdout;
  const save = async (path, data) => {
    const file = join(root, path);
    onWrite(file);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, data);
  };

  return {
    async read() {
      const files = Object.fromEntries(await Promise.all(PATHS.map(async (p) => [p, lf(await readFile(join(root, p), 'utf8'))])));
      const images = [];
      for (const dir of ['images', 'long-son-map/assets']) {
        for (const name of await readdir(join(root, 'public', dir), { recursive: true })) {
          if (!/\.(webp|jpe?g|png)$/i.test(name)) continue;
          const path = `/${dir}/${name.replace(/\\/g, '/')}`;
          images.push({ path, size: (await stat(join(root, 'public', path))).size });
        }
      }
      const shas = Object.fromEntries(PATHS.map((p) => [p, gitSha(files[p])]));
      const times = await Promise.all(PATHS.map(async (p) => (await stat(join(root, p))).mtimeMs));
      return { commit: 'local', date: new Date(Math.max(...times)).toISOString(), files, shas, images };
    },

    async version(commit) {
      try {
        const files = Object.fromEntries(await Promise.all(PATHS.map(async (p) => [p, lf(await git('show', `${commit}:${p}`))])));
        return { commit, files };
      } catch {
        throw new AdminError(409, 'old_layout', 'Bản này có từ trước khi có trang quản trị nên không mở được.');
      }
    },

    async saveImage(path, bytes) {
      await save(`public${path}`, bytes);
      return gitSha(bytes);
    },

    async commit({ parent, files }) {
      for (const [path, text] of Object.entries(files)) await save(path, text);
      return { commit: 'local', date: new Date().toISOString(), shas: { ...parent.shas, ...Object.fromEntries(Object.entries(files).map(([p, text]) => [p, gitSha(text)])) } };
    },

    async history() {
      const log = await git('log', '-40', '--format=%H%x1f%cI%x1f%an%x1f%B%x1e', '--', 'src/content');
      return log.split('\x1e').map((s) => s.trim()).filter(Boolean).map((row) => {
        const [commit, date, author, message] = row.split('\x1f');
        return { commit, date, author, message: message.trim() };
      });
    },
  };
}
