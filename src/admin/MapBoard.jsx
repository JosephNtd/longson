// Bản đồ thu nhỏ đứng đầu danh sách điểm: mỗi điểm một ghim theo màu loại điểm, bấm vào là mở đúng điểm đó.
import { CATEGORIES } from '../content/schema.js';
import { placeOn } from './PositionField.jsx';
import { cls } from './ui.jsx';

// Đúng màu nhãn loại điểm trên bản đồ thật (data-cat trong long-son-map/styles.css).
const TONES = { 'Di tích': '#964838', 'Ẩm thực': '#ab7026', 'Thiên nhiên': '#4f7344', 'Check-in': '#3f6d78' };

export default function MapBoard({ items, isOpen, onOpen }) {
  return (
    <div className="adm-board">
      <div className="adm-board__sheet">
        <img src="/long-son-map/tiles/overview.webp" alt="" />
        {items.map((item, i) => {
          const name = item.name?.vi || 'Chưa đặt tên';
          return (
            <button
              key={item.id}
              type="button"
              className={cls('adm-board__pin', isOpen(i) && 'is-on')}
              style={{ ...placeOn(item), '--tone': TONES[item.category] }}
              aria-label={`Mở điểm ${name}`}
              onClick={() => onOpen(i)}
            >
              {i + 1}
              <span aria-hidden="true">{name}</span>
            </button>
          );
        })}
      </div>
      <ul className="adm-board__legend">
        {CATEGORIES.map((category) => (
          <li key={category} style={{ '--tone': TONES[category] }}>
            {category} <small>{items.filter((item) => item.category === category).length}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}
