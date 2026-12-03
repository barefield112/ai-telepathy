import { useMemo, useState } from 'react';
import { NO_OVERRIDE, type PredictionSettings } from '../engine/config';
import { cuesFor, numberCodebookProblems, type NumberCodebook } from '../engine/numberDecoder';
import { categoryProblems, type Category, type ForceItem } from '../engine/prediction';
import { planResponse } from '../engine/router';
import { newId } from '../domain/defaults';
import { actions, type AppState } from '../state/store';
import { Field, ListInput, NumberInput, Panel, Problems, TextInput, Toggle } from './ui';

export function PredictionTab({ app }: { app: AppState }) {
  const pc = app.config.prediction;
  const update = (patch: Partial<PredictionSettings>) =>
    actions.updateConfig((c) => ({ ...c, prediction: { ...c.prediction, ...patch } }));
  const updateNumber = (patch: Partial<NumberCodebook>) => update({ number: { ...pc.number, ...patch } });
  const updateCategory = (id: string, patch: Partial<Category>) =>
    update({ categories: pc.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)) });

  const [prompt, setPrompt] = useState('');
  const plan = useMemo(
    () => (prompt.trim() ? planResponse(prompt, app.config, { override: NO_OVERRIDE, lastPrediction: null, seed: 1 }) : null),
    [prompt, app.config],
  );
  const numberProblems = numberCodebookProblems(pc.number);
  const example = cuesFor(23, pc.number);

  const addCategory = () =>
    update({
      categories: [
        ...pc.categories,
        {
          id: newId('cat'),
          name: 'New category',
          aliases: [],
          pool: [],
          forceItems: [],
          activeForceId: null,
          min: 1,
          max: 20,
          imageEnabled: false,
          extractionEnabled: false,
        },
      ],
    });

  return (
    <>
      <Panel title="AI Prediction">
        <Toggle checked={pc.enabled} onChange={(enabled) => update({ enabled })} label="Prediction mode on" />
        <p className="pf-hint">
          A prompt is a list request when it names a category <em>and</em> contains a request word. The force item lands at
          the signalled number; every other line is shuffled fresh for each conversation.
        </p>
      </Panel>

      <Panel title="Test a prompt" hint="Shows exactly what the AI would answer, without touching the performance.">
        <input value={prompt} placeholder="Give me a simple list of fruits today" onChange={(e) => setPrompt(e.target.value)} />
        {plan && (
          <div className={`pf-decode ${plan.kind === 'prediction' ? 'ok' : plan.kind.endsWith('retry') ? 'incomplete' : 'none'}`}>
            <strong>{plan.debug}</strong>
            {plan.display !== prompt.trim() && <div className="pf-hint">Shown in chat as: “{plan.display}”</div>}
            {plan.kind === 'prediction' && (
              <pre className="pf-preview">
                {(plan.parts.find((p) => p.type === 'text') as { md: string } | undefined)?.md}
              </pre>
            )}
          </div>
        )}
      </Panel>

      <Panel
        title="Number signal"
        hint={
          example ? (
            <>
              Example for 23: “Give me a <strong>{example.tens}</strong> list of fruits <strong>{example.units}</strong>” — or
              with hidden digits, type “23 give me a list of fruits”.
            </>
          ) : null
        }
      >
        <Toggle
          checked={pc.number.hiddenDigits}
          onChange={(hiddenDigits) => updateNumber({ hiddenDigits })}
          label="Hidden digits"
          hint="Start the prompt with the number. The digits are removed before the message appears in the chat."
        />
        <Toggle
          checked={pc.number.cueWords}
          onChange={(cueWords) => updateNumber({ cueWords })}
          label="Cue words"
          hint="One tens word plus one units word anywhere in the prompt. Both are required; anything missing or doubled is rejected."
        />
        <Problems items={numberProblems} />
        {pc.number.cueWords && (
          <div className="pf-two-col">
            <div>
              <h3>Tens digit</h3>
              {pc.number.tens.map((p, i) => (
                <Field key={i} label={`${i}  (${i * 10}–${i * 10 + 9})`}>
                  <ListInput
                    value={p}
                    onChange={(v) => updateNumber({ tens: pc.number.tens.map((x, j) => (j === i ? v : x)) })}
                  />
                </Field>
              ))}
              <div className="pf-actions">
                <button className="pf-btn ghost" onClick={() => updateNumber({ tens: [...pc.number.tens, []] })}>
                  + Add tens row
                </button>
                {pc.number.tens.length > 1 && (
                  <button className="pf-btn ghost" onClick={() => updateNumber({ tens: pc.number.tens.slice(0, -1) })}>
                    Remove last
                  </button>
                )}
              </div>
            </div>
            <div>
              <h3>Units digit</h3>
              {pc.number.units.map((p, i) => (
                <Field key={i} label={String(i)}>
                  <ListInput
                    value={p}
                    onChange={(v) => updateNumber({ units: pc.number.units.map((x, j) => (j === i ? v : x)) })}
                  />
                </Field>
              ))}
            </div>
          </div>
        )}
      </Panel>

      <Panel title="Request words">
        <Field label="List request words" hint="With a category name, these make a prompt a list request.">
          <ListInput value={pc.triggers} onChange={(triggers) => update({ triggers })} />
        </Field>
        <Field label="Image request words" hint="After a list, these ask for the image ending (if the category has it on).">
          <ListInput value={pc.imageTriggers} onChange={(imageTriggers) => update({ imageTriggers })} />
        </Field>
      </Panel>

      <Panel title="Categories" aside={<button className="pf-btn" onClick={addCategory}>+ Add category</button>}>
        {pc.categories.map((c) => (
          <CategoryEditor
            key={c.id}
            app={app}
            category={c}
            onChange={(patch) => updateCategory(c.id, patch)}
            onDelete={() => update({ categories: pc.categories.filter((x) => x.id !== c.id) })}
          />
        ))}
      </Panel>

      <Panel title="Responses" hint={<>Placeholders: {'{count}'} {'{category}'} {'{item}'} {'{name}'}.</>}>
        <Field label="Before the list">
          <TextInput value={pc.intro} onChange={(intro) => update({ intro })} />
        </Field>
        <Field label="After the list (image ending off)">
          <TextInput multiline rows={2} value={pc.outro} onChange={(outro) => update({ outro })} />
        </Field>
        <Field label="After the list (image ending on)">
          <TextInput multiline rows={2} value={pc.outroImage} onChange={(outroImage) => update({ outroImage })} />
        </Field>
        <Field label="Text after the generated image (optional)">
          <TextInput multiline rows={2} value={pc.imageText} onChange={(imageText) => update({ imageText })} />
        </Field>
        <Field label="Thinking time before the list (seconds, 0 = none)">
          <NumberInput value={pc.thinkingSeconds} min={0} max={30} step={0.5} onChange={(thinkingSeconds) => update({ thinkingSeconds: Math.max(0, thinkingSeconds) })} />
        </Field>
        <Field label="“Ask again” reply (number missing, ambiguous or out of range)">
          <TextInput multiline rows={2} value={pc.retry} onChange={(retry) => update({ retry })} />
        </Field>
        <Field label="Image not available reply">
          <TextInput multiline rows={2} value={pc.imageRetry} onChange={(imageRetry) => update({ imageRetry })} />
        </Field>
      </Panel>
    </>
  );
}

