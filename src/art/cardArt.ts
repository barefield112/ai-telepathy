/**
 * Built-in reveal art: an original robot mascot in a top hat, on a theatre stage,
 * holding the chosen playing card. The human magician (bald, bearded, no hat) sits in a
 * jail cell at the back of the stage. All 52 images share one composition (1024 × 1024) and only the
 * card face changes. Performers can replace any of them with uploaded images.
 */
import { isRed, type Card, type Rank } from '../engine/cards';
import { suitShape } from './suits';

export const ART_SIZE = 1024;

const CARD_W = 220;
const CARD_H = 300;

// Pip positions as fractions of the pip area (x: 0..1, y: 0..1).
const PIPS: Partial<Record<Rank, [number, number][]>> = {
  '2': [[0.5, 0], [0.5, 1]],
  '3': [[0.5, 0], [0.5, 0.5], [0.5, 1]],
  '4': [[0, 0], [1, 0], [0, 1], [1, 1]],
  '5': [[0, 0], [1, 0], [0.5, 0.5], [0, 1], [1, 1]],
  '6': [[0, 0], [1, 0], [0, 0.5], [1, 0.5], [0, 1], [1, 1]],
  '7': [[0, 0], [1, 0], [0.5, 0.25], [0, 0.5], [1, 0.5], [0, 1], [1, 1]],
  '8': [[0, 0], [1, 0], [0.5, 0.25], [0, 0.5], [1, 0.5], [0.5, 0.75], [0, 1], [1, 1]],
  '9': [[0, 0], [1, 0], [0, 1 / 3], [1, 1 / 3], [0.5, 0.5], [0, 2 / 3], [1, 2 / 3], [0, 1], [1, 1]],
  '10': [[0, 0], [1, 0], [0.5, 1 / 6], [0, 1 / 3], [1, 1 / 3], [0, 2 / 3], [1, 2 / 3], [0.5, 5 / 6], [0, 1], [1, 1]],
};

const SERIF = "Georgia, 'Times New Roman', serif";

/** The card face, drawn in its own 220 × 300 box. */
export function cardFace(card: Card): string {
  const ink = isRed(card.suit) ? '#d0142c' : '#16161d';
  const idxSize = card.rank === '10' ? 40 : 46;
  const index = (flip: boolean) => `
    <g ${flip ? `transform="rotate(180 ${CARD_W / 2} ${CARD_H / 2})"` : ''}>
      <text x="26" y="52" font-family="${SERIF}" font-weight="700" font-size="${idxSize}" text-anchor="middle" fill="${ink}" ${card.rank === '10' ? 'letter-spacing="-3"' : ''}>${card.rank}</text>
      ${suitShape(card.suit, 26, 78, 28, ink)}
    </g>`;

  let centre = '';
  const pips = PIPS[card.rank];
  if (card.rank === 'A') {
    centre = suitShape(card.suit, CARD_W / 2, CARD_H / 2, 120, ink);
  } else if (pips) {
    const x0 = 66, x1 = 154, y0 = 58, y1 = 242;
    centre = pips
      .map(([fx, fy]) => suitShape(card.suit, x0 + fx * (x1 - x0), y0 + fy * (y1 - y0), pips.length > 8 ? 34 : 40, ink, fy > 0.5))
      .join('');
  } else {
    centre = `
      <rect x="50" y="44" width="120" height="212" rx="10" fill="${isRed(card.suit) ? '#fff1ec' : '#eef1f7'}" stroke="${ink}" stroke-width="3"/>
      <rect x="58" y="52" width="104" height="196" rx="7" fill="none" stroke="#d9a520" stroke-width="2.5"/>
      <text x="110" y="168" font-family="${SERIF}" font-weight="700" font-size="104" text-anchor="middle" fill="${ink}">${card.rank}</text>
      ${suitShape(card.suit, 110, 214, 44, ink)}
      ${crown(110, 86, card.rank)}`;
  }

  return `
    <rect width="${CARD_W}" height="${CARD_H}" rx="18" fill="#fffdf8"/>
    <rect x="1.5" y="1.5" width="${CARD_W - 3}" height="${CARD_H - 3}" rx="16.5" fill="none" stroke="#c9c2b4" stroke-width="3"/>
    ${centre}
    ${index(false)}
    ${index(true)}`;
}

