import { useEffect, useLayoutEffect, useRef } from 'react';
import NowScene from '../components/footer/NowScene.jsx';
import { createStage } from '../components/footer/nowStage.js';
import '../styles/footer-now.css';

const NOTHING = [];

// Đúng cảnh đảo ở chân trang (trời, trăng, đèn theo giờ thật ở Long Sơn), bỏ thước giờ và lời hẹn của con tàu.
export default function IslandNow({ ms }) {
  const rootRef = useRef(null);
  const windowRef = useRef(null);
  const refs = useRef({}).current;
  const stageRef = useRef(null);
  const msRef = useRef(ms);
  msRef.current = ms;

  useLayoutEffect(() => {
    const stage = createStage({
      root: rootRef.current,
      win: windowRef.current,
      refs,
      letters: NOTHING,
      lines: NOTHING,
      reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
    stageRef.current = stage;
    let inView = false;
    const sail = () => stage.run(inView && !document.hidden);
    const watch = new IntersectionObserver((entries) => {
      inView = entries.at(-1).isIntersecting;
      sail();
    });
    watch.observe(windowRef.current);
    document.addEventListener('visibilitychange', sail);
    const measure = new ResizeObserver(() => {
      stage.resize();
      stage.paint(msRef.current);
    });
    measure.observe(windowRef.current);
    return () => {
      watch.disconnect();
      measure.disconnect();
      document.removeEventListener('visibilitychange', sail);
      stage.destroy();
    };
  }, [refs]);

  useEffect(() => {
    stageRef.current.paint(ms);
  }, [ms]);

  return (
    <div ref={rootRef} className="now" aria-hidden="true">
      <div ref={windowRef} className="now-window">
        <NowScene refs={refs} message={NOTHING} />
        <div className="now-grain" />
      </div>
    </div>
  );
}
