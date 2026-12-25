import { Monitor, PanelRightClose, Smartphone, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { previewFields, previewStory } from './preview/payload.js';
import { cls, Segmented } from './ui.jsx';

// rim: viền máy quanh màn hình; top: thanh địa chỉ của cửa sổ trình duyệt (px, không co theo trang).
const DEVICES = {
  phone: { width: 390, height: 844, rim: 9, top: 0, label: 'Điện thoại', icon: Smartphone },
  desktop: { width: 1280, height: 860, rim: 0, top: 34, label: 'Máy tính', icon: Monitor },
};
const PAGE_DELAY = 600;
const MAP_DELAY = 1300; // bản đồ dựng lại lâu hơn nên đợi gõ xong hẳn

// Trang thật với nội dung đang sửa. target: { at, mark, still } là chỗ cần cuộn tới (still: khung đang ở đúng chỗ, đừng cuộn).
// picking: bấm vào chữ, ảnh trong khung thì tới ô sửa. isOver: khung mở đè lên trang (màn hẹp) chứ không đứng bên cạnh.
export default function Preview({ doc, photos, kind, lang, setLang, device, setDevice, picking, setPicking, target, onPick, isOver, onClose }) {
  const frameRef = useRef(null);
  const boxRef = useRef(null);
  const [ready, setReady] = useState(0);
  const [busy, setBusy] = useState(true);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const sent = useRef(0);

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
        onLang: setLang,
        onShown: () => setBusy(false),
      });
      if (isFirst) go(target);
    };
    const timer = setTimeout(send, isFirst ? 0 : kind === 'map' ? MAP_DELAY : PAGE_DELAY);
    return () => clearTimeout(timer);
    // target không nằm trong danh sách: đổi chỗ xem thì chỉ cuộn (effect dưới), không dựng lại trang.
  }, [ready, doc, photos, kind, lang, setLang, go]);

  // Công tắc gửi riêng để gạt là có tác dụng ngay, không đợi lượt gửi nội dung ở trên.
  useEffect(() => {
    if (ready) frameRef.current?.contentWindow?.preview?.setPick(picking ? onPick : null);
  }, [ready, picking, onPick]);

  useEffect(() => {
    if (sent.current && !target.still) go(target);
  }, [target, go]);

  // Đổi cỡ màn hình thì mọi chỗ trên trang đều dời đi: đưa về lại chỗ đang xem.
  useEffect(() => {
    if (sent.current) go(target);
  }, [device]);

  const { width, height, rim, top } = DEVICES[device];
  const scale = Math.max(0.1, Math.min(1, (box.width - rim * 2) / width, (box.height - rim * 2 - top) / height));

  return (
    <aside className={cls('adm-preview', `is-${device}`, isOver && 'is-over')} aria-label="Xem thử">
      <div className="adm-preview__bar">
        <Segmented
          label="Cỡ màn hình"
          value={device}
          onChange={setDevice}
          options={Object.entries(DEVICES).map(([value, { label, icon: Icon }]) => [value, <Icon key={value} size={16} aria-hidden />, label])}
        />
        <Segmented label="Ngôn ngữ xem thử" value={lang} onChange={setLang} options={[['vi', 'VI', 'Tiếng Việt'], ['en', 'EN', 'Tiếng Anh']]} />
        <button
          type="button"
          role="switch"
          className="adm-switch"
          aria-checked={picking}
          onClick={() => setPicking(!picking)}
          title={picking ? 'Đang bật: bấm vào chữ hoặc ảnh trên trang để sửa' : 'Đang tắt: trang chạy như thật'}
        >
          <i aria-hidden="true" /> Bấm để sửa
        </button>
        <button type="button" className="adm-icon" onClick={onClose} aria-label="Đóng xem thử" title={isOver ? undefined : 'Cất khung xem thử'}>
          {isOver ? <X size={19} aria-hidden /> : <PanelRightClose size={18} aria-hidden />}
        </button>
      </div>
      <div className="adm-preview__box" ref={boxRef}>
        <div className="adm-preview__device">
          {top > 0 && (
            <div className="adm-preview__address" aria-hidden="true">
              <i />
              <i />
              <i />
              <span>{window.location.host}</span>
            </div>
          )}
          <div className="adm-preview__screen" style={{ width: width * scale, height: height * scale }}>
            <iframe ref={frameRef} src="/admin/preview.html" title="Trang với nội dung đang sửa" style={{ width, height, transform: `scale(${scale})` }} />
          </div>
          <span className={cls('adm-preview__busy', busy && 'is-on')} title="Đang dựng lại trang" />
        </div>
      </div>
    </aside>
  );
}
