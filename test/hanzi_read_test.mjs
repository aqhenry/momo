// How well js/hanzi-read.js reads a child's writing. Local test aid, not part of the app.
//
//   node test/hanzi_read_test.mjs            the characters of 告示牌小镇, about 30 s on half the cores
//   node test/hanzi_read_test.mjs 力 刀      only these characters, with every miss listed
//   node test/hanzi_read_test.mjs --all      every character of the table
//
// There is no recorded handwriting of a six-year-old to test with, so the skeletons are bent the way children bend
// them: strokes shift, tilt, grow and shrink on their own, wobble, overshoot, lose their hook; the character is too wide, too
// tall, slanted; strokes run together, break in two, come in another order. Then mistakes are made on purpose: a stroke
// left out, a stroke too many, another character. `level` is how untidy the writing is (1 tidy … 3 very untidy).
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { read, setTable } from '../js/hanzi-read.js';

const table = JSON.parse(readFileSync(new URL('../js/hanzi-strokes.json', import.meta.url)));
setTable(table);

let seed = 7 + (workerData?.k ?? 0) * 101;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const gauss = s => { let v = 0; for (let k = 0; k < 6; k++) v += rnd(); return (v - 3) * 1.414 * s; };
const poly = ch => table[ch].map(s => { const p = []; for (let i = 0; i < s.length; i += 2) p.push({ x: s[i], y: s[i + 1] }); return p; });
const len = p => p.slice(1).reduce((a, q, i) => a + Math.hypot(q.x - p[i].x, q.y - p[i].y), 0);

// points along a stroke, as a finger would leave them, with rounded corners
function dense(p) {
  const out = [];
  for (let i = 1; i < p.length; i++) {
    const n = Math.max(2, Math.round(Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y) / 2));
    for (let k = 0; k < n; k++) out.push({ x: p[i - 1].x + (p[i].x - p[i - 1].x) * k / n, y: p[i - 1].y + (p[i].y - p[i - 1].y) * k / n });
  }
  out.push(p.at(-1));
  return out.map((q, i) => { const a = out[Math.max(0, i - 2)], b = out[Math.min(out.length - 1, i + 2)]; return { x: (a.x + q.x * 2 + b.x) / 4, y: (a.y + q.y * 2 + b.y) / 4 }; });
}

export function child(strokes, level = 1) {
  const s = level;
  const ax = 1 + gauss(0.07 * s), ay = 1 + gauss(0.07 * s), slant = gauss(0.05 * s), size = 0.55 + rnd() * 0.4;
  const ox = gauss(5), oy = gauss(5);
  let out = strokes.map(p0 => {
    let p = dense(p0);
    const L = len(p);
    // a hook left out now and then
    if (rnd() < 0.12 * s && L > 40) p = p.slice(0, Math.ceil(p.length * 0.9));
    const cx = p.reduce((a, q) => a + q.x, 0) / p.length, cy = p.reduce((a, q) => a + q.y, 0) / p.length;
    const k = 1 + gauss(0.09 * s), rot = gauss(0.07 * s), dx = gauss(2.4 * s), dy = gauss(2.4 * s);
    const wob = gauss(1.1 * s), ph = rnd() * 6, wob2 = gauss(1.1 * s);
    return p.map((q, i) => {
      const u = i / p.length;
      const x = (q.x - cx) * k, y = (q.y - cy) * k;
      return { x: cx + x * Math.cos(rot) - y * Math.sin(rot) + dx + wob * Math.sin(ph + u * 5), y: cy + x * Math.sin(rot) + y * Math.cos(rot) + dy + wob2 * Math.cos(ph + u * 5) };
    });
  });
  if (rnd() < 0.10 * s && out.length > 2) {             // two strokes in one go
    const i = Math.floor(rnd() * (out.length - 1));
    out.splice(i, 2, [...out[i], ...out[i + 1]]);
  }
  if (rnd() < 0.06 * s) {                                // one stroke in two pieces
    const i = out.findIndex(p => len(p) > 45);
    if (i >= 0) { const c = Math.floor(out[i].length * (0.4 + rnd() * 0.2)); out.splice(i, 1, out[i].slice(0, c), out[i].slice(c)); }
  }
  if (rnd() < 0.15 * s && out.length > 1) { const i = Math.floor(rnd() * (out.length - 1)); [out[i], out[i + 1]] = [out[i + 1], out[i]]; }
  if (rnd() < 0.06 * s) { const i = Math.floor(rnd() * out.length); out[i] = [...out[i]].reverse(); }
  return out.map(p => p.map(q => ({ x: (q.x * ax + q.y * slant) * size + 25 + ox, y: q.y * ay * size + 25 + oy })));
}

const LESSON = [...new Set('中心五月风雨立正正是工厂门卫门牙开工用力男女本土木耳关心尺子开刀不是不少大山水火日上下午手小东西竹叶王田口目禾')];
const CONFUSE = { 土: '士工', 工: '土', 力: '刀九', 刀: '力', 牙: '开', 开: '井', 木: '本禾术', 本: '木', 日: '目', 目: '日', 王: '玉', 大: '太', 午: '牛', 天: '夫', 少: '小', 小: '少', 田: '由', 厂: '广', 月: '用', 用: '月', 尺: '尸', 子: '了', 不: '下', 正: '止', 立: '六', 门: '问', 关: '天', 心: '必', 中: '口', 五: '王', 上: '土', 下: '不', 水: '木', 王2: '' };

