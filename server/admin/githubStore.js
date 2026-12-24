// Đọc và ghi nội dung ngay trong repo GitHub. Mỗi lần xuất bản là MỘT commit gồm cả chữ lẫn ảnh, nên trang
// không bao giờ ở trạng thái nửa cũ nửa mới, và Vercel chỉ build một lần.
//
// Không ghi author cho commit: GitHub lấy chính chủ khoá làm tác giả. Vercel gói Hobby chỉ build commit của
// chủ tài khoản (https://vercel.com/docs/deployments/troubleshoot-project-collaboration), nên khoá phải là
// của người đang giữ project trên Vercel. Tên người sửa nằm trong nội dung commit (message.js).
import { createHash } from 'node:crypto';
import { FILES } from '../../src/content/model.js';
import { AdminError, BranchMoved } from './errors.js';

const PATHS = Object.values(FILES);

export const gitSha = (data) => {
  const bytes = Buffer.from(data);
  return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
};

const PHOTO = /^public(\/(?:images|long-son-map\/assets)\/.+\.(?:webp|jpe?g|png))$/i;

export function githubStore({ token, repo, branch }) {
  const texts = new Map(); // mã blob → nội dung; cùng mã thì nội dung không bao giờ đổi

  async function gh(path, body, method = body ? 'POST' : 'GET') {
    let res;
    try {
      res = await fetch(`https://api.github.com/repos/${repo}${path}`, {
        method,
        headers: {
          authorization: `Bearer ${token}`,
          accept: 'application/vnd.github+json',
          'x-github-api-version': '2022-11-28',
          'user-agent': 'content-admin',
        },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      throw new AdminError(502, 'github_down', 'Không kết nối được GitHub. Thử lại sau ít phút.');
    }
    if (res.ok) return res.json();
    if (method === 'PATCH' && (res.status === 409 || res.status === 422)) throw new BranchMoved();
    console.error('GitHub', res.status, method, path.replace(/[0-9a-f]{40}/g, '…'));
    if (res.status === 401) throw new AdminError(502, 'github_token', 'Khoá GitHub sai hoặc đã hết hạn. Người giữ tài khoản Vercel cần tạo khoá mới.');
    if (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0') throw new AdminError(502, 'github_busy', 'GitHub đang giới hạn số lần gọi. Thử lại sau ít phút.');
    if (res.status === 403 || res.status === 404) throw new AdminError(502, 'github_access', `Khoá GitHub chưa có quyền ghi vào repo, hoặc không có nhánh “${branch}”.`);
    throw new AdminError(502, 'github_down', 'GitHub đang gặp lỗi. Thử lại sau ít phút.');
  }

  const readText = async (sha) => {
    if (!texts.has(sha)) {
      const blob = await gh(`/git/blobs/${sha}`);
      texts.set(sha, Buffer.from(blob.content, 'base64').toString('utf8'));
    }
    return texts.get(sha);
  };

  async function snapshot(commit) {
    const info = await gh(`/git/commits/${commit}`);
    const { tree, truncated } = await gh(`/git/trees/${info.tree.sha}?recursive=1`);
    if (truncated) throw new AdminError(502, 'github_big', 'Repo có quá nhiều file, GitHub không trả về đủ.');
    const shas = Object.fromEntries(tree.filter((e) => PATHS.includes(e.path)).map((e) => [e.path, e.sha]));
    if (PATHS.some((p) => !shas[p])) throw new AdminError(409, 'old_layout', 'Bản này có từ trước khi có trang quản trị nên không mở được.');
    const files = Object.fromEntries(await Promise.all(PATHS.map(async (p) => [p, await readText(shas[p])])));
    return {
      commit,
      tree: info.tree.sha,
      date: info.committer.date,
      files,
      shas,
      images: tree.flatMap((e) => (PHOTO.test(e.path) ? [{ path: e.path.match(PHOTO)[1], size: e.size }] : [])),
    };
  }

  return {
    async read() {
      const ref = await gh(`/git/ref/heads/${encodeURI(branch)}`);
      return snapshot(ref.object.sha);
    },

    version: snapshot,

    async saveImage(path, bytes) {
      const { sha } = await gh('/git/blobs', { content: bytes.toString('base64'), encoding: 'base64' });
      return sha;
    },

    // files: { đường dẫn: nội dung }, images: [{ path, sha }]. parent: kết quả read() mà các file này dựa vào.
    async commit({ parent, files, images, message }) {
      const entry = { mode: '100644', type: 'blob' };
      const tree = await gh('/git/trees', {
        base_tree: parent.tree,
        tree: [
          ...Object.entries(files).map(([path, content]) => ({ ...entry, path, content })),
          ...images.map(({ path, sha }) => ({ ...entry, path: `public${path}`, sha })),
        ],
      });
      const commit = await gh('/git/commits', { message, tree: tree.sha, parents: [parent.commit] });
      await gh(`/git/refs/heads/${encodeURI(branch)}`, { sha: commit.sha, force: false }, 'PATCH');
      return { commit: commit.sha, date: commit.committer.date, shas: { ...parent.shas, ...Object.fromEntries(Object.entries(files).map(([p, text]) => [p, gitSha(text)])) } };
    },

    async history() {
      const list = await gh(`/commits?sha=${encodeURIComponent(branch)}&path=src/content&per_page=40`);
      return list.map((c) => ({ commit: c.sha, date: c.commit.committer.date, message: c.commit.message, author: c.commit.author.name }));
    },
  };
}
