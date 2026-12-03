/**
 * Built-in demo pair for the extraction ending: a still life with an orange
 * (full) and the identical scene without it (empty). Real performances should use
 * photos of the actual object the performer produces.
 */
import { svgDataUrl } from './cardArt';

const SIZE = 1024;

function scene(withObject: boolean): string {
  // Deterministic peel texture
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const dimples = Array.from({ length: 220 }, () => {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 160;
    const x = 512 + Math.cos(a) * r;
    const y = 560 + Math.sin(a) * r;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.5 + rand() * 2.2).toFixed(1)}" fill="#8a3a00" opacity="${(0.08 + rand() * 0.1).toFixed(2)}"/>`;
  }).join('');
  const grain = Array.from({ length: 16 }, (_, i) => {
    const y = 640 + i * 26 + (i % 3) * 5;
    return `<path d="M0 ${y} C 260 ${y - 8}, 520 ${y + 10}, 1024 ${y - 4}" stroke="#5c3416" stroke-width="${1 + (i % 3)}" opacity="0.25" fill="none"/>`;
  }).join('');

  const orange = withObject
    ? `
    <ellipse cx="540" cy="728" rx="180" ry="30" fill="#2a1608" opacity="0.55" filter="url(#blur)"/>
    <circle cx="512" cy="560" r="170" fill="url(#peel)"/>
    ${dimples}
    <ellipse cx="452" cy="480" rx="60" ry="38" fill="#fff" opacity="0.28" transform="rotate(-30 452 480)" filter="url(#blur2)"/>
    <path d="M500 394 l12 -6 l12 6 l-4 10 l-16 0 Z" fill="#3f5a1e"/>
    <path d="M516 392 C 560 330, 640 330, 680 352 C 640 392, 570 408, 516 392 Z" fill="url(#leaf)"/>
    <path d="M520 390 C 570 370, 620 360, 670 354" stroke="#2f4a12" stroke-width="3" fill="none" opacity="0.6"/>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f3e7d3"/><stop offset="1" stop-color="#d4bf9d"/>
    </linearGradient>
    <linearGradient id="table" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#a86d3d"/><stop offset="1" stop-color="#6e3f1d"/>
    </linearGradient>
    <radialGradient id="peel" cx="0.38" cy="0.32" r="0.75">
      <stop offset="0" stop-color="#ffc25a"/><stop offset="0.45" stop-color="#fb9a1e"/><stop offset="0.85" stop-color="#e26f08"/><stop offset="1" stop-color="#b85404"/>
    </radialGradient>
    <linearGradient id="leaf" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#4f7d24"/><stop offset="1" stop-color="#8bbd3f"/>
    </linearGradient>
    <linearGradient id="light" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0.35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <filter id="blur" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="14"/></filter>
    <filter id="blur2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>
  </defs>
  <rect width="${SIZE}" height="${SIZE}" fill="url(#wall)"/>
  <polygon points="0,0 420,0 900,640 300,640" fill="url(#light)"/>
  <rect x="0" y="610" width="${SIZE}" height="${SIZE - 610}" fill="url(#table)"/>
  <rect x="0" y="606" width="${SIZE}" height="10" fill="#c48a57" opacity="0.8"/>
  ${grain}
  ${orange}
</svg>`;
}

let cached: { full: string; empty: string } | null = null;

export function demoPairUrls(): { full: string; empty: string } {
  if (!cached) cached = { full: svgDataUrl(scene(true)), empty: svgDataUrl(scene(false)) };
  return cached;
}

export const DEMO_SIZE = SIZE;