function crown(x: number, y: number, rank: Rank): string {
  if (rank === 'J') {
    return `<path d="M${x - 26} ${y + 14} Q${x} ${y - 22} ${x + 26} ${y + 14} Z" fill="#e2b33c" stroke="#9c7414" stroke-width="2"/>`;
  }
  const tall = rank === 'K' ? 1 : 0.75;
  return `<path d="M${x - 30} ${y + 16} L${x - 30} ${y - 10 * tall} L${x - 15} ${y + 2} L${x} ${y - 20 * tall} L${x + 15} ${y + 2} L${x + 30} ${y - 10 * tall} L${x + 30} ${y + 16} Z" fill="#e2b33c" stroke="#9c7414" stroke-width="2" stroke-linejoin="round"/>`;
}

function sparkle(x: number, y: number, r: number, opacity = 1): string {
  return `<path d="M${x} ${y - r} C${x + r * 0.12} ${y - r * 0.12} ${x + r * 0.12} ${y - r * 0.12} ${x + r} ${y} C${x + r * 0.12} ${y + r * 0.12} ${x + r * 0.12} ${y + r * 0.12} ${x} ${y + r} C${x - r * 0.12} ${y + r * 0.12} ${x - r * 0.12} ${y + r * 0.12} ${x - r} ${y} C${x - r * 0.12} ${y - r * 0.12} ${x - r * 0.12} ${y - r * 0.12} ${x} ${y - r} Z" fill="#ffe08a" opacity="${opacity}"/>`;
}

function curtain(mirror: boolean): string {
  const t = mirror ? `transform="translate(${ART_SIZE} 0) scale(-1 1)"` : '';
  return `<g ${t}>
    <path d="M124 0 C114 220 96 420 90 600 C86 720 98 860 126 1024 L196 1024 C150 860 140 720 146 600 C150 420 170 220 186 0 Z" fill="url(#curtainShadow)"/>
    <path d="M0 0 L124 0 C114 220 96 420 90 600 C86 720 98 860 126 1024 L0 1024 Z" fill="url(#drape)"/>
    <path d="M30 0 C28 200 22 420 20 600 C18 760 26 900 34 1024" fill="none" stroke="#ff8a9a" stroke-width="5" opacity="0.18"/>
    <path d="M70 0 C66 220 58 420 54 600 C52 760 62 900 76 1024" fill="none" stroke="#ff8a9a" stroke-width="4" opacity="0.14"/>
    <path d="M104 0 C98 220 84 420 80 600 C78 740 88 880 108 1024" fill="none" stroke="#ff8a9a" stroke-width="3" opacity="0.12"/>
    <path d="M124 0 C114 220 96 420 90 600 C86 720 98 860 126 1024" fill="none" stroke="#3d0610" stroke-width="6" opacity="0.6"/>
    <path d="M0 610 Q50 628 96 600" fill="none" stroke="url(#gold)" stroke-width="9" stroke-linecap="round"/>
    <path d="M0 610 Q50 628 96 600" fill="none" stroke="#fff3c4" stroke-width="2" opacity="0.5" stroke-dasharray="4 7"/>
    <circle cx="96" cy="602" r="9" fill="url(#gold)"/>
    <path d="M90 608 Q96 640 86 676 L106 676 Q98 640 102 608 Z" fill="url(#gold)"/>
    <path d="M86 676 L106 676 L104 684 L88 684 Z" fill="#a87b1c"/>
  </g>`;
}

