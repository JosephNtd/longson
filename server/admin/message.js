// Nội dung commit mỗi lần xuất bản, và đọc ngược lại cho mục Lịch sử của trang quản trị.
import { locate } from '../../src/content/model.js';

const BY = 'Người sửa: ';
const TITLE = 'Cập nhật nội dung';
const MAX_LINES = 40;
const LANG = { vi: ' (tiếng Việt)', en: ' (tiếng Anh)' };

function line({ type, trail, lang, noun }) {
  const where = trail.join(' › ');
  if (type === 'add') return `Thêm ${noun}: ${where}`;
  if (type === 'remove') return `Xoá ${noun}: ${where}`;
  if (type === 'move') return `Đổi thứ tự: ${where}`;
  if (type === 'review') return `Đã xem lại bản Anh: ${where}`;
  return where + (LANG[lang] || '');
}

export function commitMessage(changes, name) {
  const sections = [...new Set(changes.map((c) => locate(c.path)?.section.title).filter(Boolean))];
  const lines = changes.map((c) => `- ${[locate(c.path)?.section.title, line(c)].filter(Boolean).join(': ')}`);
  const more = lines.length - MAX_LINES;
  return [
    `${TITLE}${sections.length ? `: ${sections.join(', ')}` : ''}`,
    '',
    ...lines.slice(0, MAX_LINES),
    ...(more > 0 ? [`- và ${more} thay đổi khác`] : []),
    '',
    `${BY}${name}`,
  ].join('\n');
}

export function readMessage({ commit, date, message, author }) {
  const rows = message.split('\n');
  const by = rows.find((r) => r.startsWith(BY))?.slice(BY.length);
  return {
    commit,
    date,
    title: by ? rows[0].replace(new RegExp(`^${TITLE}:? ?`), '') || TITLE : rows[0],
    lines: by ? rows.filter((r) => r.startsWith('- ')).map((r) => r.slice(2)) : [],
    by: by || author,
    byAdmin: Boolean(by),
  };
}
