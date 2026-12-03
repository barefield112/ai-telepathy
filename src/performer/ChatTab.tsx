import type { ChatSettings } from '../engine/config';
import { newId } from '../domain/defaults';
import type { Brand, SuggestionIcon } from '../domain/models';
import { SUGGESTION_ICONS } from '../chat/icons';
import { actions, type AppState } from '../state/store';
import { Field, ListInput, Panel, TextInput } from './ui';

export function ChatTab({ app }: { app: AppState }) {
  const { config } = app;
  const brand = config.brand;
  const chat = config.chat;
  const updateBrand = (patch: Partial<Brand>) => actions.updateConfig((c) => ({ ...c, brand: { ...c.brand, ...patch } }));
  const updateChat = (patch: Partial<ChatSettings>) => actions.updateConfig((c) => ({ ...c, chat: { ...c.chat, ...patch } }));

  return (
    <>
      <Panel title="Look" hint="Use your own, original branding — the app must not present itself as any real company’s product.">
        <div className="pf-row">
          <Field label="Assistant name" hint="Shown as “Ask …” in the message box and used in replies as {name}.">
            <TextInput value={config.assistantName} onChange={(assistantName) => actions.updateConfig((c) => ({ ...c, assistantName: assistantName.trim() || 'ChatGPT' }))} />
          </Field>
          <Field label="Header button (new chat screen)">
            <TextInput value={brand.pillLabel} onChange={(pillLabel) => updateBrand({ pillLabel })} />
          </Field>
        </div>
        <Field label="Profile name (side menu)">
          <TextInput value={brand.userName} onChange={(userName) => updateBrand({ userName })} />
        </Field>
        <h3>Suggestions on the new chat screen</h3>
        {brand.suggestions.map((s, i) => (
          <div key={i} className="pf-row narrow-first">
            <Field label="Icon">
              <select
                value={s.icon}
                onChange={(e) =>
                  updateBrand({ suggestions: brand.suggestions.map((x, j) => (j === i ? { ...x, icon: e.target.value as SuggestionIcon } : x)) })
                }
              >
                {Object.keys(SUGGESTION_ICONS).map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={`Suggestion ${i + 1}`}>
              <TextInput
                value={s.text}
                onChange={(text) => updateBrand({ suggestions: brand.suggestions.map((x, j) => (j === i ? { ...x, text } : x)) })}
              />
            </Field>
          </div>
        ))}
        <Field label="Past chats in the side menu (one per line)">
          <ListInput multiline value={brand.pastChats} onChange={(pastChats) => updateBrand({ pastChats })} />
        </Field>
      </Panel>

      <Panel
        title="Small talk"
        hint="Anything that isn’t a card or list request is answered here. The first rule whose words appear in the prompt wins; otherwise one of the fallback replies is used."
        aside={
          <button
            className="pf-btn"
            onClick={() => updateChat({ rules: [...chat.rules, { id: newId('rule'), keywords: [], reply: '' }] })}
          >
            + Add rule
          </button>
        }
      >
        {chat.rules.map((r) => (
          <div key={r.id} className="pf-rule">
            <Field label="When the prompt contains">
              <ListInput
                value={r.keywords}
                placeholder="hello, hi"
                onChange={(keywords) => updateChat({ rules: chat.rules.map((x) => (x.id === r.id ? { ...x, keywords } : x)) })}
              />
            </Field>
            <Field label="Reply">
              <TextInput
                multiline
                rows={2}
                value={r.reply}
                onChange={(reply) => updateChat({ rules: chat.rules.map((x) => (x.id === r.id ? { ...x, reply } : x)) })}
              />
            </Field>
            <button className="pf-btn ghost small danger" onClick={() => updateChat({ rules: chat.rules.filter((x) => x.id !== r.id) })}>
              Remove rule
            </button>
          </div>
        ))}
        <Field label="Fallback replies (one per line)">
          <ListInput multiline value={chat.fallbacks} onChange={(fallbacks) => updateChat({ fallbacks })} />
        </Field>
      </Panel>
    </>
  );
}
