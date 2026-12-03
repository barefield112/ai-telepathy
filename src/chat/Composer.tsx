import { useLayoutEffect, useRef, useState } from 'react';
import { useLongPress } from '../shared/useLongPress';
import { Icon } from './icons';

const finePointer = typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;

export function Composer({
  value,
  onChange,
  placeholder,
  busy,
  onSend,
  onStop,
  onPlus,
  onPreload,
  onFocusChange,
}: {
  value: string;
  onChange(v: string): void;
  placeholder: string;
  busy: boolean;
  onSend(text: string): void;
  onStop(): void;
  onPlus(): void;
  /** Covert pre-load (long-press on send). Return true if the text was accepted. */
  onPreload?: (text: string) => boolean;
  onFocusChange?: (focused: boolean) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [multi, setMulti] = useState(false);

  // Expand to the two-row layout when the text wraps; collapse only once it is shorter
  // than where it first wrapped (the wider expanded field would otherwise flip-flop).
  const wrapAt = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = '0px';
    const cs = getComputedStyle(el);
    const lh = parseFloat(cs.lineHeight) || 22;
    const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    el.style.height = `${Math.min(el.scrollHeight, lh * 6 + pad)}px`;
    const wraps = el.scrollHeight - pad > lh * 1.5;
    if (value.includes('\n') || wraps) {
      if (!multi) {
        wrapAt.current = value.length;
        setMulti(true);
      }
    } else if (multi && (wrapAt.current === null || value.length < wrapAt.current)) {
      wrapAt.current = null;
      setMulti(false);
    }
  }, [value, multi]);

  const hasText = value.trim().length > 0;

  const send = () => {
    if (!hasText) return;
    onSend(value);
    onChange('');
    ref.current?.blur();
  };

  const longPress = useLongPress(
    onPreload
      ? () => {
          if (hasText && onPreload(value)) {
            onChange('');
          }
        }
      : undefined,
    650,
  );

  const button = busy ? (
    <button className="mu-send" onClick={onStop} aria-label="Stop">
      <Icon.Stop size={18} />
    </button>
  ) : hasText ? (
    <button className="mu-send" onClick={send} aria-label="Send" {...longPress}>
      <Icon.ArrowUp size={20} />
    </button>
  ) : (
    <button className="mu-send" aria-label="Voice">
      <Icon.Wave size={20} />
    </button>
  );

  return (
    <div
      className={`mu-composer${multi ? ' multi' : ''}`}
      onMouseDown={(e) => {
        // Tapping a button must not take focus from the text box (keeps the keyboard up).
        if (e.target !== ref.current) e.preventDefault();
      }}
    >
      <button className="mu-icon-btn mu-plus" onClick={onPlus} aria-label="Add">
        <Icon.Plus size={24} />
      </button>
      <textarea
        ref={ref}
        rows={1}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        autoCorrect="on"
        spellCheck
        enterKeyHint={finePointer ? 'send' : 'enter'}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => onFocusChange?.(true)}
        onBlur={() => onFocusChange?.(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && finePointer && !e.nativeEvent.isComposing) {
            e.preventDefault();
            if (!busy) send();
          }
        }}
      />
      <div className="mu-composer-right">
        <button className="mu-icon-btn" aria-label="Dictate">
          <Icon.Mic size={22} />
        </button>
        {button}
      </div>
    </div>
  );
}
