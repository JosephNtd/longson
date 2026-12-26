// Khung xem thử: dựng đúng trang thật (App, bản đồ) với nội dung đang sửa trong trang quản trị.
// Hai trang cùng nguồn nên trang quản trị gọi thẳng window.preview, không cần postMessage.
import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import App from '../../App.jsx';
import { buildStory } from '../../content';
import { I18nProvider } from '../../i18n/I18nContext';
import { captureReadingPosition } from '../../i18n/readingPosition';
import '../../styles/language-switch.css';
import { createPicker } from './pick.js';
import './preview.css';

const LongSonMapModal = lazy(() => import('../../components/LongSonMapModal.jsx'));
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const NAV_HEIGHT = 84;

async function waitFor(find, stopped) {
  for (let tries = 0; tries < 40 && !stopped(); tries += 1) {
    const found = find();
    if (found) return found;
    await sleep(100);
  }
  return null;
}

// Chỗ cần cuộn tới: cảnh ghim thì tính theo phần đã cuộn, phần thường thì đưa vào giữa màn hình.
function scrollPoint(el, p = 0) {
  const { top, height } = el.getBoundingClientRect();
  const room = height - window.innerHeight;
  const y = window.scrollY + top;
  if (p || room > window.innerHeight * 0.5) return y + Math.max(0, room) * p;
  return y - Math.max(NAV_HEIGHT, -room / 2);
}

// Nội dung đang sửa dở có thể làm trang lỗi: báo một câu, lần cập nhật sau tự dựng lại.
class Guard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p className="ls-preview-failed">Chưa dựng được trang với nội dung này. Điền nốt các ô còn trống rồi xem lại.</p> : this.props.children;
  }
}

export default function PreviewPage() {
  const [view, setView] = useState(null);
  const restorePointRef = useRef(null);
  const mapApiRef = useRef(null);
  const shownRef = useRef(null);

  useEffect(() => {
    const picker = createPicker();
    let trip = 0; // người dùng tự cuộn hay có lệnh mới thì bỏ chuyến đang đi
    let current = null; // nội dung đang hiện
    let hasMap = false;
    let rev = 0;
    const cancel = () => {
      trip += 1;
    };
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    events.forEach((type) => window.addEventListener(type, cancel, { capture: true, passive: true }));

    window.preview = {
      // Bấm vào chữ, ảnh thì gọi hàm này; null: trang chạy như thật.
      setPick: picker.setPick,

      // { kind: 'page' | 'map', story: { vi, en, waypoints }, lang, fields, onLang, onShown }
      render(next) {
        picker.setFields(next.fields);
        shownRef.current = next.onShown;
        const key = JSON.stringify([next.kind, next.lang, next.kind === 'map' ? next.story.waypoints : [next.story.vi, next.story.en]]);
        if (key === current) return void next.onShown();
        // Bản đồ giữ nhiều tài nguyên đồ hoạ: tải lại hẳn khung thay vì dựng chồng bản mới lên.
        // Tải xong thì trang quản trị nhận 'preview-ready' và gửi lại nội dung.
        if (hasMap) return void window.location.reload();
        hasMap = next.kind === 'map';
        current = key;
        rev += 1;
        restorePointRef.current = captureReadingPosition();
        document.documentElement.lang = next.lang;
        const mapUrl = hasMap && URL.createObjectURL(new Blob([JSON.stringify(next.story.waypoints)], { type: 'application/json' }));
        setView({ ...next, rev, mapUrl });
      },

      // at: xem schema.js (SECTIONS). mark: { text, src } của ô đang sửa, để khoanh lại.
      async goTo(at, mark) {
        cancel();
        const mine = trip;
        const stopped = () => trip !== mine;
        if (at.map) {
          if (!at.id) return;
          const map = await waitFor(() => mapApiRef.current, stopped);
          if (!stopped()) map?.openStory(at.id);
          return;
        }
        // Nếu người dùng vừa mở bản đồ trong trang thì tự đóng lại để hiện đúng mục đang chọn sửa.
        const mapClose = document.querySelector('.ls-map-modal-close');
        if (mapClose) {
          mapClose.click();
          await sleep(120);
          if (stopped()) return;
        }
        if (at.click) {
          const tab = await waitFor(() => document.querySelectorAll(at.click[0])[at.click[1]], stopped);
          if (tab && !stopped() && !tab.matches('.is-active, .is-expanded')) tab.click();
        }
        const el = await waitFor(() => document.querySelectorAll(at.sel)[at.nth || 0], stopped);
        // Trang còn tự co giãn một lúc sau khi dựng (font, ảnh, cảnh ghim), nên ngắm lại vài lần.
        for (const pause of [0, 350, 700]) {
          await sleep(pause);
          if (!el || stopped()) return;
          window.scrollTo(0, scrollPoint(el, at.p));
        }
        if (mark) picker.flash(mark.text, mark.src);
      },
    };
    window.parent.dispatchEvent(new CustomEvent('preview-ready'));
    return () => events.forEach((type) => window.removeEventListener(type, cancel, { capture: true }));
  }, []);

  useEffect(() => {
    if (view) shownRef.current?.();
  }, [view]);

  if (!view) return null;
  if (view.kind === 'map') {
    return (
      <Suspense fallback={null}>
        <LongSonMapModal
          standalone
          lang={view.lang}
          config={{ waypointsUrl: view.mapUrl, showIntro: false, syncHash: false }}
          onReady={(map) => {
            mapApiRef.current = map;
          }}
        />
      </Suspense>
    );
  }
  return (
    <Guard key={view.rev}>
      <I18nProvider lang={view.lang} setLang={view.onLang}>
        <App story={buildStory(view.story.vi, view.story.en, view.lang)} skipIntro restorePointRef={restorePointRef} />
      </I18nProvider>
    </Guard>
  );
}
