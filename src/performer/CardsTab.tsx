import { useMemo, useState } from 'react';
import {
  ALL_CARDS,
  RANKS,
  RANK_NAMES,
  SUITS,
  SUIT_NAMES,
  SUIT_SYMBOLS,
  cardFromFilename,
  cardId,
  cardName,
  cardShort,
  isRed,
  type Card,
} from '../engine/cards';
import { cardCodebookProblems, decodeCard, samplePrompt, type CardCodebook } from '../engine/cardDecoder';
import type { CardSettings } from '../engine/config';
import { cardVars, withoutPauses } from '../engine/router';
import { fill } from '../engine/text';
import { actions, CARD_ASSET, imageUrl, type AppState } from '../state/store';
import { Field, FileButton, ListInput, NumberInput, Panel, Problems, TextInput, Toggle } from './ui';

function selfTest(cb: CardCodebook): { passed: number; failures: string[] } {
  const failures: string[] = [];
  for (const card of ALL_CARDS) {
    const prompt = samplePrompt(card, cb);
    if (!prompt) {
      failures.push(`${cardShort(card)}: no cue to build a test prompt`);
      continue;
    }
    const d = decodeCard(prompt, cb);
    if (d.status !== 'ok' || !d.card || cardId(d.card) !== cardId(card)) {
      failures.push(`${cardShort(card)}: “${prompt}” → ${d.card ? cardShort(d.card) : d.reason}`);
    }
  }
  return { passed: 52 - failures.length, failures };
}

