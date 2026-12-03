import { useEffect, useRef, useState } from 'react';

/** Minimal, unbranded passcode prompt. Wrong entries simply clear. */
export function PinGate({ pin, onSuccess, onCancel }: { pin: string; onSuccess(): void; onCancel(): void }) {
  const [value, setValue] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  useEffect(() => {
    if (value.length >= pin.length) {
      if (value === pin) onSuccess();
      else setValue('');
    }
  }, [value, pin, onSuccess]);
  return (
    <div className="pin-gate" onClick={onCancel}>
      <div className="pin-box" onClick={(e) => e.stopPropagation()}>
        <div className="pin-dots">
          {Array.from({ length: pin.length }, (_, i) => (
            <span key={i} className={i < value.length ? 'on' : ''} />
          ))}
        </div>
        <input
          ref={ref}
          className="pin-input"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))}
        />
      </div>
    </div>
  );
}
