import { useEffect, useRef, useState } from 'react';

/**
 * An image in the conversation. While `active` it plays a "generation" sequence:
 * a soft blurred preview fades in, then the sharp image resolves from top to bottom.
 */
export function ChatImage({
  src,
  active,
  seconds,
  onDone,
  onOpen,
}: {
  src: string | null;
  active: boolean;
  seconds: number;
  onDone?: () => void;
  onOpen?: () => void;
}) {
  const [p, setP] = useState(active ? 0 : 1);
  const [ratio, setRatio] = useState(1);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const done = useRef(!active);

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const start = performance.now();
    const dur = Math.max(800, seconds * 1000);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      setP(t);
      if (t >= 1) {
        if (!done.current) {
          done.current = true;
          onDoneRef.current?.();
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, seconds]);

  const progress = active ? p : 1;
  const blurIn = Math.min(1, progress / 0.22);
  const sharp = Math.max(0, (progress - 0.22) / 0.78);
  const edge = sharp * 126 - 12; // % position of the reveal edge
  const mask = `linear-gradient(to bottom, #000 ${edge - 14}%, transparent ${edge + 6}%)`;

  return (
    <div className="mu-image-wrap">
      {progress < 1 && <div className="mu-shimmer mu-image-label">Creating image</div>}
      <button
        type="button"
        className={`mu-image${progress < 1 ? ' generating' : ''}`}
        style={{ aspectRatio: String(ratio) }}
        onClick={progress >= 1 ? onOpen : undefined}
        aria-label="Open image"
      >
        {src && (
          <>
            {progress < 1 && (
              <img className="mu-image-blur" src={src} alt="" style={{ opacity: blurIn }} draggable={false} />
            )}
            <img
              className="mu-image-sharp"
              src={src}
              alt=""
              draggable={false}
              onLoad={(e) => {
                const im = e.currentTarget;
                if (im.naturalWidth && im.naturalHeight) setRatio(im.naturalWidth / im.naturalHeight);
              }}
              style={progress < 1 ? { WebkitMaskImage: mask, maskImage: mask } : undefined}
            />
          </>
        )}
      </button>
    </div>
  );
}
