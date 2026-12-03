import { useEffect, useState } from 'react';
import { ExtractionStage, type ExtractionMode } from './Extraction';
import { Icon } from './icons';

export interface ViewerImage {
  src: string;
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
  return (
    <div className={`mu-viewer${shown ? ' shown' : ''}`}>
      <div className="mu-viewer-bar">
        <button className="mu-glass mu-round" onClick={close} aria-label="Close">
          <Icon.Close size={22} />
        </button>
        <span />
        <div className="mu-glass mu-pill-group">
          <button aria-label="Share">
            <Icon.Share size={21} />
          </button>
          <button aria-label="Save">
            <Icon.Download size={21} />
          </button>
        </div>
      </div>
      {extractable ? (
        <ExtractionStage
          fullSrc={image.src}
          emptySrc={image.emptySrc!}
          mode={mode}
          extracted={!!image.extracted}
          onExtracted={image.onExtracted!}
        />
      ) : (
        <div className="mu-viewer-img">
          <img src={image.extracted && image.emptySrc ? image.emptySrc : image.src} alt="" draggable={false} />
        </div>
      )}
    </div>
  );
}
