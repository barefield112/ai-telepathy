import { useEffect, useState } from 'react';
import { ExtractionStage, type ExtractionMode } from './Extraction';
import { Icon } from './icons';
import { prepare, saveImage, shareImage, type ShareResult } from './imageShare';

export interface ViewerImage {
  src: string;
  /** File name used when the image is shared or saved. */
  name?: string;
  /** Present when the image supports the extraction gesture. */
  emptySrc?: string | null;
  extracted?: boolean;
  onExtracted?: () => void;
}

/** Full-screen image view. For extraction images the drag gesture is live here. */
export function ImageViewer({ image, mode, onClose }: { image: ViewerImage; mode: ExtractionMode; onClose(): void }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(r);
  }, []);
  const close = () => {
    setShown(false);
    window.setTimeout(onClose, 200);
  };

  const extractable = !!image.emptySrc && !!image.onExtracted;
  const [extracted, setExtracted] = useState(!!image.extracted);
  // What's on screen right now: after an extraction, the empty picture.
  const current = extracted && image.emptySrc ? image.emptySrc : image.src;
  useEffect(() => {
    prepare(current).catch(() => {});
  }, [current]);

  const [done, setDone] = useState<'share' | 'save' | null>(null);
  const run = async (kind: 'share' | 'save') => {
    const name = image.name ?? 'Image.png';
    const r: ShareResult = kind === 'share' ? await shareImage(current, name) : await saveImage(current, name);
    if (r === 'shared' || r === 'saved') {
      setDone(kind);
      window.setTimeout(() => setDone(null), 1600);
    }
  };
  return (
    <div className={`mu-viewer${shown ? ' shown' : ''}`}>
      <div className="mu-viewer-bar">
        <button className="mu-glass mu-round" onClick={close} aria-label="Close">
          <Icon.Close size={22} />
        </button>
        <span />
        <div className="mu-glass mu-pill-group">
          <button aria-label="Share" onClick={() => void run('share')}>
            {done === 'share' ? <Icon.Check size={21} /> : <Icon.Share size={21} />}
          </button>
          <button aria-label="Save" onClick={() => void run('save')}>
            {done === 'save' ? <Icon.Check size={21} /> : <Icon.Download size={21} />}
          </button>
        </div>
      </div>
      {extractable ? (
        <ExtractionStage
          fullSrc={image.src}
          emptySrc={image.emptySrc!}
          mode={mode}
          extracted={!!image.extracted}
          onExtracted={() => {
            setExtracted(true);
            image.onExtracted!();
          }}
        />
      ) : (
        <div className="mu-viewer-img">
          <img src={current} alt="" draggable={false} />
        </div>
      )}
    </div>
  );
}
