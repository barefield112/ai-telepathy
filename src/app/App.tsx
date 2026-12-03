import { useEffect, useState } from 'react';
import { PinGate } from '../shared/PinGate';
import { ChatApp } from '../chat/ChatApp';
import { Dashboard } from '../performer/Dashboard';
import { useApp } from '../state/store';

type Mode = 'chat' | 'pin' | 'performer';

function initialMode(): Mode {
  // Desktop convenience: /#performer opens the dashboard. The installed phone app has
  // no address bar, so there the only way in is the hidden gesture.
  return location.hash.replace('#', '') === 'performer' ? 'performer' : 'chat';
}

export function App() {
  const app = useApp();
  const [mode, setMode] = useState<Mode>(initialMode);

  useEffect(() => {
    document.documentElement.dataset.mode = mode === 'performer' ? 'performer' : 'chat';
    if (mode !== 'performer' && location.hash) history.replaceState(null, '', location.pathname + location.search);
  }, [mode]);

  if (!app) return null; // plain black while loading

  if (mode === 'performer') return <Dashboard app={app} onLaunch={() => setMode('chat')} />;

  return (
    <>
      <ChatApp app={app} onSecret={() => setMode(app.config.access.pin ? 'pin' : 'performer')} />
      {mode === 'pin' && (
        <PinGate pin={app.config.access.pin} onSuccess={() => setMode('performer')} onCancel={() => setMode('chat')} />
      )}
    </>
  );
}