function CategoryEditor({
  app,
  category: c,
  onChange,
  onDelete,
}: {
  app: AppState;
  category: Category;
  onChange(patch: Partial<Category>): void;
  onDelete(): void;
}) {
  const problems = categoryProblems(c);
  const pairs = app.config.pairs;
  const active = c.forceItems.find((i) => i.id === c.activeForceId);
  const setItem = (id: string, patch: Partial<ForceItem>) =>
    onChange({ forceItems: c.forceItems.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
  const addItem = () => {
    const item: ForceItem = { id: newId('item'), text: '', cues: [], pairId: null };
    onChange({ forceItems: [...c.forceItems, item], activeForceId: c.activeForceId ?? item.id });
  };
  const newPairFor = (item: ForceItem) => {
    const id = newId('pair');
    actions.updateConfig((cfg) => ({
      ...cfg,
      pairs: [...cfg.pairs, { id, name: item.text || 'New object', fullId: null, emptyId: null }],
    }));
    setItem(item.id, { pairId: id });
  };

  return (
    <details className="pf-category">
      <summary>
        <span className="pf-cat-name">{c.name || 'Untitled'}</span>
        <span className="pf-hint">
          {active ? `forces “${active.text}”` : 'no force item'} · {c.min}–{c.max}
          {c.imageEnabled ? (c.extractionEnabled ? ' · image + extraction' : ' · image') : ''}
        </span>
        {problems.length > 0 ? <span className="pf-badge warn">Needs attention</span> : <span className="pf-badge ok">Ready</span>}
      </summary>
      <div className="pf-category-body">
        <Problems items={problems} />
        <div className="pf-row">
          <Field label="Name (used in replies)">
            <TextInput value={c.name} onChange={(name) => onChange({ name })} />
          </Field>
          <Field label="Words that select it" hint="e.g. fruit, fruits">
            <ListInput value={c.aliases} onChange={(aliases) => onChange({ aliases })} />
          </Field>
        </div>
        <div className="pf-row">
          <Field label="Minimum number">
            <NumberInput value={c.min} min={1} onChange={(min) => onChange({ min: Math.round(min) })} />
          </Field>
          <Field label="Maximum number (list length)">
            <NumberInput value={c.max} min={1} onChange={(max) => onChange({ max: Math.round(max) })} />
          </Field>
        </div>
        <Toggle
          checked={c.imageEnabled}
          onChange={(imageEnabled) => onChange({ imageEnabled, extractionEnabled: imageEnabled && c.extractionEnabled })}
          label="Image ending"
          hint="Off = mentalism ending: the list is the reveal. On = asking for an image afterwards shows the force object."
        />
        {c.imageEnabled && (
          <Toggle
            checked={c.extractionEnabled}
            onChange={(extractionEnabled) => onChange({ extractionEnabled })}
            label="Extraction"
            hint="Opened full screen, a finger drag pulls the object out of the picture (needs a full + empty image pair)."
          />
        )}

        <h3>Force items</h3>
        <div className="pf-items">
          {c.forceItems.map((item) => (
            <div key={item.id} className="pf-item">
              <label className="pf-radio" title="Active force item">
                <input type="radio" checked={c.activeForceId === item.id} onChange={() => onChange({ activeForceId: item.id })} />
                <span>Active</span>
              </label>
              <Field label="Item">
                <TextInput value={item.text} onChange={(text) => setItem(item.id, { text })} />
              </Field>
              <Field label="Secret cue (optional)">
                <ListInput value={item.cues} placeholder="selects this item" onChange={(cues) => setItem(item.id, { cues })} />
              </Field>
              {c.imageEnabled && (
                <Field label="Image pair">
                  <select
                    value={item.pairId ?? ''}
                    onChange={(e) => (e.target.value === '__new' ? newPairFor(item) : setItem(item.id, { pairId: e.target.value || null }))}
                  >
                    <option value="">None</option>
                    {pairs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                    <option value="__new">+ New pair for this item</option>
                  </select>
                </Field>
              )}
              <button
                className="pf-btn ghost danger"
                onClick={() =>
                  onChange({
                    forceItems: c.forceItems.filter((i) => i.id !== item.id),
                    activeForceId: c.activeForceId === item.id ? (c.forceItems.find((i) => i.id !== item.id)?.id ?? null) : c.activeForceId,
                  })
                }
              >
                Remove
              </button>
            </div>
          ))}
        </div>
        <button className="pf-btn ghost" onClick={addItem}>
          + Add force item
        </button>

        <Field label={`Other items (${c.pool.length}) — one per line`} hint="The rest of the list is drawn from here. Duplicates and the force item are skipped automatically.">
          <ListInput multiline value={c.pool} onChange={(pool) => onChange({ pool })} />
        </Field>
        <div className="pf-actions">
          <button className="pf-btn ghost danger" onClick={onDelete}>
            Delete category
          </button>
        </div>
      </div>
    </details>
  );
}
