import { useState } from 'react';
import { ALL_CARDS, cardFromId, cardId, cardName, cardShort } from '../engine/cards';
import type { Behaviour, Access } from '../domain/models';
import { actions, type AppState } from '../state/store';
import { download, Field, FileButton, NumberInput, Panel, Toggle } from './ui';

export function SettingsTab({ app }: { app: AppState }) {
  const { config, override } = app;
  const access = config.access;
  const beh = config.behaviour;
  const updateAccess = (patch: Partial<Access>) => actions.updateConfig((c) => ({ ...c, access: { ...c.access, ...patch } }));
  const updateBeh = (patch: Partial<Behaviour>) => actions.updateConfig((c) => ({ ...c, behaviour: { ...c.behaviour, ...patch } }));

  const [withImages, setWithImages] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const cats = config.prediction.categories;
  const ovCat = cats.find((c) => c.id === override.categoryId);
  const pending = !!(override.card || override.number !== null || override.forceItemId);

  return (
    <>
      <Panel title="Manual override" hint="Sets the outcome of the next card or list prompt, whatever its cues say. Each value is used once, then cleared.">
        {pending ? (
          <div className="pf-status warn">
            Pending:{' '}
            {[
              override.card && `card ${cardShort(cardFromId(override.card)!)}`,
              override.number !== null && `number ${override.number}`,
              ovCat && override.forceItemId && `item “${ovCat.forceItems.find((i) => i.id === override.forceItemId)?.text}”`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </div>
        ) : (
          <div className="pf-status">Nothing pending — prompts are decoded from their cues.</div>
        )}
        <div className="pf-row">
          <Field label="Next card">
            <select value={override.card ?? ''} onChange={(e) => actions.setOverride({ card: e.target.value || null })}>
              <option value="">— decode from cues —</option>
              {ALL_CARDS.map((c) => (
                <option key={cardId(c)} value={cardId(c)}>
                  {cardShort(c)} {cardName(c)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Next number">
            <input
              type="number"
              inputMode="numeric"
              value={override.number ?? ''}
              placeholder="decode from cues"
              onChange={(e) => actions.setOverride({ number: e.target.value === '' ? null : Math.round(Number(e.target.value)) })}
            />
          </Field>
        </div>
        <div className="pf-row">
          <Field label="Force item for the next list">
            <select
              value={override.categoryId && override.forceItemId ? `${override.categoryId}|${override.forceItemId}` : ''}
              onChange={(e) => {
                const [categoryId, forceItemId] = e.target.value ? e.target.value.split('|') : [null, null];
                actions.setOverride({ categoryId, forceItemId });
              }}
            >
              <option value="">— category’s active item —</option>
              {cats.map((c) => (
                <optgroup key={c.id} label={c.name}>
                  {c.forceItems.map((i) => (
                    <option key={i.id} value={`${c.id}|${i.id}`}>
                      {i.text}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
        </div>
        <div className="pf-actions">
          <button className="pf-btn ghost" disabled={!pending} onClick={() => actions.clearOverride()}>
            Clear override
          </button>
        </div>
      </Panel>

      <Panel title="Performance">
        <div className="pf-actions">
          <button className="pf-btn" onClick={() => actions.newChat()}>
            Reset conversation
          </button>
          <button
            className="pf-btn ghost"
            onClick={() => {
              actions.clearPerformance();
              setMessage('Conversation and pending overrides cleared.');
            }}
          >
            Clear performance state
          </button>
        </div>
        <p className="pf-hint">Tapping the new-chat button in the chat also resets the conversation (pending overrides stay armed).</p>
        <Toggle
          checked={beh.testingMode}
          onChange={(testingMode) => updateBeh({ testingMode })}
          label="Testing mode"
          hint="Shows the decode result under every prompt and a TEST badge. Turn it off before you perform."
        />
      </Panel>

      <Panel title="Secret access">
        <Field label="Gesture that opens this dashboard">
          <select value={access.gesture} onChange={(e) => updateAccess({ gesture: e.target.value as Access['gesture'] })}>
            <option value="longpress-menu">Press and hold the menu button (top left) for 1 s</option>
            <option value="longpress-more">Press and hold the top-right button for 1 s</option>
            <option value="triple-tap-header">Triple-tap the empty middle of the top bar</option>
          </select>
        </Field>
        <Field label="Passcode (digits, optional)" hint="Asked for after the gesture. Leave empty for none. On a computer, adding #performer to the address also opens the dashboard.">
          <input
            inputMode="numeric"
            value={access.pin}
            placeholder="none"
            onChange={(e) => updateAccess({ pin: e.target.value.replace(/\D/g, '').slice(0, 8) })}
          />
        </Field>
        <Toggle
          checked={access.covertPreload}
          onChange={(covertPreload) => updateAccess({ covertPreload })}
          label="Covert pre-load"
          hint="Type a card (QH, 10s, queen of hearts) or a number (23) in the message box and press and hold the send button. Nothing is sent; the box clears and the next card or list prompt uses it — so a spectator can type the prompt themselves."
        />
      </Panel>

      <Panel title="Timing & effects">
        <div className="pf-row">
          <Field label="Text speed">
            <select value={beh.streamSpeed} onChange={(e) => updateBeh({ streamSpeed: e.target.value as Behaviour['streamSpeed'] })}>
              <option value="slow">Slow</option>
              <option value="normal">Normal</option>
              <option value="fast">Fast</option>
            </select>
          </Field>
          <Field label="Pause before answering (ms)">
            <NumberInput value={beh.responseDelayMs} min={0} max={10000} step={100} onChange={(v) => updateBeh({ responseDelayMs: Math.max(0, Math.round(v)) })} />
          </Field>
        </div>
        <div className="pf-row">
          <Field label="Image generation time (seconds)">
            <NumberInput value={beh.imageSeconds} min={1} max={60} step={0.5} onChange={(v) => updateBeh({ imageSeconds: Math.max(1, v) })} />
          </Field>
          <Field label="Extraction style">
            <select value={beh.extractionMode} onChange={(e) => updateBeh({ extractionMode: e.target.value as Behaviour['extractionMode'] })}>
              <option value="lift">Lift — the object follows your finger out of the picture</option>
              <option value="fade">Fade — the object dissolves as your finger moves</option>
            </select>
          </Field>
        </div>
      </Panel>

      <Panel title="Backup" hint="Everything lives only on this device. Export before clearing browser data or moving to another phone. Importing replaces the current settings and codebook.">
        <Toggle checked={withImages} onChange={setWithImages} label="Include uploaded images" />
        <div className="pf-actions">
          <button
            className="pf-btn"
            onClick={async () => {
              const blob = await actions.exportBackup(withImages);
              download(blob, `ai-telepathy-${new Date().toISOString().slice(0, 10)}.json`);
            }}
          >
            Export backup
          </button>
          <FileButton
            className="pf-btn ghost"
            accept="application/json,.json"
            label="Import backup…"
            onFiles={async ([f]) => {
              try {
                const r = await actions.importBackup(f);
                setMessage(`Imported settings${r.images ? ` and ${r.images} images` : ''}.`);
              } catch (e) {
                setMessage((e as Error).message);
              }
            }}
          />
        </div>
        {message && <div className="pf-status">{message}</div>}
      </Panel>

      <Panel title="Erase">
        <button
          className="pf-btn danger"
          onClick={async () => {
            if (!window.confirm('Erase all settings, uploads and the conversation, and restore the defaults?')) return;
            await actions.eraseEverything();
            setMessage('Everything erased. Defaults restored.');
          }}
        >
          Erase everything
        </button>
      </Panel>
    </>
  );
}
