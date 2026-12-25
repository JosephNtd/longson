// Chọn vị trí của một điểm ngay trên ảnh nền bản đồ: bấm, kéo, dùng phím mũi tên, hoặc dán toạ độ.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { formatDMS, latLngToMapXY, mapXYToLatLng, MAP_H, MAP_W } from '../features/long-son-map/config/mapConfig.js';
import { MAP_BOUNDS } from '../content/schema.js';
import { cls, Segmented, Shell } from './ui.jsx';

const clamp = (v, [min, max]) => Math.min(max, Math.max(min, v));
// Chỗ của một toạ độ trên ảnh nền bản đồ, tính theo phần trăm.
export const placeOn = ({ lat, lng }) => {
  const { x, y } = latLngToMapXY(lat, lng);
  return { left: `${(x / MAP_W) * 100}%`, top: `${(y / MAP_H) * 100}%` };
};

// Nhận "10.4545, 107.0962" và liên kết Google Maps có sẵn toạ độ.
export function readLatLng(text) {
  const found =
    text.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || text.match(/[@=/](-?\d+\.\d+),\s*(-?\d+\.\d+)/) || text.match(/^\s*(-?\d+[.,]\d+)\s*[,;\s]\s*(-?\d+[.,]\d+)\s*$/);
  if (!found) return null;
  const [lat, lng] = found.slice(1).map((v) => Number(v.replace(',', '.')));
  return { lat, lng };
}

export default function PositionField({ id, path, node, value: lat, changed, problem, actions, locked, item, others }) {
  const mapRef = useRef(null);
  const viewRef = useRef(null);
  const [zoomed, setZoomed] = useState(false);
  const [pasted, setPasted] = useState('');
  const [wrong, setWrong] = useState('');
  const { lng } = item;

  // Phóng to thì đưa điểm vào giữa khung.
  useLayoutEffect(() => {
    const view = viewRef.current;
    const { x, y } = latLngToMapXY(lat, lng);
    view.scrollTo((x / MAP_W) * view.scrollWidth - view.clientWidth / 2, (y / MAP_H) * view.scrollHeight - view.clientHeight / 2);
  }, [zoomed]);

  useEffect(() => setWrong(''), [lat, lng]);

  const place = (next) => {
    const round = (v) => Math.round(v * 1e6) / 1e6;
    actions.place(path, { lat: round(clamp(next.lat, MAP_BOUNDS.lat)), lng: round(clamp(next.lng, MAP_BOUNDS.lng)) });
  };
  const placeAt = (event) => {
    const r = mapRef.current.getBoundingClientRect();
    place(mapXYToLatLng(((event.clientX - r.left) / r.width) * MAP_W, ((event.clientY - r.top) / r.height) * MAP_H));
  };
  const nudge = (event) => {
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key] || [];
    if (dx === undefined) return;
    event.preventDefault();
    const step = event.shiftKey ? 20 : 2; // khoảng 100 m và 10 m
    const { x, y } = latLngToMapXY(lat, lng);
    place(mapXYToLatLng(x + dx * step, y + dy * step));
  };

  return (
    <Shell id={id} node={node} changed={changed} onRevert={() => actions.revert(path)}>
      <div className={cls('adm-map', zoomed && 'is-zoomed', locked && 'is-locked')}>
        <div className="adm-map__view" ref={viewRef}>
          <div className="adm-map__sheet" ref={mapRef} onClick={locked ? undefined : placeAt}>
            <img src="/long-son-map/tiles/overview.webp" alt="" draggable="false" />
            {others.map((other) => (
              <span key={other.id} className="adm-map__other" style={placeOn(other)} title={other.name?.vi} />
            ))}
            <button
              type="button"
              id={`${id}-vi`}
              className="adm-map__pin"
              style={placeOn({ lat, lng })}
              aria-label={`Vị trí trên bản đồ: ${formatDMS(lat, lng)}. Dùng phím mũi tên để dời.`}
              disabled={Boolean(locked)}
              onKeyDown={nudge}
              onClick={(event) => event.stopPropagation()}
              onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
              onPointerMove={(event) => event.buttons && placeAt(event)}
            />
          </div>
        </div>
        <Segmented
          label="Độ phóng bản đồ"
          value={zoomed}
          onChange={setZoomed}
          options={[
            [false, 'Toàn đảo'],
            [true, 'Phóng to'],
          ]}
        />
      </div>
      <p className="adm-field__hint">
        {locked || 'Bấm lên bản đồ hoặc kéo chấm đỏ tới đúng chỗ.'} {formatDMS(lat, lng)}{' '}
        <a className="adm-link" href={`https://www.google.com/maps?q=${lat},${lng}`} target="_blank" rel="noreferrer">
          Xem trên Google Maps
        </a>
      </p>
      {!locked && (
        <div className={cls('adm-box', (wrong || problem) && 'is-wrong')}>
          <input
            type="text"
            aria-label="Dán toạ độ hoặc liên kết Google Maps"
            placeholder="Hoặc dán toạ độ, ví dụ: 10.4545, 107.0962"
            value={pasted}
            onChange={(event) => {
              const text = event.target.value;
              setPasted(text);
              const found = readLatLng(text);
              const inside = found && ['lat', 'lng'].every((k) => found[k] === clamp(found[k], MAP_BOUNDS[k]));
              if (inside) {
                place(found);
                setPasted('');
              } else if (found) {
                setWrong('Toạ độ này nằm ngoài bản đồ.');
              } else {
                setWrong(/^https?:/.test(text) ? 'Liên kết này không có sẵn toạ độ. Trong Google Maps, bấm giữ vào chỗ cần lấy rồi sao chép dãy số toạ độ.' : '');
              }
            }}
          />
          {(wrong || problem) && <p className="adm-box__problem">{wrong || problem.any}</p>}
        </div>
      )}
    </Shell>
  );
}