export function CardsTab({ app }: { app: AppState }) {
  const card = app.config.card;
  const cb = card.codebook;
  const update = (patch: Partial<CardSettings>) => actions.updateConfig((c) => ({ ...c, card: { ...c.card, ...patch } }));
  const updateCb = (patch: Partial<CardCodebook>) => update({ codebook: { ...cb, ...patch } });

  const problems = useMemo(() => cardCodebookProblems(cb), [cb]);
  const test = useMemo(() => selfTest(cb), [cb]);
  const [prompt, setPrompt] = useState('');
  const decoded = prompt.trim() ? decodeCard(prompt, cb) : null;
  const [selected, setSelected] = useState<Card | null>(null);
  const [bulkReport, setBulkReport] = useState<string | null>(null);

  const uploaded = ALL_CARDS.filter((c) => app.assets[CARD_ASSET(c)]);
  const dims = new Set(uploaded.map((c) => `${app.assets[CARD_ASSET(c)].width}×${app.assets[CARD_ASSET(c)].height}`));

  const bulk = async (files: File[]) => {
    const matched: string[] = [];
    const skipped: string[] = [];
    for (const f of files) {
      const c = cardFromFilename(f.name);
      if (!c) {
        skipped.push(f.name);
        continue;
      }
      try {
        await actions.addAsset(f, f.name, CARD_ASSET(c));
        matched.push(cardShort(c));
      } catch {
        skipped.push(f.name);
      }
    }
    setBulkReport(
      `Added ${matched.length} card image${matched.length === 1 ? '' : 's'}.` +
        (skipped.length ? ` Skipped (name not recognised): ${skipped.join(', ')}` : ''),
    );
  };

  return (
    <>
      <Panel title="AI Card Telepathy">
        <Toggle
          checked={card.enabled}
          onChange={(enabled) => update({ enabled })}
          label="Card mode on"
          hint="When off, card prompts get ordinary small-talk answers."
        />
        <Problems items={problems} />
        {test.failures.length === 0 ? (
          <div className="pf-status ok">✓ Self-test: all 52 cards decode correctly with this codebook.</div>
        ) : (
          <>
            <div className="pf-status warn">Self-test: {test.passed}/52 cards decode correctly.</div>
            <Problems items={test.failures.slice(0, 8)} />
          </>
        )}
      </Panel>

      <Panel
        title="Test the decoder"
        hint="Type a prompt exactly as you would say it. Nothing here touches the performance."
      >
        <TextInputLive value={prompt} onChange={setPrompt} placeholder="Hey chat, do you know their card?" />
        {decoded && (
          <div className={`pf-decode ${decoded.status}`}>
            {decoded.status === 'ok' && decoded.card ? (
              <>
                <strong className={isRed(decoded.card.suit) ? 'red' : ''}>{cardShort(decoded.card)}</strong> {cardName(decoded.card)}
              </>
            ) : (
              <strong>{decoded.status === 'none' ? 'Not a card prompt' : `No card (${decoded.status})`}</strong>
            )}
            <div className="pf-hint">
              {decoded.reason}
              {decoded.suitMatches.length > 0 && <> · suit cue “{decoded.suitMatches.map((m) => m.phrase).join('”, “')}”</>}
              {decoded.rankMatches.length > 0 && <> · value cue “{decoded.rankMatches.map((m) => m.phrase).join('”, “')}”</>}
            </div>
          </div>
        )}
      </Panel>

      <Panel
        title="Suit cues"
        hint="The suit is signalled by how you open the prompt. Separate alternatives with commas."
      >
        <Field label="Where the suit phrase must appear">
          <select value={cb.suitPosition} onChange={(e) => updateCb({ suitPosition: e.target.value as 'start' | 'anywhere' })}>
            <option value="start">At the very start of the prompt (safest)</option>
            <option value="anywhere">Anywhere in the prompt</option>
          </select>
        </Field>
        <div className="pf-cue-grid">
          {SUITS.map((s) => (
            <Field key={s} label={<span className={isRed(s) ? 'red' : ''}>{SUIT_SYMBOLS[s]} {SUIT_NAMES[s]}</span>}>
              <ListInput value={cb.suits[s] ?? []} onChange={(v) => updateCb({ suits: { ...cb.suits, [s]: v } })} />
            </Field>
          ))}
        </div>
      </Panel>

      <Panel title="Value cues" hint="One keyword anywhere after the opening signals the value. A low-priority keyword (e.g. “tell”) only counts when no other value keyword is in the prompt, so “Can you just tell me…” reads as Jack.">
        <div className="pf-cue-grid">
          {RANKS.map((r) => {
            const weak = (cb.weakRanks ?? []).includes(r);
            return (
              <Field
                key={r}
                label={
                  <span className="pf-label-row">
                    {r} · {RANK_NAMES[r]}
                    <span className="pf-mini-check">
                      <input
                        type="checkbox"
                        checked={weak}
                        onChange={() =>
                          updateCb({
                            weakRanks: weak ? (cb.weakRanks ?? []).filter((x) => x !== r) : [...(cb.weakRanks ?? []), r],
                          })
                        }
                      />
                      low priority
                    </span>
                  </span>
                }
              >
                <ListInput value={cb.ranks[r] ?? []} onChange={(v) => updateCb({ ranks: { ...cb.ranks, [r]: v } })} />
              </Field>
            );
          })}
        </div>
        <Field
          label="Card words"
          hint="A prompt with one of these words but no complete signal gets the “ask again” reply instead of a guess. A pre-loaded card is revealed for any prompt containing them."
        >
          <ListInput value={cb.cardWords} onChange={(cardWords) => updateCb({ cardWords })} />
        </Field>
      </Panel>

      <Panel title="Reveal" hint={<>Placeholders: {'{card}'} {'{rank}'} {'{suit}'} {'{name}'}. Use **bold** for emphasis.</>}>
        <div className="pf-row">
          <Field label="“Thinking” label">
            <TextInput value={card.thinkingLabel} onChange={(thinkingLabel) => update({ thinkingLabel })} />
          </Field>
          <Field label="Thinking time (seconds, 0 = none)">
            <NumberInput value={card.thinkingSeconds} min={0} max={30} step={0.5} onChange={(thinkingSeconds) => update({ thinkingSeconds: Math.max(0, thinkingSeconds) })} />
          </Field>
        </div>
        <Field label="Reveal message (before the image). Put [pause 2] on its own line to stop typing for 2 seconds. {card} names the card, if you want it said.">
          <TextInput multiline value={card.reveal} onChange={(reveal) => update({ reveal })} />
        </Field>
        <Toggle checked={card.showImage} onChange={(showImage) => update({ showImage })} label="Generate the card illustration after the message" />
        <Field label="Text after the image (optional)">
          <TextInput multiline rows={2} value={card.caption} onChange={(caption) => update({ caption })} />
        </Field>
        <Field label="“Ask again” reply (incomplete or ambiguous signal — never reveals a card)">
          <TextInput multiline value={card.retry} onChange={(retry) => update({ retry })} />
        </Field>
      </Panel>

      <Panel
        title="Card images"
        aside={
          <FileButton
            label="Upload images…"
            multiple
            onFiles={bulk}
          />
        }
        hint={
          <>
            Built-in art is used for any card without an upload. Name files by card to bulk-upload, e.g. <code>QH.png</code>,{' '}
            <code>10S.jpg</code>, <code>ace_of_spades.png</code>. {uploaded.length}/52 uploaded.
          </>
        }
      >
        {bulkReport && <div className="pf-status">{bulkReport}</div>}
        {dims.size > 1 && (
          <div className="pf-status warn">Uploaded card images have different sizes ({[...dims].join(', ')}). Use one size for a consistent look.</div>
        )}
        <div className="pf-card-grid">
          {ALL_CARDS.map((c) => {
            const id = cardId(c);
            const has = !!app.assets[CARD_ASSET(c)];
            return (
              <button
                key={id}
                className={`pf-card-thumb${selected && cardId(selected) === id ? ' sel' : ''}`}
                onClick={() => setSelected(c)}
              >
                <img src={imageUrl({ kind: 'card', cardId: id }) ?? ''} alt={cardName(c)} loading="lazy" />
                <span className={isRed(c.suit) ? 'red' : ''}>{cardShort(c)}</span>
                {has && <i className="pf-dot" title="Uploaded" />}
              </button>
            );
          })}
        </div>
        {selected && <CardDetail app={app} card={selected} onClose={() => setSelected(null)} />}
      </Panel>
    </>
  );
}

