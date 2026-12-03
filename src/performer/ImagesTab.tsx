import { useState } from 'react';
import type { ObjectPair } from '../engine/config';
import { newId } from '../domain/defaults';
import { DEMO_SIZE } from '../art/demoObject';
import { ImageViewer } from '../chat/ImageViewer';
import { actions, pairUrl, type AppState } from '../state/store';
import { formatBytes } from '../storage/images';
import { FileButton, Panel, Problems, TextInput } from './ui';

function pairSize(app: AppState, pair: ObjectPair, slot: 'full' | 'empty') {
  const id = slot === 'full' ? pair.fullId : pair.emptyId;
  const a = id ? app.assets[id] : undefined;
  if (a) return { w: a.width, h: a.height, name: a.name };
  if (pair.demo && !pair.fullId && !pair.emptyId) return { w: DEMO_SIZE, h: DEMO_SIZE, name: 'built-in' };
  return null;
}

export function pairProblems(app: AppState, pair: ObjectPair): string[] {
  const full = pairSize(app, pair, 'full');
  const empty = pairSize(app, pair, 'empty');
  const out: string[] = [];
  if (!full) out.push('Upload the FULL image (with the object).');
  if (!empty) out.push('Upload the EMPTY image (object removed).');
  if (full && empty && (full.w !== empty.w || full.h !== empty.h)) {
    out.push(`Sizes differ: full is ${full.w}×${full.h}, empty is ${empty.w}×${empty.h}. They must match exactly.`);
  }
  return out;
}

