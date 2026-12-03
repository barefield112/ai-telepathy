/**
 * Built-in reveal art: an original robot mascot in a top hat, on a theatre stage,
 * holding the chosen playing card. The human magician sits in a little jail cell
 * in the background. All 52 images share one composition (1024 × 1024) and only the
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
    <path d="M0 0 L124 0 C114 220 96 420 90 600 C86 720 98 860 126 1024 L0 1024 Z" fill="url(#drape)"/>
    <path d="M124 0 C114 220 96 420 90 600 C86 720 98 860 126 1024" fill="none" stroke="#3d0610" stroke-width="6" opacity="0.6"/>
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
  return `
    <rect width="1024" height="1024" fill="url(#wall)"/>
    ${stars}
    <ellipse cx="560" cy="470" rx="400" ry="330" fill="url(#glow)"/>
    <rect x="0" y="742" width="1024" height="282" fill="url(#floor)"/>
    ${planks}
    <rect x="0" y="740" width="1024" height="8" fill="#2a1408" opacity="0.6"/>
    <polygon points="500,0 620,0 860,930 260,930" fill="url(#beam)"/>
    <ellipse cx="560" cy="905" rx="320" ry="70" fill="url(#spot)"/>`;
}

function frame(): string {
  const scallops = Array.from({ length: 9 }, (_, i) => {
    const x = i * 128;
    return `<path d="M${x} 84 Q${x + 64} 150 ${x + 128} 84 Z" fill="url(#valance)"/>
            <path d="M${x} 84 Q${x + 64} 150 ${x + 128} 84" fill="none" stroke="#e3b13d" stroke-width="5"/>`;
  }).join('');
  return `
    ${curtain(false)}
    ${curtain(true)}
    <rect x="0" y="0" width="1024" height="86" fill="url(#valance)"/>
    ${scallops}
    <rect x="0" y="0" width="1024" height="20" fill="#5a0812"/>`;
}

/** The human magician, sitting in a small cell at the back of the stage. */
function jailCell(): string {
  const x = 738, y = 548, w = 160, h = 214;
  const bars = Array.from({ length: 7 }, (_, i) => {
    const bx = x + 12 + i * ((w - 24) / 6);
    return `<rect x="${bx - 4}" y="${y + 10}" width="8" height="${h - 20}" rx="4" fill="url(#bars)"/>`;
  }).join('');
  const cx = x + w / 2;
  return `
    <ellipse cx="${cx}" cy="${y + h + 6}" rx="${w * 0.62}" ry="14" fill="#000" opacity="0.35" filter="url(#soft)"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#232233"/>
    <rect x="${x}" y="${y + h - 40}" width="${w}" height="40" fill="#2f2c3c"/>
    <rect x="${cx - 46}" y="${y + h - 70}" width="92" height="14" rx="4" fill="#5a4636"/>
    <!-- magician -->
    <g>
      <rect x="${cx - 30}" y="${y + h - 60}" width="22" height="36" rx="8" fill="#1a1a22"/>
      <rect x="${cx + 8}" y="${y + h - 60}" width="22" height="36" rx="8" fill="#1a1a22"/>
      <ellipse cx="${cx - 22}" cy="${y + h - 22}" rx="16" ry="7" fill="#0b0b0f"/>
      <ellipse cx="${cx + 22}" cy="${y + h - 22}" rx="16" ry="7" fill="#0b0b0f"/>
      <path d="M${cx - 34} ${y + h - 62} L${cx - 30} ${y + 112} Q${cx} ${y + 100} ${cx + 30} ${y + 112} L${cx + 34} ${y + h - 62} Z" fill="#1b1b25"/>
      <path d="M${cx - 10} ${y + 110} L${cx} ${y + 140} L${cx + 10} ${y + 110} Z" fill="#f4f4f4"/>
      <path d="M${cx - 9} ${y + 112} L${cx} ${y + 117} L${cx + 9} ${y + 112} L${cx + 9} ${y + 122} L${cx} ${y + 117} L${cx - 9} ${y + 122} Z" fill="#c8102e"/>
      <path d="M${cx - 30} ${y + 118} Q${cx - 46} ${y + 140} ${cx - 26} ${y + h - 64}" stroke="#1b1b25" stroke-width="13" fill="none" stroke-linecap="round"/>
      <path d="M${cx + 30} ${y + 118} Q${cx + 46} ${y + 140} ${cx + 26} ${y + h - 64}" stroke="#1b1b25" stroke-width="13" fill="none" stroke-linecap="round"/>
      <circle cx="${cx - 25}" cy="${y + h - 62}" r="7" fill="#f0c3a0"/>
      <circle cx="${cx + 25}" cy="${y + h - 62}" r="7" fill="#f0c3a0"/>
      <circle cx="${cx}" cy="${y + 86}" r="24" fill="#f0c3a0"/>
      <path d="M${cx - 15} ${y + 81} L${cx - 5} ${y + 76}" stroke="#4a3426" stroke-width="3" stroke-linecap="round"/>
      <path d="M${cx + 15} ${y + 81} L${cx + 5} ${y + 76}" stroke="#4a3426" stroke-width="3" stroke-linecap="round"/>
      <circle cx="${cx - 8}" cy="${y + 88}" r="2.6" fill="#2b1d14"/>
      <circle cx="${cx + 8}" cy="${y + 88}" r="2.6" fill="#2b1d14"/>
      <path d="M${cx - 8} ${y + 101} Q${cx} ${y + 95} ${cx + 8} ${y + 101}" stroke="#7a3d2a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <rect x="${cx - 30}" y="${y + 62}" width="60" height="7" rx="3" fill="#0e0e13"/>
      <rect x="${cx - 19}" y="${y + 26}" width="38" height="40" rx="3" fill="#15151c"/>
      <rect x="${cx - 19}" y="${y + 52}" width="38" height="8" fill="#c8102e"/>
    </g>
    ${bars}
    <rect x="${x}" y="${y}" width="${w}" height="14" rx="6" fill="url(#bars)"/>
    <rect x="${x}" y="${y + h - 14}" width="${w}" height="14" rx="6" fill="url(#bars)"/>
    <rect x="${x}" y="${y + h / 2 - 5}" width="${w}" height="10" rx="5" fill="url(#bars)"/>
    <rect x="${x + w - 40}" y="${y + h / 2 - 16}" width="26" height="32" rx="5" fill="#b8902c" stroke="#7a5d14" stroke-width="2"/>
    <circle cx="${x + w - 27}" cy="${y + h / 2 - 2}" r="4" fill="#3b2c08"/>`;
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
    <rect x="497" y="608" width="128" height="86" rx="20" fill="#121a2e"/>
    <path d="M538 636 C538 624 554 620 561 632 C568 620 584 624 584 636 C584 652 561 666 561 666 C561 666 538 652 538 636 Z" fill="#ff5b7a"/>
    <circle cx="520" cy="728" r="10" fill="#4cc9f0"/>
    <circle cx="561" cy="728" r="10" fill="#ffd166"/>
    <circle cx="602" cy="728" r="10" fill="#ef476f"/>
    <rect x="455" y="766" width="212" height="20" rx="10" fill="#8f9db4"/>
    <!-- neck & head -->
    <rect x="534" y="538" width="54" height="36" rx="10" fill="#8f9db4"/>
    <circle cx="447" cy="456" r="20" fill="#5c6c8e"/>
    <circle cx="673" cy="456" r="20" fill="#5c6c8e"/>
    <rect x="450" y="368" width="220" height="178" rx="62" fill="url(#metal)"/>
    <rect x="474" y="396" width="172" height="122" rx="46" fill="#0f1729"/>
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
      <ellipse cx="560" cy="369" rx="110" ry="12" fill="#26262f"/>
      <path d="M512 250 L516 318" stroke="#fff" stroke-opacity="0.18" stroke-width="10" stroke-linecap="round"/>
    </g>
    <!-- left arm: raised, holding the card -->
    <path d="M462 612 Q400 610 392 560 Q388 528 384 504" fill="none" stroke="url(#limb)" stroke-width="40" stroke-linecap="round"/>
    <g transform="translate(232 196) rotate(-11 110 150)" filter="url(#cardShadow)">
      ${cardFace(card)}
    </g>
    <circle cx="380" cy="494" r="30" fill="#dfe6ef" stroke="#a9b7cb" stroke-width="3"/>
    <rect x="352" y="458" width="22" height="40" rx="11" fill="#dfe6ef" stroke="#a9b7cb" stroke-width="3" transform="rotate(-25 363 478)"/>
    ${sparkle(206, 222, 22)}
    ${sparkle(470, 238, 16)}
    ${sparkle(196, 470, 13)}
    ${sparkle(452, 318, 9, 0.8)}`;
}

export function cardArtSvg(card: Card): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ART_SIZE}" height="${ART_SIZE}" viewBox="0 0 ${ART_SIZE} ${ART_SIZE}">
    ${DEFS}
    ${stage()}
    ${jailCell()}
    ${frame()}
    ${robot(card)}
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
