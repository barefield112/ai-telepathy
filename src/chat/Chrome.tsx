/** Header, side drawer and the "+" sheet. */
import { useRef } from 'react';
import { useLongPress } from '../shared/useLongPress';
import type { AppConfig } from '../domain/models';
import { Icon } from './icons';

function useTripleTap(onTriple: (() => void) | undefined) {
  const taps = useRef<number[]>([]);
  if (!onTriple) return {};
  return {
    onClick() {
      const now = Date.now();
      taps.current = [...taps.current.filter((t) => now - t < 700), now];
      if (taps.current.length >= 3) {
        taps.current = [];
        onTriple();
      }
    },
  };
}

export function Header({
  config,
  empty,
  testing,
  onMenu,
  onNewChat,
  onSecret,
}: {
  config: AppConfig;
  empty: boolean;
  testing: boolean;
  onMenu(): void;
  onNewChat(): void;
  onSecret(): void;
}) {
  const g = config.access.gesture;
  const menuPress = useLongPress(g === 'longpress-menu' ? onSecret : undefined, 1000);
  const morePress = useLongPress(g === 'longpress-more' ? onSecret : undefined, 1000);
  const triple = useTripleTap(g === 'triple-tap-header' ? onSecret : undefined);

  return (
    <header className="mu-header">
      <button className="mu-glass mu-round" onClick={onMenu} aria-label="Menu" {...menuPress}>
        <Icon.Menu size={24} />
      </button>
      {empty && (
        <button className="mu-glass mu-upgrade">
          <Icon.Sparkle size={19} />
          <span>{config.brand.pillLabel}</span>
        </button>
      )}
      <div className="mu-header-space" {...triple}>
        {testing && <span className="mu-testing-badge">TEST</span>}
      </div>
      {empty ? (
        <button className="mu-glass mu-round" aria-label="Temporary chat" {...morePress}>
          <Icon.TempChat size={24} />
        </button>
      ) : (
        <div className="mu-glass mu-pill-group">
          <button onClick={onNewChat} aria-label="New chat">
            <Icon.Compose size={22} />
          </button>
          <button aria-label="More" {...morePress}>
            <Icon.More size={22} />
          </button>
        </div>
      )}
    </header>
  );
}

export function Drawer({
  config,
  open,
  onClose,
  onNewChat,
}: {
  config: AppConfig;
  open: boolean;
  onClose(): void;
  onNewChat(): void;
}) {
  const name = config.brand.userName.trim() || 'Guest';
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <aside className={`mu-drawer${open ? ' open' : ''}`} aria-hidden={!open}>
      <div className="mu-drawer-top">
        <div className="mu-search">
          <Icon.Search size={19} />
          <span>Search</span>
        </div>
        <button
          className="mu-icon-btn"
          onClick={() => {
            onNewChat();
            onClose();
          }}
          aria-label="New chat"
        >
          <Icon.Compose size={22} />
        </button>
      </div>
      <nav className="mu-drawer-nav">
        <button
          onClick={() => {
            onNewChat();
            onClose();
          }}
        >
          <img className="mu-drawer-logo" src="icons/mark.png" alt="" width={22} height={22} />
          <span>{config.assistantName}</span>
        </button>
        <button onClick={onClose}>
          <Icon.Image size={22} />
          <span>Images</span>
        </button>
        <button onClick={onClose}>
          <Icon.Library size={22} />
          <span>Library</span>
        </button>
      </nav>
      <div className="mu-drawer-heading">Chats</div>
      <div className="mu-drawer-list">
        {config.brand.pastChats.filter(Boolean).map((c, i) => (
          <button key={i} onClick={onClose}>
            {c}
          </button>
        ))}
      </div>
      <div className="mu-profile">
        <span className="mu-avatar">{initials}</span>
        <span>{name}</span>
      </div>
    </aside>
  );
}

export function PlusSheet({ open, onClose, onPick }: { open: boolean; onClose(): void; onPick(prefill: string): void }) {
  return (
    <div className={`mu-sheet-wrap${open ? ' open' : ''}`} onClick={onClose}>
      <div className="mu-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="mu-sheet-grab" />
        <div className="mu-sheet-tiles">
          <button onClick={onClose}>
            <Icon.Camera size={26} />
            <span>Camera</span>
          </button>
          <button onClick={onClose}>
            <Icon.Image size={26} />
            <span>Photos</span>
          </button>
          <button onClick={onClose}>
            <Icon.File size={26} />
            <span>Files</span>
          </button>
        </div>
        <div className="mu-sheet-list">
          <button onClick={() => onPick('Create an image of ')}>
            <Icon.Image size={22} />
            <span>
              Create image<small>Visualize anything</small>
            </span>
          </button>
          <button onClick={onClose}>
            <Icon.Brain size={22} />
            <span>
              Think longer<small>Better answers for hard questions</small>
            </span>
          </button>
          <button onClick={onClose}>
            <Icon.Telescope size={22} />
            <span>
              Deep research<small>Get a detailed report</small>
            </span>
          </button>
          <button onClick={onClose}>
            <Icon.Globe size={22} />
            <span>
              Web search<small>Find real-time news and info</small>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
