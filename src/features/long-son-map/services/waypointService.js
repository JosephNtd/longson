import { latLngToMapXY, formatDMS } from '../config/mapConfig.js';
import { localizeWaypoint } from '../../../shared/waypointLocale.js';

function resolveAssetUrl(url, assetsBase) {
  if (!url || typeof url !== 'string' || !assetsBase) return url;
  if (url.startsWith('./assets/')) {
    return `${assetsBase.replace(/\/+$/, '')}/${url.slice('./assets/'.length)}`;
  }
  return url;
}

function rewriteWaypointAssets(wp, assetsBase) {
  if (!assetsBase) return wp;
  const next = { ...wp };
  if (next.img) next.img = resolveAssetUrl(next.img, assetsBase);
  if (Array.isArray(next.chapters)) {
    next.chapters = next.chapters.map((ch) =>
      ch?.img ? { ...ch, img: resolveAssetUrl(ch.img, assetsBase) } : ch
    );
  }
  if (Array.isArray(next.gallery)) {
    next.gallery = next.gallery.map((g) =>
      g?.img ? { ...g, img: resolveAssetUrl(g.img, assetsBase) } : g
    );
  }
  if (Array.isArray(next.blocks)) {
    next.blocks = next.blocks.map((b) => {
      if (b?.type === 'timeline' && Array.isArray(b.entries)) {
        return {
          ...b,
          entries: b.entries.map((e) =>
            e?.img ? { ...e, img: resolveAssetUrl(e.img, assetsBase) } : e
          ),
        };
      }
      if (b?.type === 'gallery' && Array.isArray(b.images)) {
        return {
          ...b,
          images: b.images.map((im) =>
            im?.img ? { ...im, img: resolveAssetUrl(im.img, assetsBase) } : im
          ),
        };
      }
      return b;
    });
  }
  return next;
}

// lang = 'en' thì trộn khối "en" của từng điểm vào bản tiếng Việt (chỉ phần chữ). Khoá category giữ
// nguyên tiếng Việt. Toạ độ hiện trên màn hình luôn tính từ lat/lng, không ghi sẵn trong dữ liệu.
// num là số hiện trên bản đồ, theo thứ tự trong file; id là mã cố định của điểm (điểm 03 gắn với
// mô hình 3D Nhà Lớn), nên thêm, xoá, đổi thứ tự điểm thì số chạy lại mà mã không đổi.
export async function fetchWaypoints(apiUrl, assetsBase = '', lang = 'vi', signal = undefined) {
  const res = await fetch(apiUrl, signal ? { signal } : undefined);
  if (!res.ok) throw new Error(`Failed to load waypoints from ${apiUrl}: ${res.status}`);
  const raw = await res.json();
  return raw.map((item, idx) => {
    const w = {
      ...rewriteWaypointAssets(localizeWaypoint(item, lang), assetsBase),
      num: String(idx + 1).padStart(2, '0')
    };
    if (typeof w.lat === 'number' && typeof w.lng === 'number') {
      const pt = latLngToMapXY(w.lat, w.lng);
      return {
        ...w,
        x: pt.x,
        y: pt.y,
        coord: formatDMS(w.lat, w.lng, lang)
      };
    }
    return w;
  });
}

export function createVisitedStore(storageKey = 'ls_visited') {
  let initial = [];
  try { initial = JSON.parse(sessionStorage.getItem(storageKey) || '[]'); } catch (_) {}
  const visited = new Set(initial);
  return {
    has: (id) => visited.has(id),
    count: () => visited.size,
    mark: (id) => {
      if (!id) return;
      visited.add(id);
      try { sessionStorage.setItem(storageKey, JSON.stringify([...visited])); } catch (_) {}
    }
  };
}

// t: hàm dịch của bản đồ (config/mapI18n.js), dùng cho tiêu đề các khối.
export function normalizeWaypointContent(wp, t = null) {
  const label = (key, vi) => (typeof t === 'function' ? t(key) : vi);
  const mediaList = [];
  const pushMedia = (img, cap, tone = 'natural') => {
    if (!img) return -1;
    const existing = mediaList.findIndex(m => m.img === img && m.cap === cap);
    if (existing !== -1) return existing;
    mediaList.push({ img, cap: cap || wp.name, tone });
    return mediaList.length - 1;
  };

  if (Array.isArray(wp.gallery) && wp.gallery.length) {
    wp.gallery.forEach(g => pushMedia(g.img, g.cap, g.tone));
  } else if (wp.img) {
    pushMedia(wp.img, wp.desc || wp.name, 'natural');
  }

  let blocks = [];
  if (Array.isArray(wp.blocks) && wp.blocks.length) {
    blocks = wp.blocks.map((b) => {
      if (b.type === 'timeline' && Array.isArray(b.entries)) {
        return {
          ...b,
          entries: b.entries.map((e) => ({
            ...e,
            mediaIdx: e.img ? pushMedia(e.img, e.cap || e.title, e.tone) : 0
          }))
        };
      }
      if (b.type === 'gallery' && Array.isArray(b.images)) {
        b.images.forEach(im => pushMedia(im.img, im.cap, im.tone));
      }
      return b;
    });
  } else {
    const chapters = Array.isArray(wp.chapters) ? wp.chapters : [];
    if (chapters.length > 1) {
      blocks.push({
        type: 'timeline',
        title: label('storyFlow', 'Dòng câu chuyện'),
        entries: chapters.map(ch => ({
          era: ch.era,
          title: ch.title,
          text: ch.text,
          mediaIdx: pushMedia(ch.img || wp.img, ch.cap || ch.title, ch.tone)
        }))
      });
    } else if (chapters.length === 1) {
      const ch = chapters[0];
      pushMedia(ch.img || wp.img, ch.cap || ch.title, ch.tone);
      blocks.push({ type: 'prose', title: ch.title || label('intro', 'Giới thiệu'), text: ch.text });
    } else if (wp.desc) {
      blocks.push({ type: 'prose', title: label('overview', 'Tổng quan'), text: wp.desc });
    }

    const factRows = [];
    if (wp.time) factRows.push({ label: label('bestTime', 'Thời điểm đẹp'), value: wp.time });
    if (wp.tip) factRows.push({ label: label('tip', 'Gợi ý trải nghiệm'), value: wp.tip });
    if (wp.access) factRows.push({ label: label('access', 'Cách di chuyển'), value: wp.access });
    if (factRows.length) {
      blocks.push({ type: 'facts', title: label('practical', 'Thông tin thực dụng'), rows: factRows });
    }
  }

  if (mediaList.length > 1 && !blocks.some(b => b.type === 'gallery')) {
    blocks.push({ type: 'gallery', title: label('gallery', 'Thư viện hình ảnh') });
  }

  return { mediaList, blocks };
}
