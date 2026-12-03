import { useEffect, useState, type ReactNode } from 'react';
import { splitList } from '../engine/text';

export function Panel({ title, aside, children, hint }: { title?: string; aside?: ReactNode; children: ReactNode; hint?: ReactNode }) {
  return (
    <section className="pf-panel">
      {(title || aside) && (
        <header>
          {title && <h2>{title}</h2>}
          {aside}
        </header>
      )}
      {hint && <p className="pf-hint pf-panel-hint">{hint}</p>}
      {children}
    </section>
  );
}

export function Field({ label, hint, children, error }: { label: ReactNode; hint?: ReactNode; children: ReactNode; error?: string | null }) {
  return (
    <label className="pf-field">
      <span className="pf-label">{label}</span>
      {children}
      {hint && <span className="pf-hint">{hint}</span>}
      {error && <span className="pf-error">{error}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange(v: boolean): void; label: ReactNode; hint?: ReactNode }) {
  return (
    <label className="pf-toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="pf-switch" />
      <span>
        <span className="pf-toggle-label">{label}</span>
        {hint && <span className="pf-hint">{hint}</span>}
      </span>
    </label>
  );
}

/** Comma-separated phrases. Edits are committed when the field loses focus. */
export function ListInput({
  value,
  onChange,
  placeholder,
  multiline,
}: {
  value: string[];
  onChange(v: string[]): void;
  placeholder?: string;
  multiline?: boolean;
}) {
  const joined = value.join(multiline ? '\n' : ', ');
  const [text, setText] = useState(joined);
  useEffect(() => setText(joined), [joined]);
  const commit = () => {
    const next = multiline ? text.split('\n').map((x) => x.trim()).filter(Boolean) : splitList(text);
    if (next.join('\u0000') !== value.join('\u0000')) onChange(next);
    else setText(joined);
  };
  return multiline ? (
    <textarea value={text} placeholder={placeholder} rows={6} onChange={(e) => setText(e.target.value)} onBlur={commit} />
  ) : (
    <input
      value={text}
      placeholder={placeholder}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
    />
  );
}

/** Text committed on blur (avoids saving on every keystroke). */
export function TextInput({
  value,
  onChange,
  placeholder,
  multiline,
  rows = 3,
}: {
  value: string;
  onChange(v: string): void;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
}) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const commit = () => text !== value && onChange(text);
  return multiline ? (
    <textarea value={text} rows={rows} placeholder={placeholder} onChange={(e) => setText(e.target.value)} onBlur={commit} />
  ) : (
    <input
      value={text}
      placeholder={placeholder}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
    />
  );
}

export function NumberInput({ value, onChange, min, max, step = 1 }: { value: number; onChange(v: number): void; min?: number; max?: number; step?: number }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const commit = () => {
    const n = Number(text);
    if (text.trim() !== '' && Number.isFinite(n)) onChange(n);
    else setText(String(value));
  };
  return (
    <input
      type="number"
      inputMode="decimal"
      value={text}
      min={min}
      max={max}
      step={step}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
    />
  );
}

export function Problems({ items, ok }: { items: string[]; ok?: string }) {
  if (!items.length) return ok ? <div className="pf-status ok">✓ {ok}</div> : null;
  return (
    <ul className="pf-problems">
      {items.map((p, i) => (
        <li key={i}>{p}</li>
      ))}
    </ul>
  );
}

export function FileButton({
  label,
  accept = 'image/*',
  multiple,
  onFiles,
  className = 'pf-btn',
}: {
  label: ReactNode;
  accept?: string;
  multiple?: boolean;
  onFiles(files: File[]): void;
  className?: string;
}) {
  return (
    <label className={className}>
      {label}
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = '';
          if (files.length) onFiles(files);
        }}
      />
    </label>
  );
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
