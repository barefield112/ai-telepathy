import { useEffect, useState } from 'react';

export interface ViewportBox {
  height: number;
  offsetTop: number;
  /** True when the on-screen keyboard is (probably) open. */
  keyboard: boolean;
}

/**
 * Tracks the visible area so fixed UI can sit above the iOS keyboard and the
 * header never scrolls out of view while typing.
 */
export function useVisualViewport(enabled: boolean): ViewportBox | null {
  const [box, setBox] = useState<ViewportBox | null>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!enabled || !vv) return;
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const keyboard = window.innerHeight - vv.height > 120;
        setBox({ height: vv.height, offsetTop: keyboard ? vv.offsetTop : 0, keyboard });
      });
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      cancelAnimationFrame(raf);
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, [enabled]);

  return enabled ? box : null;
}
