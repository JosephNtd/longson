import { ExternalLink, Hand, Loader2, Monitor, MousePointerClick, Smartphone, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { previewFields, previewStory } from './preview/payload.js';
import { Segmented } from './ui.jsx';

const DEVICES = {
  phone: { width: 390, height: 844, label: 'Điện thoại', icon: Smartphone },
  desktop: { width: 1280, height: 860, label: 'Máy tính', icon: Monitor },
};
const PAGE_DELAY = 600;
const MAP_DELAY = 1300; // bản đồ dựng lại lâu hơn nên đợi gõ xong hẳn

// Trang thật với nội dung đang sửa. target: { at, mark, still } là chỗ cần cuộn tới (still: khung đang ở đúng chỗ, đừng cuộn).
export default function Preview({
  doc,
  photos,
  kind,
  lang,
  setLang,
  showLangToggle,
  device,
  setDevice,
  picking: pickingProp,
  setPicking: setPickingProp,
  onBusyChange,
  hideBar = false,
  target,
  onPick,
  onClose,
}) {
  const frameRef = useRef(null);
  const boxRef = useRef(null);
  const [ready, setReady] = useState(0);
  const [busy, setBusy] = useState(true);
  const [localPicking, setLocalPicking] = useState(true);
  const picking = pickingProp ?? localPicking;
  const setPicking = setPickingProp ?? setLocalPicking;
  const [box, setBox] = useState({ width: 0, height: 0 });
  const sent = useRef(0);

  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  useEffect(() => {
    const onReady = () => setReady((n) => n + 1);
    window.addEventListener('preview-ready', onReady);
    return () => window.removeEventListener('preview-ready', onReady);
  }, []);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([{ contentRect: r }]) => setBox({ width: r.width, height: r.height }));
    observer.observe(boxRef.current);
    return () => observer.disconnect();
  }, []);

  const go = useCallback((to) => frameRef.current?.contentWindow?.preview?.goTo(to.at, to.mark), []);

  useEffect(() => {
    if (!ready) return undefined;
    setBusy(true);
    const isFirst = sent.current !== ready;
    const send = () => {
      sent.current = ready;
      frameRef.current?.contentWindow?.preview?.render({
        kind,
        lang,
        story: previewStory(doc, photos),
        fields: previewFields(doc, photos, lang),
        onPick: picking ? onPick : null,
        onLang: setLang,
        onShown: () => setBusy(false),
      });
      if (isFirst) go(target);
    };
    const timer = setTimeout(send, isFirst ? 0 : kind === 'map' ? MAP_DELAY : PAGE_DELAY);
    return () => clearTimeout(timer);
    // target không nằm trong danh sách: đổi chỗ xem thì chỉ cuộn (effect dưới), không dựng lại trang.
  }, [ready, doc, photos, kind, lang, picking, onPick, setLang, go]);

  useEffect(() => {
    if (sent.current && !target.still) go(target);
  }, [target, go]);

  // Đổi cỡ màn hình thì mọi chỗ trên trang đều dời đi: đưa về lại chỗ đang xem.
  useEffect(() => {
    if (sent.current) go(target);
  }, [device]);

  const { width, height } = DEVICES[device];
  const frameW = device === 'desktop' && box.width > width ? Math.floor(box.width) : width;
  const scale = Math.min(1, box.width / frameW, device === 'phone' ? box.height / height : 1) || 1;
  const frameH = device === 'desktop' && box.height > 0 ? Math.floor(box.height / scale) : height;
  const boxW = Math.floor(frameW * scale);
  const boxH = Math.floor(frameH * scale);

  return (
    <aside className={`adm-preview is-${device}${hideBar ? ' is-barless' : ''}`} aria-label="Xem thử">
      {!hideBar && (
        <div className="adm-preview__bar">
          <Segmented
            label="Cỡ màn hình"
            value={device}
            onChange={setDevice}
            options={Object.entries(DEVICES).map(([value, { label, icon: Icon }]) => [value, <Icon key={value} size={15} aria-hidden />, label])}
          />
          {showLangToggle && (
            <Segmented label="Ngôn ngữ xem thử" value={lang} onChange={setLang} options={[['vi', 'VI', 'Tiếng Việt'], ['en', 'EN', 'Tiếng Anh']]} />
          )}
          <Segmented
            label="Cách tương tác khung xem thử"
            value={picking ? 'pick' : 'play'}
            onChange={(mode) => setPicking(mode === 'pick')}
            options={[
              [
                'pick',
                <span key="pick" className="adm-seg-label">
                  <MousePointerClick size={14} aria-hidden /> Chạm sửa
                </span>,
                'Bấm vào chữ hoặc ảnh trên trang để sửa ngay',
              ],
              [
                'play',
                <span key="play" className="adm-seg-label">
                  <Hand size={14} aria-hidden /> Dùng thử
                </span>,
                'Bấm nút, mở 3D/2D và lướt trang như khách xem thật',
              ],
            ]}
          />
          <span className={`adm-preview__busy ${busy ? 'is-on' : ''}`} title="Đang dựng lại trang">
            {busy && <Loader2 className="adm-spin" size={16} aria-hidden />}
          </span>
          <a className="adm-icon" href="/" target="_blank" rel="noreferrer" title="Mở trang đang chạy" aria-label="Mở trang đang chạy">
            <ExternalLink size={16} aria-hidden />
          </a>
          {onClose && (
            <button type="button" className="adm-icon" onClick={onClose} aria-label="Đóng xem thử">
              <X size={18} aria-hidden />
            </button>
          )}
        </div>
      )}
      <div className="adm-preview__box" ref={boxRef}>
        <div className="adm-preview__device" style={{ width: boxW, height: boxH }}>
          <iframe ref={frameRef} src="/admin/preview.html" title="Trang với nội dung đang sửa" style={{ width: frameW, height: frameH, transform: `scale(${scale})` }} />
        </div>
        {!picking && (
          <div className="adm-preview__play-pill" role="status">
            <span>Đang ở chế độ Dùng thử</span>
            <button type="button" onClick={() => setPicking(true)}>
              <MousePointerClick size={13} aria-hidden /> Bật lại Chạm sửa
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
