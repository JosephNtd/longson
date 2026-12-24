// Vercel Function: /api/admin. Cách lấy và đặt các biến môi trường: README.md, mục "Trang quản trị".
import { googleAuth, parseEmails } from '../server/admin/auth.js';
import { githubStore } from '../server/admin/githubStore.js';
import { createAdminApi } from '../server/admin/handler.js';

const { env } = process;
const clientId = (env.GOOGLE_CLIENT_ID || '').trim();
const token = (env.GITHUB_TOKEN || '').trim();
const emails = parseEmails(env.ADMIN_EMAILS);
// Vercel cho sẵn tên repo và nhánh của bản đang chạy. Bản xem trước của một nhánh thì xuất bản vào chính
// nhánh đó, không đụng tới trang chính.
const repo = env.GITHUB_REPO || (env.VERCEL_GIT_REPO_OWNER && `${env.VERCEL_GIT_REPO_OWNER}/${env.VERCEL_GIT_REPO_SLUG}`) || '';
const branch = env.GITHUB_BRANCH || env.VERCEL_GIT_COMMIT_REF || 'main';

const needs = [
  ['GITHUB_TOKEN', token],
  ['GOOGLE_CLIENT_ID', clientId.endsWith('.apps.googleusercontent.com')],
  ['ADMIN_EMAILS', emails.length],
  ['GITHUB_REPO', /^[\w.-]+\/[\w.-]+$/.test(repo)],
].flatMap(([name, ok]) => (ok ? [] : [name]));

const handle = createAdminApi(
  needs.length
    ? { needs }
    : { mode: 'github', auth: googleAuth({ clientId, emails, secret: token }), store: githubStore({ token, repo, branch }) }
);

export default { fetch: (request) => handle(request) };
