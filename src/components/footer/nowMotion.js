// Những chuyển động lặp đều trong tranh "Long Sơn lúc này": sao nhấp nháy, gợn nước, lồng đèn, xe, ghe…
// Dùng Element.animate chứ không dùng @keyframes. React nghe sự kiện animationiteration ở gốc trang, nên
// cứ mỗi vòng lặp của một animation CSS là luồng chính bị gọi dậy và trình duyệt xếp lại lớp của cả
// trang; vài chục cái cộng lại đủ làm điện thoại yếu giật. Animation tạo ở đây thì GPU tự chạy một mình.
import { CARS, carRun } from './nowScene.js';
import { FLAG_PARTS, FLAG_SECONDS, flagFrames } from './nowShip.js';

const move = (x) => ({ transform: `translateX(${x}px)` });
const swing = (from, to) => ({ frames: [from, to], direction: 'alternate', easing: 'ease-in-out' });
const travel = (from, to) => ({ frames: [move(from), move(to)] });

// [selector, chuyển động, số giây một lượt, lệch nhau giữa các phần tử cùng loại (giây), giây bắt đầu, khi nào]
// Số giây là một mảng thì mỗi phần tử một nhịp. Khi nào: 'stars', 'lamps', 'birds' chỉ chạy lúc có sao,
// lên đèn, có chim; bỏ trống là chạy suốt.
const LOOPS = [
  ['.now-twinkle', swing({ opacity: 1 }, { opacity: 0.35 }), [1.85, 2.45, 2.95], 1.3, 0, 'stars'],
  ['.now-birds-track', travel(-120, 1720), 95, 0, 40, 'birds'],
  ['.now-bird', swing({ transform: 'scaleY(1)' }, { transform: 'scaleY(0.45)' }), 0.9, 0.23, 0, 'birds'],

  ['.now-glitter path', swing({ opacity: 0.95 }, { opacity: 0.35 }), 2.6, 1.1, 0],
  ['.now-shimmer', swing(move(-8), move(8)), [8.4, 7, 5.8], 3, 0],
  ['.now-streaks', swing({ transform: 'scaleY(1)' }, { transform: 'scaleY(0.8)' }), 1.4, 0.9, 0, 'lamps'],
  // hai bộ dải bóng nước trôi ngược chiều nhau
  ['.now-ripple', swing(move(-2.6), move(2.6)), 3.8, 3.8, 0, 'lamps'],

  ['.now-strings', swing({ opacity: 1 }, { opacity: 0.45 }), 3.2, 3.2, 0, 'lamps'],
  ['.now-lanterns', swing({ transform: 'skewX(4deg)' }, { transform: 'skewX(-4deg)' }), 2.1, 1.3, 0],
  ['.now-sail-track', travel(-80, 1680), 280, 0, 150],
  ['.now-boat-track', travel(1700, -140), 170, 0, 64],
  ['.now-boat-bob', swing({ transform: 'translateY(0px) rotate(0deg)' }, { transform: 'translateY(1.6px) rotate(-1.2deg)' }), 2.3, 0, 0],
  // chữ dập dềnh: mỗi nhóm trễ hơn nhóm trước một phần sáu nhịp
  ['.now-float', swing({ transform: 'translateY(-1.1px)' }, { transform: 'translateY(1.5px)' }), 1.7, 3.4 / 6, 0],

  ['.now-ship__body', swing({ transform: 'translateY(-1.1px) rotate(-0.42deg)' }, { transform: 'translateY(1.1px) rotate(0.42deg)' }), 3.3, 0, 0],
  ['.now-ship__wave', swing({ transform: 'rotate(-22deg)' }, { transform: 'rotate(20deg)' }), 0.9, 0.35, 0],
  ['.now-ship__bulbs', swing({ opacity: 1 }, { opacity: 0.45 }), 2.6, 2.6, 0, 'lamps'],
  ['.now-ship__glints', swing(move(-8), move(8)), 3.4, 0, 0, 'lamps'],
];

// root: ô tranh. → { sync(on, flags), destroy() }
export function createLoops(root) {
  const loops = [];
  const add = (el, { frames, ...timing }, seconds, start, when) => {
    const run = el.animate(frames, { ...timing, duration: seconds * 1000, iterations: Infinity });
    run.pause();
    run.currentTime = start * 1000;
    loops.push({ run, when, on: false });
  };
  for (const [selector, motion, seconds, lag, start, when] of LOOPS) {
    root.querySelectorAll(selector).forEach((el, i) => {
      add(el, motion, Array.isArray(seconds) ? seconds[i % seconds.length] : seconds, start + i * lag, when);
    });
  }
  root.querySelectorAll('.now-ship__flag').forEach((el, i) => add(el, { frames: flagFrames(i) }, FLAG_SECONDS, 0));
  root.querySelectorAll('.now-car').forEach((el, i) => {
    const { frames, seconds, start } = carRun(CARS[i]);
    add(el, { frames }, seconds, start * seconds);
  });

  return {
    // on: ô tranh đang trong màn hình; flags: { stars, lamps, birds }
    sync(on, flags) {
      for (const loop of loops) {
        const want = on && (!loop.when || flags[loop.when]);
        if (want === loop.on) continue;
        loop.on = want;
        if (want) loop.run.play();
        else loop.run.pause();
      }
    },
    destroy() {
      for (const loop of loops) loop.run.cancel();
    },
  };
}