const DEFS = `
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#22134a"/><stop offset="0.7" stop-color="#140b2e"/><stop offset="1" stop-color="#0c0720"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#ffd98a" stop-opacity="0.42"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="drape" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#5c0913"/><stop offset="0.12" stop-color="#a8162a"/><stop offset="0.24" stop-color="#6d0b18"/>
      <stop offset="0.38" stop-color="#b71c31"/><stop offset="0.52" stop-color="#730c1a"/><stop offset="0.68" stop-color="#c22238"/>
      <stop offset="0.84" stop-color="#7c0e1d"/><stop offset="1" stop-color="#a5172b"/>
    </linearGradient>
    <linearGradient id="valance" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#7d0c1b"/><stop offset="1" stop-color="#b31a2f"/>
    </linearGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4a2814"/><stop offset="1" stop-color="#7a4522"/>
    </linearGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff6d8" stop-opacity="0.02"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0.16"/>
    </linearGradient>
    <radialGradient id="spot" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#fff2c4" stop-opacity="0.55"/><stop offset="1" stop-color="#fff2c4" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f7f9fc"/><stop offset="1" stop-color="#b4c1d4"/>
    </linearGradient>
    <linearGradient id="limb" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#dbe3ee"/><stop offset="1" stop-color="#a9b7cb"/>
    </linearGradient>
    <linearGradient id="hat" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#121218"/><stop offset="0.35" stop-color="#2c2c38"/><stop offset="1" stop-color="#0c0c11"/>
    </linearGradient>
    <linearGradient id="bars" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#6b7180"/><stop offset="0.5" stop-color="#c3c8d2"/><stop offset="1" stop-color="#5d6371"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffe9a3"/><stop offset="0.45" stop-color="#e0ac3a"/><stop offset="1" stop-color="#8f6416"/>
    </linearGradient>
    <linearGradient id="curtainShadow" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity="0.45"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="vignette" cx="0.5" cy="0.46" r="0.72">
      <stop offset="0.62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.5"/>
    </radialGradient>
    <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#fff4d6" stop-opacity="0.28"/><stop offset="1" stop-color="#fff4d6" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="apron" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3a1c0c"/><stop offset="1" stop-color="#140904"/>
    </linearGradient>
    <linearGradient id="cellWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2d2a42"/><stop offset="1" stop-color="#1c1a2a"/>
    </linearGradient>
    <linearGradient id="cellLight" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ffe3a8" stop-opacity="0.16"/><stop offset="0.6" stop-color="#ffe3a8" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="rail" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#d7dbe3"/><stop offset="0.5" stop-color="#8c929f"/><stop offset="1" stop-color="#4f5462"/>
    </linearGradient>
    <linearGradient id="padlock" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f3cf6a"/><stop offset="0.55" stop-color="#c3952f"/><stop offset="1" stop-color="#7d5a14"/>
    </linearGradient>
    <radialGradient id="skin" cx="0.38" cy="0.3" r="0.8">
      <stop offset="0" stop-color="#f9d6ba"/><stop offset="0.65" stop-color="#efbd9a"/><stop offset="1" stop-color="#d99a76"/>
    </radialGradient>
    <linearGradient id="blazer" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2b2b37"/><stop offset="1" stop-color="#0c0c12"/>
    </linearGradient>
    <radialGradient id="cardGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#ffe7a1" stop-opacity="0.55"/><stop offset="1" stop-color="#ffe7a1" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="cardGloss" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0.55"/><stop offset="0.35" stop-color="#fff" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.06"/>
    </linearGradient>
    <linearGradient id="rimLight" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0.7" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0.55"/>
    </linearGradient>
    <filter id="glowBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10"/></filter>
    <filter id="cardShadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="6" dy="10" stdDeviation="9" flood-color="#000" flood-opacity="0.45"/></filter>
  </defs>`;

function stage(): string {
  const planks = Array.from({ length: 15 }, (_, i) => {
    const xb = -200 + i * 102;
    const xt = 512 + (xb - 512) * 0.42;
    return `<line x1="${xt}" y1="748" x2="${xb}" y2="1024" stroke="#2e170a" stroke-width="3" opacity="0.55"/>`;
  }).join('');
  const stars = [
    [210, 170, 5], [320, 250, 3], [700, 160, 4], [820, 260, 3], [600, 120, 3], [420, 140, 4], [880, 380, 3], [160, 360, 3],
  ]
    .map(([x, y, r]) => sparkle(x, y, r * 2.4, 0.5))
    .join('');
  const panels = Array.from({ length: 9 }, (_, i) => `<rect x="${130 + i * 86}" y="90" width="2" height="652" fill="#000" opacity="0.18"/>`).join('');
  return `
    <rect width="1024" height="1024" fill="url(#wall)"/>
    ${panels}
    ${stars}
    <ellipse cx="560" cy="470" rx="400" ry="330" fill="url(#glow)"/>
    <ellipse cx="520" cy="150" rx="220" ry="120" fill="url(#halo)"/>
    <rect x="0" y="742" width="1024" height="282" fill="url(#floor)"/>
    ${planks}
    <rect x="0" y="740" width="1024" height="8" fill="#2a1408" opacity="0.6"/>
    <rect x="0" y="748" width="1024" height="26" fill="#000" opacity="0.18"/>
    <polygon points="500,0 620,0 860,930 260,930" fill="url(#beam)"/>
    <ellipse cx="560" cy="905" rx="320" ry="70" fill="url(#spot)"/>
    <rect x="0" y="986" width="1024" height="10" fill="url(#gold)"/>
    <rect x="0" y="996" width="1024" height="28" fill="url(#apron)"/>`;
}