function TextInputLive({ value, onChange, placeholder }: { value: string; onChange(v: string): void; placeholder?: string }) {
  return <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
}

function CardDetail({ app, card, onClose }: { app: AppState; card: Card; onClose(): void }) {
  const id = cardId(card);
  const asset = app.assets[CARD_ASSET(card)];
  const prompt = samplePrompt(card, app.config.card.codebook);
  const reveal = withoutPauses(fill(app.config.card.reveal, cardVars(card, app.config.assistantName)));
  return (
    <div className="pf-detail">
      <img src={imageUrl({ kind: 'card', cardId: id }) ?? ''} alt="" />
      <div>
        <h3 className={isRed(card.suit) ? 'red' : ''}>
          {cardShort(card)} · {cardName(card)}
        </h3>
        <p className="pf-hint">{asset ? `Uploaded: ${asset.name} (${asset.width}×${asset.height})` : 'Using the built-in illustration.'}</p>
        {prompt && (
          <p>
            Example prompt: <em>“{prompt}”</em>
          </p>
        )}
        <p>
          Reveal: <em>{reveal}</em>
        </p>
        <div className="pf-actions">
          <FileButton label={asset ? 'Replace image' : 'Upload image'} onFiles={([f]) => actions.addAsset(f, f.name, CARD_ASSET(card))} />
          {asset && (
            <button className="pf-btn ghost" onClick={() => actions.removeAsset(CARD_ASSET(card))}>
              Use built-in art
            </button>
          )}
          <button className="pf-btn ghost" onClick={() => actions.setOverride({ card: id })}>
            Arm for next prompt
          </button>
          <button className="pf-btn ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
