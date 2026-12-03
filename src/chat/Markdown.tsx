import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { parseMarkdown, totalTokens, words, type Block, type Span } from './mdParse';

const RATE = { slow: 22, normal: 48, fast: 100 } as const;

function renderSpans(spans: Span[], budget: { left: number }): ReactNode[] {
  const out: ReactNode[] = [];
  spans.forEach((s, si) => {
    if (budget.left <= 0) return;
    const ws = words(s.text);
    const n = Math.min(ws.length, budget.left);
    budget.left -= n;
    const content = ws.slice(0, n).map((w, wi) => (
      <span className="tk" key={wi}>
        {w}
      </span>
    ));
    if (s.bold) out.push(<strong key={si}>{content}</strong>);
    else if (s.italic) out.push(<em key={si}>{content}</em>);
    else if (s.code) out.push(<code key={si}>{content}</code>);
    else out.push(<Fragment key={si}>{content}</Fragment>);
  });
  return out;
}

function renderBlocks(blocks: Block[], shown: number): ReactNode[] {
  const budget = { left: shown };
  const out: ReactNode[] = [];
  blocks.forEach((b, bi) => {
    if (budget.left <= 0) return;
    switch (b.type) {
      case 'p':
        out.push(
          <p key={bi}>
            {b.lines.map((line, li) =>
              budget.left > 0 ? (
                <Fragment key={li}>
                  {li > 0 && <br />}
                  {renderSpans(line, budget)}
                </Fragment>
              ) : null,
            )}
          </p>,
        );
        break;
      case 'h': {
        const H = (`h${b.level + 1}` as 'h2' | 'h3' | 'h4');
        out.push(<H key={bi}>{renderSpans(b.spans, budget)}</H>);
        break;
      }
      case 'ol':
      case 'ul': {
        const items: ReactNode[] = [];
        b.items.forEach((it, ii) => {
          if (budget.left <= 0) return;
          budget.left -= 1;
          items.push(<li key={ii}>{renderSpans(it, budget)}</li>);
        });
        out.push(
          b.type === 'ol' ? (
            <ol key={bi} start={b.start}>
              {items}
            </ol>
          ) : (
            <ul key={bi}>{items}</ul>
          ),
        );
        break;
      }
      case 'hr':
        budget.left -= 1;
        out.push(<hr key={bi} />);
        break;
    }
  });
  return out;
}

/**
 * Assistant text. While `active`, it streams in word by word with a soft fade at
 * the leading edge, then calls onDone once.
 */
export function Markdown({
  md,
  active,
  speed,
  onDone,
}: {
  md: string;
  active: boolean;
  speed: keyof typeof RATE;
  onDone?: () => void;
}) {
  const blocks = useMemo(() => parseMarkdown(md), [md]);
  const total = useMemo(() => totalTokens(blocks), [blocks]);
  const [shown, setShown] = useState(active ? 0 : total);
  const doneRef = useRef(!active);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = performance.now();
    let budget = 0;
    let i = 0;
    const tick = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      // A little burstiness, like tokens arriving over a network.
      const wobble = 0.55 + 0.9 * Math.abs(Math.sin(i++ * 0.37));
      budget += (dt / 1000) * RATE[speed] * wobble;
      const n = Math.min(total, Math.floor(budget));
      setShown(n);
      if (n >= total) {
        if (!doneRef.current) {
          doneRef.current = true;
          onDoneRef.current?.();
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, total, speed]);

  const visible = active ? shown : total;
  return <div className={`mu-md${active ? '' : ' done'}`}>{renderBlocks(blocks, visible)}</div>;
}
