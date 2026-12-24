// Gọi /api/admin. Lỗi nào cũng ném ApiError với câu giải thích để hiện thẳng cho người dùng.
export class ApiError extends Error {
  constructor(data, status = 0) {
    super(data.message);
    Object.assign(this, data, { status });
  }
}

async function call(op, { body, blob, query = {} } = {}) {
  const init = {};
  if (blob) Object.assign(init, { method: 'POST', headers: { 'content-type': blob.type }, body: blob });
  if (body) Object.assign(init, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  let res;
  try {
    res = await fetch(`/api/admin?${new URLSearchParams({ op, ...query })}`, init);
  } catch {
    throw new ApiError({ code: 'offline', message: 'Không kết nối được. Kiểm tra mạng rồi thử lại.' });
  }
  const data = await res.json().catch(() => null);
  if (!data) throw new ApiError({ code: 'crash', message: 'Máy chủ không trả lời đúng. Thử lại sau ít phút.' }, res.status);
  if (!res.ok) throw new ApiError(data, res.status);
  return data;
}

export const api = {
  session: () => call('session'),
  login: (credential) => call('login', { body: { credential } }),
  logout: () => call('logout', { body: {} }),
  state: () => call('state'),
  image: (path, blob) => call('image', { blob, query: { path } }),
  publish: (body) => call('publish', { body }),
  history: () => call('history'),
  version: (commit) => call('version', { query: { commit } }),
};
