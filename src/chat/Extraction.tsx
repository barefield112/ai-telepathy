/**
 * Digital object extraction. Shows the FULL image; as the performer drags a finger,
 * the scene progressively becomes the EMPTY image, in step with the physical steal.
 *
 *  • lift — the object is cut out (the pixels where FULL and EMPTY differ) and follows
 *           the finger off the picture, leaving the empty scene behind.
 *  • fade — the full image dissolves into the empty one as the finger travels.
 *
 * Releasing after a short drag completes the transition; a tiny drag springs back.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { loadImage } from '../storage/images';

export type ExtractionMode = 'lift' | 'fade';

const cutoutCache = new Map<string, Promise<string | null>>();

/** Pixels that differ between the two images, feathered, taken from FULL. */
export function buildCutout(fullSrc: string, emptySrc: string): Promise<string | null> {
  const key = fullSrc + '|' + emptySrc;
  let p = cutoutCache.get(key);
  if (!p) {
    p = makeCutout(fullSrc, emptySrc).catch((e) => {
      console.warn('cutout failed', e);
      return null;
    });
    cutoutCache.set(key, p);
  }
  return p;
}

function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  const d = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let acc = 0;
    const row = y * w;
    for (let x = -r; x <= r; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc / d;
      acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / d;
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return out;
}

async function makeCutout(fullSrc: string, emptySrc: string): Promise<string | null> {
  const [a, b] = await Promise.all([loadImage(fullSrc), loadImage(emptySrc)]);
  if (a.naturalWidth !== b.naturalWidth || a.naturalHeight !== b.naturalHeight) return null;
  const scale = Math.min(1, 1400 / Math.max(a.naturalWidth, a.naturalHeight));
  const w = Math.round(a.naturalWidth * scale);
  const h = Math.round(a.naturalHeight * scale);
  const read = (img: HTMLImageElement) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, w, h);
    return { c, ctx, data: ctx.getImageData(0, 0, w, h) };
  };
  const A = read(a);
  const B = read(b);
  const pa = A.data.data;
  const pb = B.data.data;
  const diff = new Float32Array(w * h);
  let any = 0;
  for (let i = 0, j = 0; j < diff.length; i += 4, j++) {
    const d = Math.max(Math.abs(pa[i] - pb[i]), Math.abs(pa[i + 1] - pb[i + 1]), Math.abs(pa[i + 2] - pb[i + 2]));
    if (d > 34) {
      diff[j] = 1;
      any++;
    }
  }
  if (any < diff.length * 0.0005) return null; // the images are (almost) identical
  const r = Math.max(2, Math.round(Math.max(w, h) / 400));
  const soft = boxBlur(boxBlur(diff, w, h, r), w, h, r);
  for (let i = 0, j = 0; j < soft.length; i += 4, j++) {
    const t = Math.min(1, Math.max(0, (soft[j] - 0.18) / 0.4));
    pa[i + 3] = Math.round(t * t * (3 - 2 * t) * 255);
  }
  A.ctx.putImageData(A.data, 0, 0);
  const blob = await new Promise<Blob | null>((res) => A.c.toBlob(res, 'image/png'));
  return blob ? URL.createObjectURL(blob) : null;
}

interface Drag {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

export function ExtractionStage({
  fullSrc,
  emptySrc,
  mode,
  extracted,
  onExtracted,
}: {
  fullSrc: string;
  emptySrc: string;
  mode: ExtractionMode;
  extracted: boolean;
  onExtracted(): void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState(1);
  const [fit, setFit] = useState({ w: 0, h: 0 });
  const [cutout, setCutout] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [phase, setPhase] = useState<'idle' | 'dragging' | 'finishing' | 'returning' | 'done'>(extracted ? 'done' : 'idle');
  const [end, setEnd] = useState({ dx: 0, dy: 0 });

  useEffect(() => {
    let alive = true;
    loadImage(fullSrc)
      .then((im) => alive && setRatio(im.naturalWidth / im.naturalHeight || 1))
      .catch(() => {});
    if (mode === 'lift') buildCutout(fullSrc, emptySrc).then((u) => alive && setCutout(u));
    return () => {
      alive = false;
    };
  }, [fullSrc, emptySrc, mode]);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const W = el.clientWidth;
      const H = el.clientHeight;
      const w = Math.min(W, H * ratio);
      setFit({ w, h: w / ratio });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ratio]);

  const effective: ExtractionMode = mode === 'lift' && cutout ? 'lift' : 'fade';
  const reach = Math.max(120, fit.h * 0.5);
  const dist = drag ? Math.hypot(drag.dx, drag.dy) : 0;
  const progress = phase === 'done' || phase === 'finishing' ? 1 : Math.min(1, dist / reach);

  const down = (e: React.PointerEvent) => {
    if (phase !== 'idle') return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic or already-released pointer */
    }
    setDrag({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
    setPhase('dragging');
  };
  const move = (e: React.PointerEvent) => {
    if (phase !== 'dragging' || !drag) return;
    setDrag({ ...drag, dx: e.clientX - drag.x, dy: e.clientY - drag.y });
  };
  const up = () => {
    if (phase !== 'dragging' || !drag) return;
    if (dist / reach > 0.12) {
      const len = dist || 1;
      const far = Math.max(window.innerWidth, window.innerHeight) * 1.2;
      setEnd({ dx: drag.dx + (drag.dx / len) * far, dy: drag.dy + (drag.dy / len) * far });
      setPhase('finishing');
      window.setTimeout(() => {
        setPhase('done');
        setDrag(null);
        onExtracted();
      }, 320);
    } else {
      setPhase('returning');
      window.setTimeout(() => {
        setPhase('idle');
        setDrag(null);
      }, 220);
    }
  };

  const showFull = phase === 'idle' || (effective === 'fade' && phase !== 'done') || (phase === 'returning' && effective === 'fade');
  const showCutout = effective === 'lift' && (phase === 'dragging' || phase === 'finishing' || phase === 'returning');

  let cutoutStyle: React.CSSProperties = {};
  if (showCutout) {
    const p = phase === 'finishing' ? 1 : progress;
    const pos = phase === 'finishing' ? end : phase === 'returning' ? { dx: 0, dy: 0 } : { dx: drag?.dx ?? 0, dy: drag?.dy ?? 0 };
    cutoutStyle = {
      transform: `translate(${pos.dx}px, ${pos.dy}px) scale(${1 + 0.18 * p})`,
      transition: phase === 'dragging' ? 'none' : 'transform 0.3s cubic-bezier(.3,.7,.4,1), opacity 0.3s',
      opacity: phase === 'finishing' ? 0 : 1,
    };
  }
  const fullStyle: React.CSSProperties =
    effective === 'fade'
      ? {
          opacity: phase === 'returning' ? 1 : 1 - progress,
          transition: phase === 'dragging' ? 'none' : 'opacity 0.3s',
        }
      : {};

  return (
    <div
      ref={stageRef}
      className="mu-extract"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <div className="mu-extract-frame" style={{ width: fit.w, height: fit.h }}>
        <img src={emptySrc} alt="" draggable={false} />
        {showFull && <img src={fullSrc} alt="" draggable={false} style={fullStyle} />}
        {showCutout && cutout && <img className="mu-cutout" src={cutout} alt="" draggable={false} style={cutoutStyle} />}
      </div>
    </div>
  );
}
