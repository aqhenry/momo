// His own handwriting (听写, js/items/write.js): drawing it, and keeping the latest checks on this iPad so the parent page
// can show them (听写本) and the reader in js/hanzi-read.js can be tuned on real writing. Never uploaded.
import { h } from './ui.js';

const KEY = 'momo.writing', KEEP = 240;      // checks kept; one is about 1 KB

// strokes in a 0..100 box, y down; each is a list of {x, y}
export function drawInk(g, strokes, size, { color = '#23272e', width = 0.052 } = {}) {
  const k = size / 100, w = size * width;
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = w;
  g.strokeStyle = g.fillStyle = color;
  for (const s of strokes) {
    if (!s.length) continue;
    g.beginPath();
    if (s.length < 3) {
      g.arc(s[0].x * k, s[0].y * k, w / 2, 0, 7);
      g.fill();
      if (s.length < 2) continue;
      g.beginPath();
    }
    // through the middle of neighbouring points: a smooth line, however fast he wrote
    g.moveTo(s[0].x * k, s[0].y * k);
    for (let i = 1; i < s.length - 1; i++) g.quadraticCurveTo(s[i].x * k, s[i].y * k, (s[i].x + s[i + 1].x) / 2 * k, (s[i].y + s[i + 1].y) / 2 * k);
    g.lineTo(s.at(-1).x * k, s.at(-1).y * k);
    g.stroke();
  }
}

export function inkEl(strokes, px, options) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const c = h('canvas.ink', { width: px * dpr, height: px * dpr, style: { width: `${px}px`, height: `${px}px` } });
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  drawInk(g, strokes, px, { width: 0.065, ...options });
  return c;
}

// a stroke as "x,y x,y …" with only the points that matter (within half a unit)
function thin(p) {
  if (p.length < 3) return p;
  const a = p[0], b = p.at(-1), L = Math.hypot(b.x - a.x, b.y - a.y);
  let far = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = L < 1e-6 ? Math.hypot(p[i].x - a.x, p[i].y - a.y) : Math.abs((b.x - a.x) * (a.y - p[i].y) - (a.x - p[i].x) * (b.y - a.y)) / L;
    if (d > far) { far = d; at = i; }
  }
  return far < 0.5 ? [a, b] : [...thin(p.slice(0, at + 1)).slice(0, -1), ...thin(p.slice(at))];
}
export const pack = strokes => strokes.map(s => thin(s).map(p => `${Math.round(p.x * 10) / 10},${Math.round(p.y * 10) / 10}`).join(' '));
export const unpack = list => list.map(s => s.split(' ').map(q => { const [x, y] = q.split(',').map(Number); return { x, y }; }));

export function writings() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
}
// one press of ✓: { w: word, at, q: level/stage, cells: [{ c: character, v: verdict, r: reason, s: strokes }] }
export function logWriting(entry) {
  const list = [...writings(), { at: Date.now(), ...entry }].slice(-KEEP);
  // storage full: keep fewer, never disturb the game's own save
  for (let n = list.length; n > 0; n = Math.floor(n / 2)) {
    try { localStorage.setItem(KEY, JSON.stringify(list.slice(-n))); return; } catch (e) { /* try with fewer */ }
  }
}
export const clearWritings = () => localStorage.removeItem(KEY);

// the words as he last wrote them right, for the signs on the reward screen (from the log, so a stage he left and
// came back to has all of its words): [[strokes of the first character, strokes of the second, …], …]
export function signsOf(words) {
  const log = writings().reverse();
  return words.map(w => [...w].map(ch => {
    const cell = log.filter(e => e.w === w).flatMap(e => e.cells).find(c => c.c === ch && (c.v === 'right' || c.v === 'self'));
    return cell && unpack(cell.s);
  })).filter(cells => cells.every(Boolean));
}
