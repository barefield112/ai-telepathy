import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppConfig, AssistantMessage as Msg, Part } from '../domain/models';
import { actions, imageUrl } from '../state/store';
import { ChatImage } from './ChatImage';
import { Icon } from './icons';
import { Markdown } from './Markdown';
import { plainText } from './mdParse';
import type { ViewerImage } from './ImageViewer';
import { imageFileName, prepare, shareImage, shareText } from './imageShare';

function Thinking({ part, active, onDone }: { part: Extract<Part, { type: 'thinking' }>; active: boolean; onDone(): void }) {
  useEffect(() => {
    if (!active) return;
    const t = window.setTimeout(onDone, part.seconds * 1000);
    return () => window.clearTimeout(t);
  }, [active, part.seconds, onDone]);
  if (active) return <div className="mu-thinking mu-shimmer">{part.label}</div>;
  return (
    <div className="mu-thought">
      Thought for {Math.max(1, Math.round(part.seconds))}s <Icon.Chevron size={15} />
    </div>
  );
}

/** A beat of silence inside a reply (`[pause N]` in a template). */
function Pause({ seconds, active, onDone }: { seconds: number; active: boolean; onDone(): void }) {
  useEffect(() => {
    if (!active) return;
    const t = window.setTimeout(onDone, seconds * 1000);
    return () => window.clearTimeout(t);
  }, [active, seconds, onDone]);
  return null;
}

export function AssistantMessageView({
  msg,
  live,
  config,
  skipToken,
  onOpenImage,
}: {
  msg: Msg;
  live: boolean;
  config: AppConfig;
  skipToken: number;
  onOpenImage(img: ViewerImage): void;
}) {
  const parts = msg.parts;
  const [step, setStep] = useState(live ? -1 : parts.length);
  const startSkip = useRef(skipToken);

  useEffect(() => {
    if (step !== -1) return;
    const t = window.setTimeout(() => setStep(0), config.behaviour.responseDelayMs);
    return () => window.clearTimeout(t);
  }, [step, config.behaviour.responseDelayMs]);

  useEffect(() => {
    if (live && skipToken !== startSkip.current) setStep(parts.length);
  }, [skipToken, live, parts.length]);

  useEffect(() => {
    if (step >= parts.length) actions.finishLive(msg.id);
  }, [step, parts.length, msg.id]);

  const next = useCallback(() => setStep((s) => s + 1), []);
  const finished = step >= parts.length;
  const text = parts
    .filter((p): p is Extract<Part, { type: 'text' }> => p.type === 'text')
    .map((p) => plainText(p.md))
    .join('\n\n');

  // The image this answer shows (after an extraction, the empty version), for the Share button.
  const imgPart = parts.find((p): p is Extract<Part, { type: 'image' }> => p.type === 'image');
  const shownImage = imgPart
    ? (imgPart.extracted && imgPart.source.kind === 'pair' ? imageUrl(imgPart.source, 'empty') : null) ?? imageUrl(imgPart.source, 'full')
    : null;
  useEffect(() => {
    if (finished && shownImage) prepare(shownImage).catch(() => {});
  }, [finished, shownImage]);
  const share = () => {
    if (shownImage) void shareImage(shownImage, imageFileName(config.assistantName));
    else if (text) void shareText(text);
  };

  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="mu-assistant">
      {step === -1 && <div className="mu-dot" aria-label="Responding" />}
      {parts.map((p, i) => {
        if (i > step) return null;
        const active = live && i === step;
        if (p.type === 'thinking') return <Thinking key={i} part={p} active={active} onDone={next} />;
        if (p.type === 'pause') return <Pause key={i} seconds={p.seconds} active={active} onDone={next} />;
        if (p.type === 'text') {
          return <Markdown key={i} md={p.md} active={active} speed={config.behaviour.streamSpeed} onDone={next} />;
        }
        const full = imageUrl(p.source, 'full');
        const empty = p.source.kind === 'pair' ? imageUrl(p.source, 'empty') : null;
        return (
          <ChatImage
            key={i}
            src={p.extracted && empty ? empty : full}
            active={active}
            seconds={config.behaviour.imageSeconds}
            onDone={next}
            onOpen={() =>
              full &&
              onOpenImage({
                src: full,
                name: imageFileName(config.assistantName),
                emptySrc: p.extraction ? empty : null,
                extracted: p.extracted,
                onExtracted: p.extraction && empty ? () => actions.markExtracted(msg.id, i) : undefined,
              })
            }
          />
        );
      })}
      {finished && (
        <div className="mu-actions">
          {text && (
            <button onClick={copy} aria-label="Copy">
              {copied ? <Icon.Check size={19} /> : <Icon.Copy size={19} />}
            </button>
          )}
          <button aria-label="Good response">
            <Icon.ThumbUp size={19} />
          </button>
          <button aria-label="Bad response">
            <Icon.ThumbDown size={19} />
          </button>
          <button aria-label="Read aloud">
            <Icon.Speaker size={19} />
          </button>
          <button aria-label="Share" onClick={share}>
            <Icon.Share size={19} />
          </button>
          <button aria-label="More">
            <Icon.More size={19} />
          </button>
        </div>
      )}
    </div>
  );
}