const args = isMainThread ? process.argv.slice(2) : workerData.args;
const only = args.filter(a => !a.startsWith('--'));
const chars = only.length ? only : args.includes('--all') ? Object.keys(table) : LESSON.filter(c => table[c]);
const REP = only.length ? 200 : args.includes('--all') ? 6 : 36;
// the characters are shared out over a few threads (half the cores, so the Mac stays usable)
const threads = isMainThread ? Math.max(1, Math.min(chars.length, Math.floor(availableParallelism() / 2))) : 0;
const mine = isMainThread ? [] : chars.filter((_, i) => i % workerData.of === workerData.k);
const tally = {};
const count = (kind, v, note) => { const t = (tally[kind] ||= { n: 0, right: 0, wrong: 0, unsure: 0, messy: 0, notes: {} }); t.n++; t[v]++; if (note) t.notes[note] = (t.notes[note] || 0) + 1; };
let ms = 0, reads = 0;
const time = (s, c) => { const t = performance.now(); const r = read(s, c); ms += performance.now() - t; reads++; return r; };

for (const c of mine) {
  const full = poly(c);
  for (const level of [1, 2, 3]) for (let k = 0; k < REP; k++) {
    const r = time(child(full, level), c);
    count(`写对了 · 潦草${level}`, r.verdict, r.verdict === 'right' || (level > 1 && r.verdict !== 'wrong') ? '' : `${c}:${r.verdict}/${r.reason}${r.reason === 'other' ? r.like : ''}${r.verdict === 'wrong' ? `(少${r.missing.length}多${r.extra.length})` : ''}`);
  }
  // mistakes, at ordinary untidiness
  for (let k = 0; k < REP; k++) {
    if (full.length > 1) {
      const i = Math.floor(rnd() * full.length);
      const less = full.filter((_, j) => j !== i);
      const r = time(child(less, 1), c);
      count('少一笔', r.verdict, r.verdict === 'right' ? `${c}少第${i + 1}笔` : r.reason === 'missing' ? '' : `(说成 ${r.reason})`);
    }
    // one stroke too many: a horizontal or vertical added inside
    const v = 25 + rnd() * 50, a = 25 + rnd() * 10, b = 65 + rnd() * 10;
    const more = [...full, rnd() < 0.5 ? [{ x: a, y: v }, { x: b, y: v }] : [{ x: v, y: a }, { x: v, y: b }]];
    const r2 = time(child(more, 1), c);
    count('多一笔', r2.verdict, r2.verdict === 'right' ? c : r2.reason === 'extra' ? '' : `(说成 ${r2.reason})`);
    const other = chars[Math.floor(rnd() * chars.length)];
    if (other !== c) { const r3 = time(child(poly(other), 1.5), c); count('写成别的字', r3.verdict, r3.verdict === 'right' ? `${c}←${other}` : ''); }
    for (const o of CONFUSE[c] || '') if (table[o]) { const r4 = time(child(poly(o), 1), c); count('形近字', r4.verdict, r4.verdict === 'right' ? `${c}←${o}` : ''); }
    // a scribble
    const scr = [Array.from({ length: 40 }, (_, q) => ({ x: 50 + 30 * Math.sin(q * 0.9 + k) + gauss(6), y: 50 + 30 * Math.cos(q * 1.3 + k) + gauss(6) }))];
    if (k < REP / 4) count('乱涂', time(scr, c).verdict);
  }
}

if (!isMainThread) parentPort.postMessage({ tally, ms, reads });
else {
await Promise.all(Array.from({ length: threads }, (_, k) => new Promise((ok, bad) => {
  const w = new Worker(new URL(import.meta.url), { workerData: { k, of: threads, args } });
  w.on('error', bad);
  w.on('message', r => {
    ms += r.ms; reads += r.reads;
    for (const [kind, t] of Object.entries(r.tally)) {
      const a = (tally[kind] ||= { n: 0, right: 0, wrong: 0, unsure: 0, messy: 0, notes: {} });
      for (const f of ['n', 'right', 'wrong', 'unsure', 'messy']) a[f] += t[f];
      for (const [note, c] of Object.entries(t.notes)) a.notes[note] = (a.notes[note] || 0) + c;
    }
    ok();
  });
})));
const pct = (a, n) => `${(100 * a / n).toFixed(1)}%`.padStart(6);
console.log(`${chars.length} 个字，每次识别 ${(ms / reads).toFixed(1)} ms`);
for (const [k, t] of Object.entries(tally)) {
  console.log(`${k.padEnd(12)} 判对 ${pct(t.right, t.n)}  判错 ${pct(t.wrong, t.n)}  请他对照 ${pct(t.unsure, t.n)}  看不清 ${pct(t.messy, t.n)}`);
  const top = Object.entries(t.notes).sort((a, b) => b[1] - a[1]).slice(0, only.length ? 20 : 12).map(([a, b]) => `${a}×${b}`);
  if (top.length) console.log(`     ${top.join('  ')}`);
}
}
