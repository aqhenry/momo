// Growth mode (level `rewardPolicy: "growth"`, 2026-12-14) — the default for new adventures.
// No hearts and no failing: a wrong answer cracks that question's block; once he puts the question right himself,
// the cracks turn to gold (like kintsugi), so a repaired block shines brighter than a plain one. Every answer is
// saved, so leaving a stage and coming back continues it (restarting for a "perfect" run is not a thing).
import { h } from './ui.js';
import { blockURL } from './blocks.js';

// crack lines on a 16×16 block face, one more per wrong try (up to three)
const CRACKS = ['M3 0L5 3L4 6L7 8L6 11L9 13L8 16', 'M16 4L12 6L13 8L10 9L7 8', 'M0 11L3 10L4 13L6 11'];

export function veinSVG(level = 1, gold = false, seed = 0) {
  const paths = CRACKS.slice(0, Math.max(1, Math.min(3, level)));
  const flip = seed % 2 ? ' transform="matrix(-1 0 0 1 16 0)"' : '';
  const lines = gold
    ? paths.map(d => `<path d="${d}" stroke="#7a4d00" stroke-width="1.9"/><path d="${d}" stroke="#ffd23f" stroke-width="1.15"/><path d="${d}" stroke="#fff7c2" stroke-width=".4"/>`)
    : paths.map(d => `<path d="${d}" stroke="#141414" stroke-width="1.15"/>`);
  return `<svg class="vein${gold ? ' gold' : ''}" viewBox="0 0 16 16" fill="none" stroke-linejoin="miter" stroke-linecap="square"><g${flip}>${lines.join('')}</g></svg>`;
}

// state: 'stone' (right first time), 'crack' (wrong, not put right yet) or 'gold' (put right himself)
export function brickEl(state, level = 1, seed = 0, tex = 'stone') {
  const el = h(`div.gblock.${state}`, { style: { backgroundImage: `url(${blockURL(tex)})` } });
  if (state !== 'stone') el.insertAdjacentHTML('beforeend', veinSVG(level, state === 'gold', seed));
  return el;
}
