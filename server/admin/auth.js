// Đăng nhập trang quản trị bằng tài khoản Google. Chỉ những email trong ADMIN_EMAILS vào được, và danh
// sách này xem lại ở MỌI lần gọi: bỏ một email ra là người đó mất quyền ngay, không đợi phiên hết hạn.
import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify, SignJWT } from 'jose';

const COOKIE = '__Host-ls_admin';
const ATTRS = 'Path=/; HttpOnly; Secure; SameSite=Strict';
const DAY = 24 * 60 * 60;
const GOOGLE_KEYS = new URL('https://www.googleapis.com/oauth2/v3/certs');

// Gmail coi a.b@gmail.com và ab@gmail.com là một hộp thư, người khai báo hay gõ khác dấu chấm.
function canonical(email) {
  const [name = '', domain = ''] = String(email).trim().toLowerCase().split('@');
  if (domain !== 'gmail.com' && domain !== 'googlemail.com') return `${name}@${domain}`;
  return `${name.split('+')[0].replace(/\./g, '')}@gmail.com`;
}

export const parseEmails = (text) => String(text || '').split(/[\s,;]+/).filter((s) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s));

export function googleAuth({ clientId, emails, secret }) {
  const googleKeys = createRemoteJWKSet(GOOGLE_KEYS);
  const allowed = new Set(emails.map(canonical));
  // Khoá ký suy ra từ khoá GitHub, để bớt một biến phải cấu hình. Đổi khoá GitHub thì mọi phiên hết hiệu lực.
  const derive = (purpose) => new Uint8Array(hkdfSync('sha256', secret, 'trang-quan-tri', purpose, 32));
  const sessionKey = derive('session');
  const stampKey = derive('image');

  const issue = async ({ email, name }) => {
    const token = await new SignJWT({ name }).setProtectedHeader({ alg: 'HS256' }).setSubject(email).setIssuedAt().setExpirationTime('7d').sign(sessionKey);
    return `${COOKIE}=${token}; ${ATTRS}; Max-Age=${7 * DAY}`;
  };

  return {
    clientId,

    // Người đang đăng nhập, hoặc null. cookie: có khi phiên đã cũ hơn một ngày, để gia hạn.
    async user(request) {
      const token = (request.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
      if (!token) return null;
      try {
        const { payload } = await jwtVerify(token, sessionKey, { algorithms: ['HS256'], requiredClaims: ['sub', 'exp', 'iat'] });
        if (!allowed.has(canonical(payload.sub))) return null;
        const user = { email: payload.sub, name: payload.name };
        return Date.now() / 1000 - payload.iat > DAY ? { ...user, cookie: await issue(user) } : user;
      } catch {
        return null;
      }
    },

    // credential: mã Google trả về sau khi bấm nút đăng nhập. Trả về { user, cookie } hoặc { denied: email }.
    async login(credential) {
      const { payload } = await jwtVerify(credential, googleKeys, {
        algorithms: ['RS256'],
        audience: clientId,
        issuer: ['https://accounts.google.com', 'accounts.google.com'],
        requiredClaims: ['exp', 'email'],
        clockTolerance: 30,
      });
      if (payload.email_verified !== true || !allowed.has(canonical(payload.email))) return { denied: payload.email };
      const name = String(payload.name || '').replace(/\s+/g, ' ').trim().slice(0, 60) || payload.email.split('@')[0];
      const user = { email: payload.email, name };
      return { user, cookie: await issue(user) };
    },

    logout: `${COOKIE}=; ${ATTRS}; Max-Age=0`,

    // Dấu xác nhận "ảnh này do chính máy chủ vừa nhận", để lúc xuất bản không ai nhét được file khác vào.
    stamp: (text) => createHmac('sha256', stampKey).update(text).digest('base64url'),
    stamped(text, stamp) {
      const [a, b] = [Buffer.from(this.stamp(text)), Buffer.from(String(stamp))];
      return a.length === b.length && timingSafeEqual(a, b);
    },
  };
}

// Chạy ở máy (npm run dev): không đăng nhập, chỉ nhận kết nối từ chính máy đó (xem server/contentPlugin.js).
export const localAuth = {
  clientId: null,
  user: async () => ({ email: '', name: 'Chạy ở máy' }),
  logout: null,
  stamp: () => 'local',
  stamped: () => true,
};
