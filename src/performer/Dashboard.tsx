import { useState } from 'react';
import { cardCodebookProblems } from '../engine/cardDecoder';
import { numberCodebookProblems } from '../engine/numberDecoder';
import { categoryProblems } from '../engine/prediction';
import type { AppState } from '../state/store';
import { CardsTab } from './CardsTab';
import { ChatTab } from './ChatTab';
import { ImagesTab, pairProblems } from './ImagesTab';
import { PredictionTab } from './PredictionTab';
import { SettingsTab } from './SettingsTab';
import './dashboard.css';

const TABS = [
  { id: 'cards', label: 'Cards' },
  { id: 'prediction', label: 'Prediction' },
  { id: 'images', label: 'Images' },
  { id: 'chat', label: 'Chat' },
  { id: 'settings', label: 'Settings' },
] as const;
type Tab = (typeof TABS)[number]['id'];

const TAB_KEY = 'ai-telepathy:tab';

export function Dashboard({ app, onLaunch }: { app: AppState; onLaunch(): void }) {
  const [tab, setTabState] = useState<Tab>(() => (localStorage.getItem(TAB_KEY) as Tab) || 'cards');
  const setTab = (t: Tab) => {
    setTabState(t);
    localStorage.setItem(TAB_KEY, t);
    window.scrollTo(0, 0);
  };
  const { config } = app;

  const warn: Partial<Record<Tab, boolean>> = {
    cards: config.card.enabled && cardCodebookProblems(config.card.codebook).length > 0,
    prediction:
      config.prediction.enabled &&
      (numberCodebookProblems(config.prediction.number).length > 0 ||
        config.prediction.categories.some((c) => categoryProblems(c).length > 0)),
    images: config.prediction.categories.some(
      (c) =>
        c.imageEnabled &&
        c.forceItems.some((i) => {
          const p = config.pairs.find((x) => x.id === i.pairId);
          return !p || pairProblems(app, p).length > 0;
        }),
    ),
    settings: config.behaviour.testingMode,
  };

  return (
    <div className="performer">
      <div className="pf-topbar">
        <div className="pf-title">
          <h1>AI Telepathy</h1>
          <span className="pf-hint">Performer settings · only on this device</span>
        </div>
        <button className="pf-btn primary" onClick={onLaunch}>
          Open chat ▸
        </button>
      </div>
      <nav className="pf-tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            {t.label}
            {warn[t.id] && <i className="pf-dot warn" />}
          </button>
        ))}
      </nav>
      <main className="pf-main">
        {config.behaviour.testingMode && (
          <div className="pf-status warn">Testing mode is on: decode results show in the chat. Turn it off in Settings before performing.</div>
        )}
        {tab === 'cards' && <CardsTab app={app} />}
        {tab === 'prediction' && <PredictionTab app={app} />}
        {tab === 'images' && <ImagesTab app={app} />}
        {tab === 'chat' && <ChatTab app={app} />}
        {tab === 'settings' && <SettingsTab app={app} />}
      </main>
    </div>
  );
}
