import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { diff, eachField, fromFiles, merge, same, takeTheirs, toFiles, validate } from '../content/model.js';
import { api } from './api.js';
import { DRAFT_KEY, dropImage, keepImage, keptImages, loadDraft, saveDraft } from './draftStore.js';
import { prepareImage } from './imageFile.js';

function imagesIn(doc) {
  const paths = new Set();
  eachField(doc, ({ node, value }) => node.kind === 'image' && value && paths.add(value));
  return paths;
}

// Bản nháp của người đang sửa.
//   base      bản đang có trên GitHub: { doc, files, shas, date, images }
//   doc       bản đang sửa; luôn tự lưu trên máy này, đóng trình duyệt mở lại vẫn còn
//   photos    ảnh vừa chọn, chưa có trên trang: đường dẫn → { blob, url }
//   conflicts chỗ hai người cùng sửa, chờ chọn một bên
//   merged    vừa gộp phần của người khác vào, cần xem lại rồi xuất bản lần nữa
export function useDraft(onSignedOut) {
  const [base, setBase] = useState(null);
  const [doc, setDoc] = useState(null);
  const [photos, setPhotos] = useState(() => new Map());
  const [conflicts, setConflicts] = useState([]);
  const [merged, setMerged] = useState(false);
  const [error, setError] = useState('');
  const [canSave, setCanSave] = useState(true);
  const now = useRef({});
  now.current = { base, doc, photos };
  const loads = useRef(0);

  const attempt = useCallback(
    async (work) => {
      try {
        return await work();
      } catch (failure) {
        if (failure.code === 'signed_out') onSignedOut();
        throw failure;
      }
    },
    [onSignedOut]
  );

  // Lấy bản mới nhất làm gốc rồi gộp bản nháp vào. draft: { files: gốc cũ, doc }.
  const open = useCallback((remote, draft) => {
    const next = { ...remote, doc: fromFiles(remote.files) };
    let result = { doc: next.doc, conflicts: [] };
    if (draft) {
      try {
        const merged = merge(fromFiles(draft.files), draft.doc, next.doc);
        if (!validate(merged.doc).some((issue) => issue.broken)) result = merged;
      } catch {
        // Nháp từ trước khi trang đổi khuôn nội dung: không ghép được thì bỏ.
      }
    }
    setBase(next);
    setDoc(result.doc);
    setConflicts(result.conflicts);
    return result;
  }, []);

  const restorePhotos = useCallback(async (keep) => {
    const kept = await keptImages().catch(() => []);
    const next = new Map(now.current.photos);
    for (const [path, blob] of kept) {
      if (!keep.has(path)) dropImage(path).catch(() => {});
      else if (!next.has(path)) next.set(path, { blob, url: URL.createObjectURL(blob) });
    }
    setPhotos(next);
  }, []);

  const load = useCallback(async () => {
    loads.current += 1;
    const turn = loads.current;
    setError('');
    try {
      const remote = await attempt(api.state);
      if (turn !== loads.current) return; // đã có lượt tải mới hơn, mở cả hai thì lượt sau đè mất chữ vừa gõ
      const { doc: mine } = open(remote, loadDraft());
      await restorePhotos(imagesIn(mine));
    } catch (failure) {
      if (turn === loads.current) setError(failure.message);
    }
  }, [attempt, open, restorePhotos]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!doc) return undefined;
    const save = () => setCanSave(saveDraft(same(doc, base.doc) ? null : { files: base.files, doc }));
    const timer = setTimeout(save, 300);
    window.addEventListener('pagehide', save);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', save);
    };
  }, [base, doc]);

  // Mở hai thẻ cùng lúc: thẻ đang nằm sau tự theo thẻ đang sửa, để không thẻ nào ghi đè thẻ kia.
  useEffect(() => {
    const follow = async (event) => {
      if (event.key !== DRAFT_KEY || document.hasFocus() || !now.current.base) return;
      const draft = loadDraft();
      if (!draft || !same(draft.files, now.current.base.files)) return void load();
      await restorePhotos(imagesIn(draft.doc));
      setDoc(draft.doc);
    };
    window.addEventListener('storage', follow);
    return () => window.removeEventListener('storage', follow);
  }, [load, restorePhotos]);

  const addPhoto = useCallback(async (file, longest) => {
    const { path, blob, ...rest } = await prepareImage(file, longest);
    await keepImage(path, blob).catch(() => {});
    setPhotos((all) => (all.has(path) ? all : new Map(all).set(path, { blob, url: URL.createObjectURL(blob) })));
    return { path, ...rest };
  }, []);

  // Ảnh đã lên trang thật thì không cần giữ trên máy nữa.
  const releasePhotos = useCallback(() => {
    const published = new Set(now.current.base.images.map((i) => i.path));
    for (const path of now.current.photos.keys()) if (published.has(path)) dropImage(path).catch(() => {});
  }, []);

  // Trả về true nếu đã xuất bản, false nếu vừa có người khác xuất bản (đã gộp, chưa xuất bản).
  const publish = useCallback(
    () =>
      attempt(async () => {
        const { base: from, doc: mine, photos: all } = now.current;
        const have = new Set(from.images.map((i) => i.path));
        const images = [];
        for (const path of imagesIn(mine)) {
          if (!have.has(path) && all.has(path)) images.push(await api.image(path, all.get(path).blob));
        }
        try {
          const { commit, date, shas } = await api.publish({ doc: mine, base: { shas: from.shas, date: from.date }, images });
          const files = toFiles(mine);
          open({ commit, date, shas, files, images: [...from.images, ...images.map(({ path }) => ({ path }))] });
          saveDraft(null);
          setMerged(false);
          return true;
        } catch (failure) {
          if (failure.code !== 'conflict') throw failure;
          open(failure, { files: from.files, doc: mine });
          setMerged(true);
          return false;
        }
      }),
    [attempt, open]
  );

  const settle = useCallback((conflict, useTheirs) => {
    if (useTheirs) setDoc((d) => takeTheirs(d, conflict));
    setConflicts((all) => all.filter((c) => c !== conflict));
  }, []);

  const settledDoc = useDeferredValue(doc);
  const changes = useMemo(() => (settledDoc ? diff(base.doc, settledDoc) : []), [base, settledDoc]);
  const issues = useMemo(() => (settledDoc ? validate(settledDoc) : []), [settledDoc]);

  return { base, doc, update: setDoc, photos, addPhoto, releasePhotos, conflicts, settle, merged, changes, issues, canSave, error, load, publish, attempt };
}

const LATE_MS = 10 * 60 * 1000;

// Bản trên GitHub đã lên trang thật chưa: so với /content-version.json của trang đang chạy.
// 'live' đã lên · 'waiting' đang đợi build · 'late' lâu bất thường · 'unknown' không biết được
export function useDeploy(base, onLive) {
  const [state, setState] = useState('unknown');
  const { shas, date } = base || {};

  useEffect(() => {
    if (!shas) return undefined;
    let timer = 0;
    let stopped = false;
    setState('unknown'); // vừa có bản khác: chưa hỏi lại thì chưa biết đã lên trang chưa
    const check = async () => {
      const live = await fetch('/content-version.json', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null);
      if (stopped) return;
      if (live?.files && Object.entries(shas).every(([path, sha]) => live.files[path] === sha)) {
        setState('live');
        onLive();
        return;
      }
      const late = Date.now() - Date.parse(date) > LATE_MS;
      setState(live?.files ? (late ? 'late' : 'waiting') : 'unknown');
      timer = setTimeout(check, late ? 60000 : 7000);
    };
    check();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [shas, date, onLive]);

  return state;
}
