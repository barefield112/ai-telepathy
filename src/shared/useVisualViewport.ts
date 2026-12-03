import { useEffect, useState } from 'react';

export interface ViewportBox {
  /** Height of the part of the page the user can actually see. */
  height: number;
  /** How far iOS has slid the visible area down the page (to make room for the keyboard). */
  offsetTop: number;
  /** True when the on-screen keyboard is (probably) open. */
  keyboard: boolean;
}

const KEYBOARD_MIN = 120;

function isTextField(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === 'TEXTAREA' ||
    (tag === 'INPUT' && !['button', 'checkbox', 'radio', 'range', 'submit'].includes((el as HTMLInputElement).type)) ||
    (el as HTMLElement).isContentEditable
  );
}

/**
 * Keeps a fixed full-screen layer exactly over the visible area, so the message box sits
 * right above the iOS keyboard.
 *
 * When a text field is focused, iOS shrinks the visual viewport AND slides it down the page.
 * Both have to be followed together: following only the height pins the layer to the top of
 * the page while iOS shows a lower part of it, which throws the input to the top of the
 * screen. The keyboard is detected from how much the visible height shrank against the
 * tallest height seen (window.innerHeight also shrinks in some iOS modes, so it can't be
 * the reference), and everything is re-measured after the keyboard animation settles.
 */
export function useVisualViewport(enabled: boolean): ViewportBox | null {
  const [box, setBox] = useState<ViewportBox | null>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!enabled || !vv) return;

    let full = Math.max(vv.height, window.innerHeight);
    let raf = 0;
    const timers: number[] = [];

    const measure = () => {
      const typing = isTextField(document.activeElement);
      if (!typing) full = Math.max(full, vv.height, window.innerHeight);
      const keyboard = typing && full - vv.height > KEYBOARD_MIN;
      const offsetTop = Math.max(0, vv.offsetTop);
      setBox((prev) =>
        prev && prev.height === vv.height && prev.offsetTop === offsetTop && prev.keyboard === keyboard
          ? prev
          : { height: vv.height, offsetTop, keyboard },
      );
    };
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    // iOS reports the final offset only after its keyboard animation: check again a few times.
    const settle = () => {
      update();
      for (const ms of [120, 300, 600]) timers.push(window.setTimeout(update, ms));
    };
    const onFocusOut = () => {
      // Put the page back where it belongs once the keyboard has gone.
      timers.push(
        window.setTimeout(() => {
          if (!isTextField(document.activeElement) && (window.scrollY || vv.offsetTop)) window.scrollTo(0, 0);
          update();
        }, 60),
      );
      settle();
    };
    const onOrientation = () => {
      full = 0; // the reference height changes with orientation
      settle();
    };

    measure();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('orientationchange', onOrientation);
    document.addEventListener('focusin', settle);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
      window.removeEventListener('scroll', update);
      window.removeEventListener('orientationchange', onOrientation);
      document.removeEventListener('focusin', settle);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, [enabled]);

  return enabled ? box : null;
}
