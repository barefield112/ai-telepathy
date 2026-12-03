import { useRef } from 'react';

/**
 * Long-press detector that cancels on movement (so scrolling never triggers it).
 * Uses touch events on phones: iOS can cancel *pointer* events mid-press when it
 * starts considering a scroll, which made pointer-based long presses unreliable.
 * Mouse events are used on desktop. Returns props to spread on an element.
 */
export function useLongPress(onLongPress: (() => void) | undefined, ms = 900) {
  const timer = useRef<number | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);
  const lastTouch = useRef(0);

  const clear = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
    start.current = null;
  };

  const begin = (x: number, y: number) => {
    clear();
    fired.current = false;
    start.current = { x, y };
    timer.current = window.setTimeout(() => {
      fired.current = true;
      timer.current = null;
      start.current = null;
      onLongPress?.();
    }, ms);
  };

  const move = (x: number, y: number) => {
    if (start.current && Math.hypot(x - start.current.x, y - start.current.y) > 14) clear();
  };

  if (!onLongPress) return {};

  return {
    onTouchStart(e: React.TouchEvent) {
      lastTouch.current = Date.now();
      if (e.touches.length !== 1) return clear();
      begin(e.touches[0].clientX, e.touches[0].clientY);
    },
    onTouchMove(e: React.TouchEvent) {
      move(e.touches[0].clientX, e.touches[0].clientY);
    },
    onTouchEnd: clear,
    onTouchCancel: clear,
    onMouseDown(e: React.MouseEvent) {
      if (Date.now() - lastTouch.current < 1000) return; // synthesized after a touch
      begin(e.clientX, e.clientY);
    },
    onMouseMove(e: React.MouseEvent) {
      if (Date.now() - lastTouch.current < 1000) return;
      move(e.clientX, e.clientY);
    },
    onMouseUp() {
      if (Date.now() - lastTouch.current < 1000) return;
      clear();
    },
    onMouseLeave() {
      if (Date.now() - lastTouch.current < 1000) return;
      clear();
    },
    onContextMenu(e: React.MouseEvent) {
      e.preventDefault();
    },
    onClickCapture(e: React.MouseEvent) {
      if (fired.current) {
        e.stopPropagation();
        e.preventDefault();
        fired.current = false;
      }
    },
  };
}