function frame(): string {
  const scallops = Array.from({ length: 9 }, (_, i) => {
    const x = i * 128;
    return `<path d="M${x} 84 Q${x + 64} 150 ${x + 128} 84 Z" fill="url(#valance)"/>
            <path d="M${x} 84 Q${x + 64} 150 ${x + 128} 84" fill="none" stroke="url(#gold)" stroke-width="6"/>
            <circle cx="${x}" cy="88" r="7" fill="url(#gold)"/>
            <path d="M${x - 5} 92 L${x + 5} 92 L${x + 3} 112 L${x - 3} 112 Z" fill="url(#gold)"/>`;
  }).join('');
  return `
    ${curtain(false)}
    ${curtain(true)}
    <rect x="0" y="0" width="1024" height="86" fill="url(#valance)"/>
    ${scallops}
    <rect x="0" y="0" width="1024" height="20" fill="#5a0812"/>
    <rect x="0" y="20" width="1024" height="4" fill="url(#gold)" opacity="0.8"/>
    <rect x="0" y="86" width="1024" height="10" fill="#000" opacity="0.12"/>`;
}

/**
 * The human magician: fully bald, short reddish beard, big grin, black blazer over an
 * open-collar white shirt. Drawn around (0, 0) = the middle of the cell floor, in units
 * where the cell is 214 tall; jailCell() scales him to fit.
 */
