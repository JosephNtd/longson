// Lịch trình con tàu và khung nhìn trong ô cửa "Long Sơn lúc này": các hàm thuần theo thời gian.
// nowStage.js đổi chúng thành keyframe cho GPU chạy, và hỏi lại vị trí khi cần bật tắt chữ, vệt sóng.
// Một vòng: tàu chạy trái → phải, sóng sau lái hiện thành lời hẹn → tàu khuất, chữ ở lại trên nước
// → tàu quay về phải → trái, mũi tàu tới đâu chữ chìm tới đó → tàu khuất → lặp lại.
import { VIEW, smoothstep } from './nowScene.js';
import { SHIP_HALF } from './nowShip.js';

export const SHIP_Y = 353;
const SHIP_SPEED = 60; // đơn vị tranh / giây

// Hai đầu đường chạy nằm ngoài tranh, tàu quay đầu ở đó cho khuất.
export const PORT_L = -290;
export const PORT_R = 1890;
const LEG = (PORT_R - PORT_L) / SHIP_SPEED;
export const LOOP = 2 * LEG; // giây một vòng đi về

// Nhà Lớn và lời hẹn nằm quanh đây: chỗ khung nhìn hẹp đứng khi không theo tàu.
export const HOME = 712;

// → { x: giữa thân tàu, dir: 1 chạy sang phải, −1 chạy sang trái }
export function shipAt(t) {
  const u = t % LOOP;
  return u < LEG ? { x: PORT_L + SHIP_SPEED * u, dir: 1 } : { x: PORT_R - SHIP_SPEED * (u - LEG), dir: -1 };
}

// Thời điểm trong vòng (giây) mà tàu tới x theo chiều dir.
export const timeAt = (x, dir = 1) => (dir > 0 ? x - PORT_L : 2 * PORT_R - PORT_L - x) / SHIP_SPEED;

// Chữ ở hoành độ x đang nổi hay chìm: lượt đi nổi lên sau lái, lượt về chìm khi mũi tàu tới.
export const letterShown = (ship, x) => x < ship.x - (ship.dir > 0 ? SHIP_HALF - 10 : SHIP_HALF + 8);

// Vệt sóng: những khúc nằm sẵn trên mặt nước (y tính từ mớn nước). Tàu vừa qua thì khúc đó hiện,
// tàu đi xa hơn reach đơn vị thì tan dần (CSS lo phần mờ).
const WAKE_STEP = 44;
export const WAKE = Array.from({ length: Math.ceil((VIEW.w + 120) / WAKE_STEP) }, (_, i) => {
  const x = -60 + i * WAKE_STEP;
  // nét dài ngắn lệch nhau theo chỉ số cho khỏi đều tăm tắp
  const k = (n) => ((i * 7 + n * 5) % 11) / 11;
  const d = [
    [4.2, 0.05 + 0.1 * k(1), 16 + 12 * k(2)],
    [4.2, 0.68 + 0.1 * k(3), 6 + 6 * k(4)],
    [9.4, 0.3 + 0.3 * k(5), 9 + 14 * k(6)],
    [14.6, 0.1 + 0.5 * k(7), 8 + 9 * k(8)],
  ].map(([y, at, len]) => `M${(x + at * WAKE_STEP).toFixed(1)},${y}h${len.toFixed(1)}`);
  return { x: x + WAKE_STEP / 2, d: d.join('') };
});
export function wakeShown(ship, x, reach = 120) {
  const behind = (ship.x - x) * ship.dir - SHIP_HALF;
  return behind > 14 && behind < reach;
}

// Khung nhìn (màn hẹp) trong một vòng: [[giây, tâm khung nhìn], …], giữa hai mốc tăng giảm tốc mềm.
// Lượt đi: theo tàu từ cuối làng tới Nhà Lớn, đứng lại cho đọc xong lời hẹn, tàu ra khỏi khung mới lia
// theo sang cầu. Tàu quay đầu thì khung nhìn về Nhà Lớn trước, chữ còn đó. Lượt về: đợi tàu xoá gần
// xong chữ rồi theo nó về cuối làng. Hết một vòng là thấy trọn bề ngang.
export const cameraStops = (lo, home, hi) => [
  [0, lo],
  [timeAt(home - 612), lo],
  [timeAt(home - 132), home],
  [timeAt(home + 440), home],
  [timeAt(home + 840), hi],
  [timeAt(PORT_R), hi],
  [timeAt(PORT_R - 330, -1), home],
  [timeAt(home - 110, -1), home],
  [timeAt(home - 570, -1), lo],
  [LOOP, lo],
];
export const CAMERA_EASE = 'cubic-bezier(0.3333, 0, 0.6667, 1)'; // đúng bằng smoothstep

// Chặng khung nhìn đang đi lúc t: { i, t0, t1, c0, c1 }; c0 = c1 là đang đứng yên.
export function cameraLeg(t, stops) {
  const u = t % LOOP;
  let i = 1;
  while (i < stops.length - 1 && u > stops[i][0]) i++;
  return { i, t0: stops[i - 1][0], t1: stops[i][0], c0: stops[i - 1][1], c1: stops[i][1] };
}
export function cameraAt(t, stops) {
  const { t0, t1, c0, c1 } = cameraLeg(t, stops);
  return c0 + (c1 - c0) * smoothstep(((t % LOOP) - t0) / (t1 - t0));
}
