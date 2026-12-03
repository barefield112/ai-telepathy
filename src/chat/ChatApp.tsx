import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useVisualViewport } from '../shared/useVisualViewport';
import { isAppleTouch } from './imageShare';

import { cardFromId, cardShort, parseCardCode } from '../engine/cards';
import type { Message } from '../domain/models';
import { actions, type AppState } from '../state/store';
import { AssistantMessageView } from './AssistantMessage';
import { Drawer, Header, PlusSheet } from './Chrome';
import { Composer } from './Composer';
import { ImageViewer, type ViewerImage } from './ImageViewer';
import { Icon, SUGGESTION_ICONS } from './icons';

/** Open with ?vvdebug to show the keyboard/viewport measurements on screen. */
const VV_DEBUG = new URLSearchParams(location.search).has('vvdebug');

const HOME_SCREEN_IOS =
  isAppleTouch() &&
  ((navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches);

function fullScreenHeight(): number {
  const portrait = matchMedia('(orientation: portrait)').matches;
  return portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
}

function groupTurns(messages: Message[]): Message[][] {
  const turns: Message[][] = [];
  for (const m of messages) {
    if (m.role === 'user' || turns.length === 0) turns.push([m]);
    else turns[turns.length - 1].push(m);
  }
  return turns;
}

export function ChatApp({ app, onSecret }: { app: AppState; onSecret(): void }) {
  const { config, session, liveId, skipToken, override } = app;
  const testing = config.behaviour.testingMode;
  const [draft, setDraft] = useState('');
  const [drawer, setDrawer] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [viewer, setViewer] = useState<ViewerImage | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [atBottom, setAtBottom] = useState(true);
  const [turnMin, setTurnMin] = useState(0);
  const vv = useVisualViewport(true);

  const scrollRef = useRef<HTMLDivElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const lastTurnRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);

  const empty = session.messages.length === 0;
  const busy = liveId !== null;
  const turns = useMemo(() => groupTurns(session.messages), [session.messages]);

  useEffect(() => {
    document.title = config.assistantName;
    document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content', config.assistantName);
  }, [config.assistantName]);

  // Keep the composer height in a CSS variable so the thread can pad around it.
  useLayoutEffect(() => {
    const el = composerRef.current;
    const root = scrollRef.current?.parentElement;
    if (!el || !root) return;
    const set = () => root.style.setProperty('--composer-h', `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The newest turn is at least one screen tall, so a new prompt can scroll to the top.
  useLayoutEffect(() => {
    const sc = scrollRef.current;
    if (!sc) return;
    const measure = () => {
      const cs = getComputedStyle(sc.firstElementChild as Element);
      setTurnMin(sc.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(sc);
    return () => ro.disconnect();
  }, [empty]);

  const checkBottom = () => {
    const sc = scrollRef.current;
    if (!sc) return;
    setAtBottom(sc.scrollHeight - sc.scrollTop - sc.clientHeight < 48);
  };

  useEffect(() => {
    const t = threadRef.current;
    if (!t) return;
    const ro = new ResizeObserver(checkBottom);
    ro.observe(t);
    return () => ro.disconnect();
  }, [empty]);

  // A new reply: bring the prompt that started it to the top of the screen.
  useLayoutEffect(() => {
    if (!liveId) return;
    const sc = scrollRef.current;
    const turn = lastTurnRef.current;
    if (!sc || !turn) return;
    const pad = parseFloat(getComputedStyle(sc.firstElementChild as Element).paddingTop);
    requestAnimationFrame(() => sc.scrollTo({ top: turn.offsetTop - pad, behavior: 'smooth' }));
  }, [liveId]);

  // On first load of a saved conversation, start at the latest message.
  useLayoutEffect(() => {
    const sc = scrollRef.current;
    if (sc && !liveId) sc.scrollTop = sc.scrollHeight;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.id]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 1800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const preload = (text: string): boolean => {
    if (!config.access.covertPreload) return false;
    const kind = actions.preload(text);
    if (kind && testing) {
      const card = parseCardCode(text);
      setToast(kind === 'card' && card ? `Armed card ${cardShort(card)}` : `Armed number ${text.trim()}`);
    }
    return kind !== null;
  };

  // Follow the visible area only while the keyboard has it shrunk or slid; otherwise the
  // app fills the whole screen (CSS), right down to the bottom edge.
  // While typing, follow the visible area. Otherwise fill the window. On some iPhones a
  // Home Screen app's window stops short of the bottom of the screen (by about the status
  // bar's height), yet iOS still reports the full home-bar inset. That inset would push the
  // message box up twice, and anything placed below the window is cut off, so take the
  // missing strip off the bottom inset instead.
  const shortBy = HOME_SCREEN_IOS && !vv?.keyboard ? Math.max(0, fullScreenHeight() - window.innerHeight) : 0;
  const style = (
    vv && (vv.keyboard || vv.offsetTop > 0) ? { top: vv.offsetTop, height: vv.height } : {}
  ) as React.CSSProperties & Record<string, string | number>;
  if (shortBy > 0) style['--sab'] = `max(0px, calc(env(safe-area-inset-bottom) - ${shortBy}px))`;

  return (
    <div className={`mu-app${vv?.keyboard ? ' kb' : ''}`} style={style}>
      {VV_DEBUG && vv && (
        <div className="mu-vv-debug">
          vv {Math.round(vv.height)} @ {Math.round(vv.offsetTop)} · inner {window.innerHeight} · scrollY {Math.round(window.scrollY)} · kb {vv.keyboard ? 'yes' : 'no'} · short {shortBy}
        </div>
      )}
      <div className={`mu-main${drawer ? ' pushed' : ''}`}>
        <Header
          config={config}
          empty={empty}
          testing={testing}
          onMenu={() => setDrawer(true)}
          onNewChat={() => actions.newChat()}
          onSecret={onSecret}
        />

        <div className="mu-scroll" ref={scrollRef} onScroll={checkBottom}>
          <div className="mu-thread" ref={threadRef}>
            {turns.map((turn, ti) => (
              <div
                key={turn[0].id}
                className="mu-turn"
                ref={ti === turns.length - 1 ? lastTurnRef : undefined}
                style={ti === turns.length - 1 ? { minHeight: turnMin } : undefined}
              >
                {turn.map((m) =>
                  m.role === 'user' ? (
                    <div key={m.id} className="mu-user">
                      <div className="mu-bubble">{m.text}</div>
                      {testing && m.debug && <div className="mu-debug">{m.debug}</div>}
                    </div>
                  ) : (
                    <AssistantMessageView
                      key={m.id}
                      msg={m}
                      live={m.id === liveId}
                      config={config}
                      skipToken={skipToken}
                      onOpenImage={setViewer}
                    />
                  ),
                )}
              </div>
            ))}
          </div>
        </div>

        {empty && (
          <div className="mu-suggestions">
            {config.brand.suggestions
              .filter((s) => s.text.trim())
              .map((s, i) => {
                const I = SUGGESTION_ICONS[s.icon] ?? Icon.Bulb;
                return (
                  <button key={i} onClick={() => setDraft(s.text)}>
                    <I size={24} />
                    <span>{s.text}</span>
                  </button>
                );
              })}
          </div>
        )}

        {!empty && !atBottom && (
          <button
            className="mu-glass mu-down"
            onClick={() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })}
            aria-label="Scroll to bottom"
          >
            <Icon.ArrowDown size={20} />
          </button>
        )}

        <div className="mu-bottom" ref={composerRef}>
          {testing && (override.card || override.number !== null) && (
            <div className="mu-armed">
              Armed: {override.card ? cardShort(cardFromId(override.card)!) : ''} {override.number ?? ''}
            </div>
          )}
          <Composer
            value={draft}
            onChange={setDraft}
            placeholder={`Ask ${config.assistantName}`}
            busy={busy}
            onSend={(t) => actions.send(t)}
            onStop={() => actions.skipLive()}
            onPlus={() => setSheet(true)}
            onPreload={config.access.covertPreload ? preload : undefined}
          />
        </div>

        {drawer && <div className="mu-scrim" onClick={() => setDrawer(false)} />}
      </div>

      <Drawer config={config} open={drawer} onClose={() => setDrawer(false)} onNewChat={() => actions.newChat()} />
      <PlusSheet
        open={sheet}
        onClose={() => setSheet(false)}
        onPick={(t) => {
          setDraft(t);
          setSheet(false);
        }}
      />
      {viewer && <ImageViewer image={viewer} mode={config.behaviour.extractionMode} onClose={() => setViewer(null)} />}
      {toast && <div className="mu-toast">{toast}</div>}
    </div>
  );
}