function magician(): string {
  const skinShade = '#e0a582';
  const beard = '#b06a3b';
  const suit = '#15151c';
  return `
    <!-- bench, legs, shoes -->
    <rect x="-46" y="-70" width="92" height="14" rx="4" fill="#5a4636"/>
    <rect x="-30" y="-60" width="22" height="36" rx="8" fill="#1a1a22"/>
    <rect x="8" y="-60" width="22" height="36" rx="8" fill="#1a1a22"/>
    <ellipse cx="-22" cy="-22" rx="16" ry="7" fill="#0b0b0f"/>
    <ellipse cx="22" cy="-22" rx="16" ry="7" fill="#0b0b0f"/>
    <!-- blazer and open-collar shirt -->
    <path d="M-36 -62 L-33 -108 Q0 -120 33 -108 L36 -62 Z" fill="url(#blazer)"/>
    <path d="M-13 -112 L0 -74 L13 -112 Z" fill="#f6f6f8"/>
    <path d="M-13 -113 L-21 -104 L-7 -99 Z" fill="#ffffff"/>
    <path d="M13 -113 L21 -104 L7 -99 Z" fill="#ffffff"/>
    <path d="M-14 -110 L-5 -76" stroke="#0a0a10" stroke-width="2.5"/>
    <path d="M14 -110 L5 -76" stroke="#0a0a10" stroke-width="2.5"/>
    <circle cx="0" cy="-92" r="1.3" fill="#c9c9d2"/>
    <circle cx="0" cy="-82" r="1.3" fill="#c9c9d2"/>
    <!-- arms resting on the knees, watch on the left wrist -->
    <path d="M-31 -104 Q-47 -84 -26 -64" stroke="${suit}" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M31 -104 Q47 -84 26 -64" stroke="${suit}" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M-35 -100 Q-46 -84 -30 -68" stroke="#4a4a5c" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.7"/>
    <rect x="-31" y="-70" width="10" height="5" rx="2" fill="#2a2a2a" stroke="#c9a24a" stroke-width="1"/>
    <circle cx="-25" cy="-61" r="7" fill="url(#skin)"/>
    <circle cx="25" cy="-61" r="7" fill="url(#skin)"/>
    <!-- neck -->
    <rect x="-8" y="-124" width="16" height="14" fill="${skinShade}"/>
    <rect x="-8" y="-116" width="16" height="5" fill="#000" opacity="0.15"/>
    <!-- head: fully bald -->
    <ellipse cx="-26" cy="-140" rx="5" ry="8" fill="${skinShade}"/>
    <ellipse cx="26" cy="-140" rx="5" ry="8" fill="${skinShade}"/>
    <ellipse cx="0" cy="-143" rx="26" ry="31" fill="url(#skin)"/>
    <ellipse cx="-9" cy="-165" rx="10" ry="5" fill="#fff" opacity="0.5" transform="rotate(-18 -9 -165)"/>
    <ellipse cx="-15" cy="-133" rx="5" ry="3" fill="#ec8f86" opacity="0.35"/>
    <ellipse cx="15" cy="-133" rx="5" ry="3" fill="#ec8f86" opacity="0.35"/>
    <!-- short reddish beard along the jaw and chin, moustache -->
    <path d="M-25 -142 Q-26 -118 0 -112 Q26 -118 25 -142 Q21 -128 12 -126 Q0 -123 -12 -126 Q-21 -128 -25 -142 Z" fill="${beard}" opacity="0.92"/>
    <path d="M-25 -142 Q-26 -118 0 -112 Q26 -118 25 -142" fill="none" stroke="#8d5029" stroke-width="1.5" opacity="0.6"/>
    <path d="M-10 -131 Q0 -135 10 -131" stroke="${beard}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <!-- big grin -->
    <path d="M-9 -129 Q0 -119 9 -129 Z" fill="#ffffff" stroke="#8a4a2a" stroke-width="1.2" stroke-linejoin="round"/>
    <!-- eyes, brows, nose -->
    <ellipse cx="-9" cy="-145" rx="2.8" ry="2.4" fill="#3f6f6c"/>
    <ellipse cx="9" cy="-145" rx="2.8" ry="2.4" fill="#3f6f6c"/>
    <circle cx="-8.3" cy="-145.7" r="0.9" fill="#fff"/>
    <circle cx="9.7" cy="-145.7" r="0.9" fill="#fff"/>
    <path d="M-14 -151 Q-9 -154 -4 -151" stroke="#a0683f" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M4 -151 Q9 -154 14 -151" stroke="#a0683f" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M-3.5 -136 Q0 -133.5 3.5 -136" stroke="${skinShade}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
}

/** The magician's cell at the back of the stage, right of the robot. */
function jailCell(): string {
  const x = 700, y = 500, w = 220, h = 300;
  const scale = (h / 214) * 0.98;
  const cx = x + w / 2;
  // Six evenly spaced, slim bars: two of them run across his face.
  const barX = Array.from({ length: 6 }, (_, i) => x + 14 + i * ((w - 28) / 5));
  const bars = barX
    .map(
      (bx) => `<rect x="${bx - 3}" y="${y + 14}" width="6" height="${h - 28}" rx="3" fill="url(#bars)"/>
               <rect x="${bx - 1.6}" y="${y + 14}" width="1.4" height="${h - 28}" fill="#fff" opacity="0.35"/>`,
    )
    .join('');
  const barShadows = barX.map((bx) => `<rect x="${bx + 5}" y="${y + 20}" width="6" height="${h - 80}" rx="3" fill="#000" opacity="0.28"/>`).join('');
  const bricks = Array.from({ length: 9 }, (_, r) => {
    const by = y + 22 + r * 26;
    const off = r % 2 ? 0 : 22;
    const joints = Array.from({ length: 5 }, (_, c) => `<rect x="${x + off + c * 44}" y="${by}" width="1.5" height="26" fill="#000" opacity="0.18"/>`).join('');
    return `<rect x="${x}" y="${by}" width="${w}" height="1.5" fill="#000" opacity="0.2"/>${joints}`;
  }).join('');
  const rivets = (ry: number) => barX.map((bx) => `<circle cx="${bx}" cy="${ry}" r="2.6" fill="#e9ecf2" opacity="0.8"/>`).join('');
  const lx = x + 22, ly = y + h / 2 - 22; // on the left, clear of the curtain tie-back
  return `
    <ellipse cx="${cx}" cy="${y + h + 8}" rx="${w * 0.62}" ry="18" fill="#000" opacity="0.4" filter="url(#soft)"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="url(#cellWall)"/>
    ${bricks}
    <rect x="${x}" y="${y + h - 56}" width="${w}" height="56" fill="#2f2c3c"/>
    <rect x="${x}" y="${y + h - 56}" width="${w}" height="6" fill="#000" opacity="0.25"/>
    ${barShadows}
    <g transform="translate(${cx} ${y + h}) scale(${scale.toFixed(3)})">${magician()}</g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="url(#cellLight)"/>
    ${bars}
    <rect x="${x}" y="${y}" width="${w}" height="16" rx="7" fill="url(#rail)"/>
    <rect x="${x}" y="${y + h - 16}" width="${w}" height="16" rx="7" fill="url(#rail)"/>
    ${rivets(y + 8)}
    ${rivets(y + h - 8)}
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="none" stroke="#000" stroke-opacity="0.35" stroke-width="2"/>
    <!-- padlock -->
    <path d="M${lx + 8} ${ly} V${ly - 12} Q${lx + 18} ${ly - 28} ${lx + 28} ${ly - 12} V${ly}" fill="none" stroke="url(#rail)" stroke-width="5.5"/>
    <rect x="${lx}" y="${ly}" width="36" height="44" rx="8" fill="url(#padlock)" stroke="#6b4c10" stroke-width="2"/>
    <rect x="${lx + 4}" y="${ly + 4}" width="8" height="30" rx="4" fill="#fff" opacity="0.28"/>
    <circle cx="${lx + 18}" cy="${ly + 18}" r="5" fill="#3b2c08"/>
    <path d="M${lx + 16} ${ly + 21} L${lx + 20} ${ly + 21} L${lx + 21} ${ly + 32} L${lx + 15} ${ly + 32} Z" fill="#3b2c08"/>`;
}

function robot(card: Card): string {
  return `
    <ellipse cx="560" cy="925" rx="150" ry="22" fill="#000" opacity="0.45" filter="url(#soft)"/>
    <!-- legs -->
    <rect x="490" y="760" width="44" height="150" rx="20" fill="url(#limb)"/>
    <rect x="586" y="760" width="44" height="150" rx="20" fill="url(#limb)"/>
    <circle cx="512" cy="836" r="17" fill="#7d8ba3"/>
    <circle cx="608" cy="836" r="17" fill="#7d8ba3"/>
    <path d="M478 930 Q478 896 512 896 Q556 896 560 930 Z" fill="#3e4c6b"/>
    <path d="M582 930 Q586 896 618 896 Q652 896 652 930 Z" fill="#3e4c6b"/>
    <!-- right arm: hand on hip -->
    <path d="M660 612 Q730 640 724 700 Q718 742 668 742" fill="none" stroke="url(#limb)" stroke-width="40" stroke-linecap="round"/>
    <circle cx="666" cy="740" r="26" fill="#dfe6ef" stroke="#a9b7cb" stroke-width="3"/>
    <!-- body -->
    <rect x="455" y="566" width="212" height="220" rx="54" fill="url(#metal)"/>
    <rect x="455" y="566" width="212" height="220" rx="54" fill="url(#rimLight)"/>
    <ellipse cx="561" cy="578" rx="80" ry="14" fill="#5c6c8e" opacity="0.3"/>
    <path d="M478 600 Q470 640 478 700" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity="0.55" fill="none"/>
    <rect x="497" y="608" width="128" height="86" rx="20" fill="#121a2e"/>
    <ellipse cx="561" cy="644" rx="34" ry="28" fill="#ff5b7a" opacity="0.5" filter="url(#glowBlur)"/>
    <path d="M538 636 C538 624 554 620 561 632 C568 620 584 624 584 636 C584 652 561 666 561 666 C561 666 538 652 538 636 Z" fill="#ff5b7a"/>
    <ellipse cx="550" cy="633" rx="5" ry="3.5" fill="#fff" opacity="0.6"/>
    <circle cx="520" cy="728" r="10" fill="#4cc9f0"/>
    <circle cx="561" cy="728" r="10" fill="#ffd166"/>
    <circle cx="602" cy="728" r="10" fill="#ef476f"/>
    <rect x="455" y="766" width="212" height="20" rx="10" fill="#8f9db4"/>
    <!-- neck & head -->
    <rect x="534" y="538" width="54" height="36" rx="10" fill="#8f9db4"/>
    <circle cx="447" cy="456" r="20" fill="#5c6c8e"/>
    <circle cx="673" cy="456" r="20" fill="#5c6c8e"/>
    <rect x="450" y="368" width="220" height="178" rx="62" fill="url(#metal)"/>
    <rect x="450" y="368" width="220" height="178" rx="62" fill="url(#rimLight)"/>
    <rect x="474" y="396" width="172" height="122" rx="46" fill="#0f1729"/>
    <rect x="474" y="396" width="172" height="122" rx="46" fill="none" stroke="#000" stroke-opacity="0.35" stroke-width="4"/>
    <g opacity="0.75" filter="url(#glowBlur)">
      <path d="M500 458 Q520 434 540 458" fill="none" stroke="#5ef2ff" stroke-width="16" stroke-linecap="round"/>
      <path d="M580 458 Q600 434 620 458" fill="none" stroke="#5ef2ff" stroke-width="16" stroke-linecap="round"/>
      <path d="M534 486 Q560 506 586 486" fill="none" stroke="#5ef2ff" stroke-width="12" stroke-linecap="round"/>
    </g>
    <path d="M492 410 Q520 400 556 404" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity="0.12" fill="none"/>
    <path d="M500 458 Q520 434 540 458" fill="none" stroke="#5ef2ff" stroke-width="11" stroke-linecap="round"/>
    <path d="M580 458 Q600 434 620 458" fill="none" stroke="#5ef2ff" stroke-width="11" stroke-linecap="round"/>
    <path d="M534 486 Q560 506 586 486" fill="none" stroke="#5ef2ff" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="500" cy="484" rx="12" ry="7" fill="#ff7aa2" opacity="0.55"/>
    <ellipse cx="620" cy="484" rx="12" ry="7" fill="#ff7aa2" opacity="0.55"/>
    <!-- top hat -->
    <g transform="rotate(-9 560 372)">
      <path d="M492 372 L500 236 Q560 224 620 236 L628 372 Z" fill="url(#hat)"/>
      <rect x="494" y="326" width="132" height="30" fill="#c8102e"/>
      <ellipse cx="560" cy="374" rx="126" ry="20" fill="#16161d"/>
    <path d="M440 376 Q560 398 680 376" stroke="#fff" stroke-width="2" opacity="0.15" fill="none"/>
      <ellipse cx="560" cy="369" rx="110" ry="12" fill="#26262f"/>
      <path d="M512 250 L516 318" stroke="#fff" stroke-opacity="0.18" stroke-width="10" stroke-linecap="round"/>
    </g>
    <!-- left arm: raised, holding the card -->
    <path d="M462 612 Q400 610 392 560 Q388 528 384 504" fill="none" stroke="url(#limb)" stroke-width="40" stroke-linecap="round"/>
    <ellipse cx="342" cy="346" rx="190" ry="210" fill="url(#cardGlow)"/>
    <g transform="translate(232 196) rotate(-11 110 150)" filter="url(#cardShadow)">
      ${cardFace(card)}
      <rect width="${CARD_W}" height="${CARD_H}" rx="18" fill="url(#cardGloss)"/>
    </g>
    <circle cx="380" cy="494" r="30" fill="#dfe6ef" stroke="#a9b7cb" stroke-width="3"/>
    <ellipse cx="370" cy="484" rx="10" ry="7" fill="#fff" opacity="0.7"/>
    <rect x="352" y="458" width="22" height="40" rx="11" fill="#dfe6ef" stroke="#a9b7cb" stroke-width="3" transform="rotate(-25 363 478)"/>
    ${sparkle(206, 222, 22)}
    ${sparkle(470, 238, 16)}
    ${sparkle(196, 470, 13)}
    ${sparkle(452, 318, 9, 0.8)}`;
}

/** Specks of dust floating in the spotlight beam. */
function dust(): string {
  const specks = [
    [540, 170, 2.2], [575, 240, 1.6], [500, 300, 2], [610, 330, 1.4], [470, 420, 1.8], [650, 460, 2.4],
    [560, 560, 1.5], [430, 610, 2], [700, 640, 1.6], [520, 690, 2.2], [380, 760, 1.6], [740, 800, 2],
  ];
  return specks.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff6dc" opacity="0.55"/>`).join('');
}

export function cardArtSvg(card: Card): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ART_SIZE}" height="${ART_SIZE}" viewBox="0 0 ${ART_SIZE} ${ART_SIZE}">
    ${DEFS}
    ${stage()}
    ${jailCell()}
    ${frame()}
    <g transform="translate(-40 0)">${robot(card)}</g>
    ${dust()}
    <rect width="1024" height="1024" fill="url(#vignette)"/>
  </svg>`;
}

const cache = new Map<string, string>();

export function svgDataUrl(svg: string): string {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/\s+/g, ' '));
}

export function cardArtUrl(card: Card): string {
  const key = card.rank + card.suit;
  let url = cache.get(key);
  if (!url) {
    url = svgDataUrl(cardArtSvg(card));
    cache.set(key, url);
  }
  return url;
}