export function ImagesTab({ app }: { app: AppState }) {
  const { config } = app;
  const [preview, setPreview] = useState<ObjectPair | null>(null);
  const [previewKey, setPreviewKey] = useState(0);
  const updatePair = (id: string, patch: Partial<ObjectPair>) =>
    actions.updateConfig((c) => ({ ...c, pairs: c.pairs.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));

  const upload = async (pair: ObjectPair, slot: 'full' | 'empty', file: File) => {
    const a = await actions.addAsset(file, file.name);
    const old = slot === 'full' ? pair.fullId : pair.emptyId;
    updatePair(pair.id, slot === 'full' ? { fullId: a.id } : { emptyId: a.id });
    if (old) actions.removeAsset(old);
  };

  const removePair = (pair: ObjectPair) => {
    if (!window.confirm(`Delete the image pair “${pair.name}”?`)) return;
    if (pair.fullId) actions.removeAsset(pair.fullId);
    if (pair.emptyId) actions.removeAsset(pair.emptyId);
    actions.updateConfig((c) => ({
      ...c,
      pairs: c.pairs.filter((p) => p.id !== pair.id),
      prediction: {
        ...c.prediction,
        categories: c.prediction.categories.map((cat) => ({
          ...cat,
          forceItems: cat.forceItems.map((i) => (i.pairId === pair.id ? { ...i, pairId: null } : i)),
        })),
      },
    }));
  };

  const linked = (pair: ObjectPair) =>
    config.prediction.categories.flatMap((cat) =>
      cat.forceItems.filter((i) => i.pairId === pair.id).map((i) => `${i.text} (${cat.name})`),
    );

  const assets = Object.values(app.assets).sort((a, b) => b.createdAt - a.createdAt);
  const total = assets.reduce((n, a) => n + a.size, 0);
  const usedBy = (id: string): string => {
    if (id.startsWith('card:')) return `Card ${id.slice(5)}`;
    const p = config.pairs.find((x) => x.fullId === id || x.emptyId === id);
    return p ? `${p.name} · ${p.fullId === id ? 'full' : 'empty'}` : 'Not used';
  };

  return (
    <>
      <Panel
        title="Extraction image pairs"
        aside={
          <button
            className="pf-btn"
            onClick={() =>
              actions.updateConfig((c) => ({ ...c, pairs: [...c.pairs, { id: newId('pair'), name: 'New object', fullId: null, emptyId: null }] }))
            }
          >
            + Add pair
          </button>
        }
        hint="Each pair is the same photo twice: FULL with the object, EMPTY with it removed. Same size, background, lighting and framing — shoot both from a tripod. Link a pair to a force item in the Prediction tab."
      >
        {config.pairs.length === 0 && <p className="pf-hint">No pairs yet.</p>}
        {config.pairs.map((pair) => {
          const problems = pairProblems(app, pair);
          const links = linked(pair);
          return (
            <div key={pair.id} className="pf-pair">
              <div className="pf-pair-head">
                <TextInput value={pair.name} onChange={(name) => updatePair(pair.id, { name })} />
                {problems.length ? <span className="pf-badge warn">Incomplete</span> : <span className="pf-badge ok">Ready</span>}
              </div>
              <div className="pf-pair-slots">
                {(['full', 'empty'] as const).map((slot) => {
                  const url = pairUrl(pair.id, slot);
                  const size = pairSize(app, pair, slot);
                  return (
                    <div key={slot} className="pf-slot">
                      <div className="pf-slot-img">{url ? <img src={url} alt="" /> : <span>{slot === 'full' ? 'Full' : 'Empty'}</span>}</div>
                      <div className="pf-slot-meta">
                        <strong>{slot === 'full' ? 'Image A · full' : 'Image B · empty'}</strong>
                        <span className="pf-hint">{size ? `${size.w}×${size.h} · ${size.name}` : 'Not uploaded'}</span>
                        <FileButton className="pf-btn ghost small" label={size && size.name !== 'built-in' ? 'Replace' : 'Upload'} onFiles={([f]) => upload(pair, slot, f)} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <Problems items={problems} />
              <p className="pf-hint">Linked to: {links.length ? links.join(', ') : 'nothing yet'}</p>
              <div className="pf-actions">
                <button
                  className="pf-btn"
                  disabled={problems.length > 0}
                  onClick={() => {
                    setPreview(pair);
                    setPreviewKey((k) => k + 1);
                  }}
                >
                  Preview extraction
                </button>
                <button className="pf-btn ghost danger" onClick={() => removePair(pair)}>
                  Delete pair
                </button>
              </div>
            </div>
          );
        })}
      </Panel>

      <Panel
        title="Uploaded files"
        hint={`${assets.length} file${assets.length === 1 ? '' : 's'} · ${formatBytes(total)} stored on this device${app.persistent ? '' : ' (temporary: this browser blocked permanent storage)'}.`}
        aside={
          assets.length > 0 && (
            <button
              className="pf-btn ghost danger"
              onClick={() => {
                if (!window.confirm('Delete every uploaded image (cards and object pairs)?')) return;
                assets.forEach((a) => actions.removeAsset(a.id));
                actions.updateConfig((c) => ({ ...c, pairs: c.pairs.map((p) => ({ ...p, fullId: null, emptyId: null })) }));
              }}
            >
              Delete all uploads
            </button>
          )
        }
      >
        <div className="pf-assets">
          {assets.map((a) => (
            <div key={a.id} className="pf-asset">
              <img src={a.url} alt="" loading="lazy" />
              <div>
                <strong>{a.name}</strong>
                <span className="pf-hint">
                  {a.width}×{a.height} · {formatBytes(a.size)} · {usedBy(a.id)}
                </span>
              </div>
              <button
                className="pf-btn ghost small danger"
                onClick={() => {
                  actions.removeAsset(a.id);
                  actions.updateConfig((c) => ({
                    ...c,
                    pairs: c.pairs.map((p) => ({ ...p, fullId: p.fullId === a.id ? null : p.fullId, emptyId: p.emptyId === a.id ? null : p.emptyId })),
                  }));
                }}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </Panel>

      {preview && (
        <div className="mu-app mu-overlay">
          <ImageViewer
            key={previewKey}
            image={{
              src: pairUrl(preview.id, 'full')!,
              emptySrc: pairUrl(preview.id, 'empty'),
              onExtracted: () => {},
            }}
            mode={config.behaviour.extractionMode}
            onClose={() => setPreview(null)}
          />
        </div>
      )}
    </>
  );
}
