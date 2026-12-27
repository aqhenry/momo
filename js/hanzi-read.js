// Reading a child's finger-written character for 听写 (js/items/write.js). The word is known, so the question is not
// "which of 6000 characters is this?" but "is this the character he was asked for, and if not, what is wrong?".
//
// Structure matching instead of a neural net: every character is a skeleton of strokes (js/hanzi-strokes.json, made by
// tools/hanzi_build.py). His strokes are paired with the skeleton's strokes, in any order, allowing two strokes written
// in one go (连笔) and one stroke written in two pieces. What is left over names the mistake: a skeleton stroke without
// ink = 少了一笔, ink without a skeleton stroke = 多了一笔. The same is done for the look-alikes in the table, so 刀 for
// 力 or 士 for 土 is noticed, and two relations a teacher looks at are checked: does a stroke stick out where it must
// (力, 牛, 天/夫) and which horizontal is the longer one (土/士).
//
// read(strokes, char) → { verdict, reason, … }
//   'right'   it is the character
//   'wrong'   reason: 'missing' | 'extra' | 'other' (then `like` is the character it looks like) | 'shape'
//   'unsure'  could be either: the page shows the model next to his writing and lets him compare, never marks it wrong
//   'messy'   not readable (a scribble): write it again, not a mistake
// No DOM here: test/hanzi_read_test.mjs runs it in node.

const N = 20;                        // points a stroke is resampled to
let table = null, loading = null;
export const setTable = t => { table = prepare(t); };
export function loadHanzi() {
  return (loading ||= fetch('js/hanzi-strokes.json').then(r => r.json()).then(setTable).catch(e => { loading = null; throw e; }));
}
export const skeleton = ch => table.get(ch).poly;      // its strokes, in the 0..100 box read() fits his writing onto (`fit`)

// ---------- geometry ----------
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const pathLen = p => { let s = 0; for (let i = 1; i < p.length; i++) s += dist(p[i - 1], p[i]); return s; };
function resample(p, n = N) {
  const total = pathLen(p);
  if (p.length < 2 || total < 1e-6) return Array.from({ length: n }, () => ({ x: p[0].x, y: p[0].y }));
  const out = [{ x: p[0].x, y: p[0].y }], step = total / (n - 1);
  let acc = 0, want = step;
  for (let i = 1; i < p.length; i++) {
    const d = dist(p[i - 1], p[i]);
    while (d > 0 && acc + d >= want - 1e-9 && out.length < n) {
      const t = (want - acc) / d;
      out.push({ x: p[i - 1].x + (p[i].x - p[i - 1].x) * t, y: p[i - 1].y + (p[i].y - p[i - 1].y) * t });
      want += step;
    }
    acc += d;
  }
  while (out.length < n) out.push({ ...p.at(-1) });
  return out;
}
const boxOf = pts => pts.reduce((b, p) => ({ x0: Math.min(b.x0, p.x), y0: Math.min(b.y0, p.y), x1: Math.max(b.x1, p.x), y1: Math.max(b.y1, p.y) }),
  { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });

// a stroke ready for comparing: resampled points, centre, points around the centre, length, chord
function shape(pts) {
  const p = pts.length === N ? pts : resample(pts);
  let cx = 0, cy = 0;
  for (const q of p) { cx += q.x; cy += q.y; }
  cx /= N; cy /= N;
  const dx = p[N - 1].x - p[0].x, dy = p[N - 1].y - p[0].y;
  return { p, cx, cy, len: pathLen(p), dx, dy, chord: Math.hypot(dx, dy) };
}

// How different two strokes are, in box units (0 = same, about 5 = a child's normal wobble, 20 = another stroke).
function strokeCost(u, t) {
  const ox = u.cx - t.cx, oy = u.cy - t.cy;
  let f = 0, r = 0;
  for (let k = 0; k < N; k++) {
    const tx = t.p[k].x + ox, ty = t.p[k].y + oy;
    f += Math.hypot(u.p[k].x - tx, u.p[k].y - ty);
    r += Math.hypot(u.p[N - 1 - k].x - tx, u.p[N - 1 - k].y - ty);
  }
  f /= N; r = r / N + 2.5;                               // written backwards: the same ink, slightly less likely
  let c = 0.5 * Math.hypot(ox, oy) + Math.min(f, r);
  // short strokes (点, 短撇) have little shape: compare their direction too
  if (u.chord > 3 && t.chord > 3) {
    const cos = (u.dx * t.dx + u.dy * t.dy) / (u.chord * t.chord);
    c += 5 * (1 - Math.abs(cos)) * Math.min(1, t.chord / 25);
    if (cos < 0 && r < f) c += 0;                        // (direction already paid for above)
  }
  return c;
}

// ---------- the skeleton table ----------
function prepare(raw) {
  const m = new Map();
  for (const [ch, strokes] of Object.entries(raw)) {
    const poly = strokes.map(s => { const p = []; for (let i = 0; i < s.length; i += 2) p.push({ x: s[i], y: s[i + 1] }); return p; });
    const box = boxOf(poly.flat());
    const s = poly.map(p => shape(resample(p)));
    // two (three) following strokes written in one go
    const joins = [];
    for (let i = 0; i + 1 < poly.length; i++) {
      joins.push({ from: i, n: 2, s: shape(resample([...poly[i], ...poly[i + 1]])) });
      if (i + 2 < poly.length) joins.push({ from: i, n: 3, s: shape(resample([...poly[i], ...poly[i + 1], ...poly[i + 2]])) });
    }
    m.set(ch, { ch, poly, box, s, joins, n: s.length, rel: null });
  }
  return m;
}

// ---------- pairing his strokes with a skeleton ----------
const LIMIT = 27;                                        // pairs worse than this are never considered
const missCost = len => 9 + Math.min(16, len * 0.22);    // a skeleton stroke he did not write
const extraCost = len => (len < 5 ? 3 : 9 + Math.min(16, len * 0.22));   // ink that belongs to nothing (tiny = a stray touch)

function pair(us, tpl, split) {
  const n = tpl.n, m = us.length, full = (1 << n) - 1;
  const single = us.map(u => tpl.s.map(t => strokeCost(u, t)));
  const joined = us.map(u => tpl.joins.map(j => strokeCost(u, j.s) + 1.5 * j.n));
  const merged = split.map(sp => (sp ? tpl.s.map(t => strokeCost(sp, t) + 4) : null));
  const memo = new Map();
  // best way to explain his strokes j.. when the skeleton strokes in `mask` are already used
  const go = (j, mask) => {
    if (j === m) {
      let c = 0;
      for (let i = 0; i < n; i++) if (!(mask >> i & 1)) c += missCost(tpl.s[i].len);
      return { c, way: null };
    }
    const key = j * 65536 + mask;
    const seen = memo.get(key);
    if (seen) return seen;
    let best = { c: Infinity };
    const take = (c, nj, nmask, step) => {
      if (c >= best.c) return;
      const rest = go(nj, nmask);
      if (c + rest.c < best.c) best = { c: c + rest.c, step, way: rest };
    };
    for (let i = 0; i < n; i++) {
      if (mask >> i & 1) continue;
      if (single[j][i] < LIMIT) take(single[j][i], j + 1, mask | 1 << i, { u: [j], t: [i], c: single[j][i] });
      if (merged[j] && merged[j][i] < LIMIT) take(merged[j][i], j + 2, mask | 1 << i, { u: [j, j + 1], t: [i], c: merged[j][i] });
    }
    if (m <= n) tpl.joins.forEach((jn, k) => {
      const bits = ((1 << jn.n) - 1) << jn.from;
      if (!(mask & bits) && joined[j][k] < LIMIT) take(joined[j][k], j + 1, mask | bits, { u: [j], t: Array.from({ length: jn.n }, (_, q) => jn.from + q), c: joined[j][k] });
    });
    take(extraCost(us[j].len), j + 1, mask, { u: [j], t: [], c: 0 });
    memo.set(key, best);
    return best;
  };
  let node = go(0, 0);
  const total = node.c, pairs = [], extra = [];
  let used = 0;
  for (; node && node.step; node = node.way) {
    if (node.step.t.length) { pairs.push(node.step); node.step.t.forEach(i => { used |= 1 << i; }); } else extra.push(node.step.u[0]);
  }
  const missing = [];
  for (let i = 0; i < n; i++) if (!((used & full) >> i & 1)) missing.push(i);
  return { total, pairs, extra, missing };
}

// a rough cost without joins (for choosing which look-alikes deserve the full comparison)
function rough(us, tpl) {
  const left = new Set(tpl.s.keys());
  let c = 0;
  const cand = [];
  us.forEach((u, j) => tpl.s.forEach((t, i) => { const v = strokeCost(u, t); if (v < LIMIT) cand.push([v, j, i]); }));
  cand.sort((a, b) => a[0] - b[0]);
  const doneU = new Set();
  for (const [v, j, i] of cand) if (!doneU.has(j) && left.has(i)) { doneU.add(j); left.delete(i); c += v; }
  us.forEach((u, j) => { if (!doneU.has(j)) c += extraCost(u.len); });
  left.forEach(i => { c += missCost(tpl.s[i].len); });
  return c / Math.max(us.length, tpl.n);
}

// ---------- laying his writing over the skeleton ----------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const move = (strokes, f) => strokes.map(s => s.map(p => ({ x: p.x * f.sx + f.tx, y: p.y * f.sy + f.ty })));
function boxFit(ub, tb, even) {
  const uw = Math.max(ub.x1 - ub.x0, 1), uh = Math.max(ub.y1 - ub.y0, 1), tw = tb.x1 - tb.x0, th = tb.y1 - tb.y0;
  const s = Math.max(tw, th) / Math.max(uw, uh);
  // a child's character may be too wide or too tall, within reason
  const sx = even ? s : clamp(tw / uw, s / 1.7, s * 1.7), sy = even ? s : clamp(th / uh, s / 1.7, s * 1.7);
  return { sx, sy, tx: (tb.x0 + tb.x1) / 2 - sx * (ub.x0 + ub.x1) / 2, ty: (tb.y0 + tb.y1) / 2 - sy * (ub.y0 + ub.y1) / 2 };
}
// least squares over the strokes that are paired one to one: refits size and place without the missing / extra ones
function refit(raw, tpl, pairs, f0) {
  const P = [];
  for (const { u, t } of pairs) {
    if (u.length > 1 || t.length > 1) continue;
    const a = raw[u[0]], b = tpl.s[t[0]];
    const back = a.p.reduce((s, q, k) => s + dist({ x: q.x * f0.sx + f0.tx, y: q.y * f0.sy + f0.ty }, b.p[k]) - dist({ x: q.x * f0.sx + f0.tx, y: q.y * f0.sy + f0.ty }, b.p[N - 1 - k]), 0) > 0;
    for (let k = 0; k < N; k += 3) P.push([a.p[k], b.p[back ? N - 1 - k : k]]);
  }
  if (P.length < 10) return null;
  const fit = axis => {
    let mu = 0, mt = 0;
    for (const [a, b] of P) { mu += a[axis]; mt += b[axis]; }
    mu /= P.length; mt /= P.length;
    let num = 0, den = 0;
    for (const [a, b] of P) { num += (a[axis] - mu) * (b[axis] - mt); den += (a[axis] - mu) ** 2; }
    return { num, den, mu, mt };
  };
  const X = fit('x'), Y = fit('y');
  const s = (X.num + Y.num) / Math.max(X.den + Y.den, 1e-6);
  if (!(s > 0)) return null;
  const sx = clamp(X.den > 1 ? X.num / X.den : s, s / 1.6, s * 1.6), sy = clamp(Y.den > 1 ? Y.num / Y.den : s, s / 1.6, s * 1.6);
  return { sx, sy, tx: X.mt - sx * X.mu, ty: Y.mt - sy * Y.mu };
}

function compare(raw, ub, tpl, deep) {
  let best = null;
  const n = Math.max(raw.length, tpl.n);
  const attempt = f => {
    const us = move(raw.map(r => r.p), f).map(shape);
    if (!deep) { const c = rough(us, tpl); if (!best || c < best.cost) best = { cost: c, f }; return null; }
    // one stroke in two pieces: only when the second piece starts where the first one ends
    const split = us.map((_, j) => (j + 1 < us.length && dist(us[j].p[N - 1], us[j + 1].p[0]) < 9
      ? shape(resample([...us[j].p, ...us[j + 1].p])) : null));
    const r = pair(us, tpl, split);
    r.cost = r.total / n; r.f = f; r.us = us;
    if (!best || r.cost < best.cost) best = r;
    return r;
  };
  for (const even of [false, true]) {
    let r = attempt(boxFit(ub, tpl.box, even));
    for (let k = 0; deep && k < 2 && r; k++) {
      const f = refit(raw, tpl, r.pairs, r.f);
      if (!f) break;
      const before = r.cost;
      r = attempt(f);
      if (r.cost > before - 0.05) break;
    }
  }
  return best;
}

// ---------- is there really ink? ----------
// Pairing decides what each stroke is; this looks only at the ink, whatever way it was cut into strokes.
// seen[i]: how much of skeleton stroke i has his ink close by, running the same way. fits: how much of his ink lies on
// the skeleton at all.
function dirs(p) {
  return p.map((_, k) => { const a = p[Math.max(0, k - 1)], b = p[Math.min(p.length - 1, k + 1)]; const L = dist(a, b) || 1; return { x: (b.x - a.x) / L, y: (b.y - a.y) / L }; });
}
function ink(us, tpl, near) {
  const U = us.flatMap(u => { const d = dirs(u.p); return u.p.map((p, k) => ({ p, d: d[k], len: u.len })); });
  const T = tpl.s.flatMap((t, i) => { const d = dirs(t.p); return t.p.map((p, k) => ({ p, d: d[k], i, len: t.len })); });
  const close = (a, b) => dist(a.p, b.p) < near && (Math.min(a.len, b.len) < 16 || Math.abs(a.d.x * b.d.x + a.d.y * b.d.y) > 0.6);
  const seen = tpl.s.map(() => 0);
  for (const t of T) if (U.some(u => close(t, u))) seen[t.i] += 1 / N;
  let on = 0, all = 0;
  for (const u of U) { all += u.len; if (T.some(t => close(t, u))) on += u.len; }
  const want = tpl.s.reduce((a, t) => a + t.len, 0);
  return { seen, fits: on / Math.max(all, 1e-6), amount: all / N / want };
}

// A stroke said to be two skeleton strokes in one go: cut it where that works best (leaving out the link between them)
// and see whether both halves are really there. Returns the skeleton strokes that are not.
function uncovered(u, ts) {
  if (ts.length > 2) return ts.length === 3 ? [...new Set([...uncovered(u, ts.slice(0, 2)), ...uncovered(u, ts.slice(1))])] : [];
  const p = resample(u.p, 30), [a, b] = ts;
  let best = { v: Infinity };
  for (let i = 2; i < 28; i++) for (let j = i; j < Math.min(28, i + 14); j++) {
    const A = shape(resample(p.slice(0, i))), B = shape(resample(p.slice(j)));
    const ca = strokeCost(A, a.s), cb = strokeCost(B, b.s);
    if (ca + cb < best.v) best = { v: ca + cb, ca, cb, A, B };
  }
  const bad = (c, m, t) => c > 18 || Math.hypot(m.cx - t.s.cx, m.cy - t.s.cy) > 14 || m.len < t.s.len * 0.38;
  return [bad(best.ca, best.A, a) && a.i, bad(best.cb, best.B, b) && b.i].filter(v => v !== false);
}

// ---------- what a teacher looks at: sticking out, and which horizontal is longer ----------
function cross(a, b) {          // where polyline b passes through polyline a: length of b before and after it
  let run = 0;
  for (let i = 1; i < b.length; i++) {
    const p = b[i - 1], q = b[i], L = dist(p, q);
    for (let k = 1; k < a.length; k++) {
      const r = a[k - 1], s = a[k];
      const d = (q.x - p.x) * (s.y - r.y) - (q.y - p.y) * (s.x - r.x);
      if (Math.abs(d) < 1e-9) continue;
      const t = ((r.x - p.x) * (s.y - r.y) - (r.y - p.y) * (s.x - r.x)) / d;
      const w = ((r.x - p.x) * (q.y - p.y) - (r.y - p.y) * (q.x - p.x)) / d;
      if (t >= 0 && t <= 1 && w >= 0 && w <= 1) return { before: run + t * L, after: pathLen(b) - run - t * L };
    }
    run += L;
  }
  return null;
}
const flat = s => s.chord > 12 && Math.abs(s.dy) < Math.abs(s.dx) * 0.4 && s.len < s.chord * 1.12;
const isTop = s => s.p[0].y <= s.p[N - 1].y;           // written downwards
// how far stroke b sticks out above stroke a (0 = starts at it or below)
function above(a, b) {
  const pts = isTop(b) ? b.p : [...b.p].reverse();
  const c = cross(a.p, pts);
  return c ? c.before : 0;
}
function relations(tpl) {
  if (tpl.rel) return tpl.rel;
  const rel = [];
  tpl.s.forEach((a, i) => tpl.s.forEach((b, j) => {
    if (i === j) return;
    // b runs down through (or starts at) a, whose upper edge is roughly horizontal
    if (Math.abs(b.dy) > 25 && Math.abs(b.dy) > Math.abs(b.dx) * 0.7 && a.len > 22) {
      const out = above(a, b);
      const top = isTop(b) ? b.p[0] : b.p[N - 1];
      const near = Math.min(...a.p.map(q => dist(q, top)));
      if (out > 9) rel.push({ kind: 'out', a: i, b: j, v: out });
      else if (near < 7 && out < 4) rel.push({ kind: 'in', a: i, b: j, v: out });
    }
    if (i < j && flat(a) && flat(b)) {
      const q = a.chord / b.chord;
      if (q > 1.35 || q < 1 / 1.35) rel.push({ kind: 'long', a: i, b: j, v: q });
    }
  }));
  return (tpl.rel = rel);
}
// relations of the skeleton that his writing clearly breaks
function broken(tpl, r) {
  const mine = [];
  for (const { u, t } of r.pairs) if (u.length === 1 && t.length === 1) mine[t[0]] = r.us[u[0]];
  return relations(tpl).filter(({ kind, a, b, v }) => {
    const A = mine[a], B = mine[b];
    if (!A || !B) return false;
    if (kind === 'long') { const q = A.chord / Math.max(B.chord, 1); return v > 1 ? q < 0.85 : q > 1 / 0.85; }
    const out = above(A, B);
    return kind === 'out' ? out < 1.2 : out > 13;
  });
}

// ---------- hooks ----------
// Does the stroke end in a small turn (钩 / 提)? Works on the points as written, not the resampled ones.
function hooked(p, unit) {
  const L = pathLen(p);
  if (p.length < 3 || L < 1e-6) return false;
  // direction of the body: the part between 45% and 70% of the way
  const at = f => { let run = 0; for (let i = 1; i < p.length; i++) { const d = dist(p[i - 1], p[i]); if (run + d >= f * L) { const t = (f * L - run) / (d || 1); return { x: p[i - 1].x + (p[i].x - p[i - 1].x) * t, y: p[i - 1].y + (p[i].y - p[i - 1].y) * t }; } run += d; } return p.at(-1); };
  const end = p.at(-1);
  for (let f = 0.97; f > 0.6; f -= 0.03) {
    const q = at(f), b = at(f - 0.16), dx = q.x - b.x, dy = q.y - b.y, ex = end.x - q.x, ey = end.y - q.y;
    const e = Math.hypot(ex, ey), d = Math.hypot(dx, dy) || 1;
    if (e >= unit * 0.025 && (dx * ex + dy * ey) / (d * e) < 0.55) return true;
  }
  return false;
}
function noHook(tpl, pairs, clean, size) {
  tpl.hooks ||= tpl.poly.map(p => p.length > 2 && hooked(p, 100) && dist(p.at(-1), p.at(-2)) < pathLen(p) * 0.3);
  return pairs.filter(({ u, t }) => u.length === 1 && t.length === 1 && tpl.hooks[t[0]] && !hooked(clean[u[0]], size)).map(({ t }) => t[0]);
}

// ---------- the verdict ----------
// thresholds on the average cost per stroke, chosen with test/hanzi_read_test.mjs
const GOOD = 11, POOR = 14.5;

export function read(strokes, want) {
  const tpl = table?.get(want);
  let clean = strokes.filter(s => s.length).map(s => s.map(p => ({ x: p.x, y: p.y })));
  if (!tpl || !clean.length) return { verdict: clean.length ? 'unsure' : 'messy', reason: 'empty' };
  const b0 = boxOf(clean.flat()), size = Math.max(b0.x1 - b0.x0, b0.y1 - b0.y0, 1);
  // stray touches: a speck next to real strokes, when there are more marks than the character has strokes
  if (clean.length > tpl.n) {
    const specks = clean.filter(s => pathLen(s) < size * 0.035);
    if (specks.length && clean.length - specks.length >= 1) {
      const drop = new Set(specks.slice(0, clean.length - tpl.n));
      clean = clean.filter(s => !drop.has(s));
    }
  }
  const raw = clean.map(s => shape(resample(s)));
  const ub = boxOf(clean.flat());
  if (raw.length > 15) return { verdict: 'messy', reason: 'many' };

  const mine = compare(raw, ub, tpl, true);
  // look-alikes: a quick look at the whole table, a full comparison for the closest ones
  const near = [];
  for (const t of table.values()) {
    if (t.ch === want || Math.abs(t.n - raw.length) > 2) continue;
    near.push([compare(raw, ub, t, false).cost, t]);
  }
  near.sort((a, b) => a[0] - b[0]);
  let like = null;
  for (const [, t] of near.slice(0, 8)) {
    const r = compare(raw, ub, t, true);
    r.cost += broken(t, r).length * 1.5;
    // a look-alike has to be written stroke by stroke: explaining him away with joined-up strokes is too easy
    const whole = !r.missing.length && !r.extra.length && r.pairs.every(p => p.t.length === 1);
    if (!like || r.cost < like.cost) like = { ch: t.ch, cost: r.cost, whole };
  }
  const bad = broken(tpl, mine);
  const { seen, fits, amount } = ink(mine.us, tpl, 10);
  // strokes said to be written in one go must both be there (门 without its dot is not 点 + 竖 joined up) …
  const missing = new Set(mine.missing);
  for (const { u, t } of mine.pairs) if (u.length === 1 && t.length > 1) uncovered(mine.us[u[0]], t.map(i => ({ i, s: tpl.s[i] }))).forEach(k => missing.add(k));
  // … and a stroke without a partner is not missing when its ink is there (written together with another stroke)
  // (looked at more closely, or the parallel lines of 耳 and 目 would vouch for each other)
  const tight = mine.missing.length || missing.size ? ink(mine.us, tpl, 6.5).seen : seen;
  for (const k of mine.missing) if (tight[k] > 0.8 && raw.length < tpl.n) missing.delete(k);
  // ink without a partner is not one stroke too many when it fills a gap: a stroke in two pieces, another stroke between
  const extra = mine.extra.filter(j => {
    const less = ink(mine.us.filter((_, k) => k !== j), tpl, 10).seen;
    return !(Math.min(...seen) > 0.75 && less.some((v, i) => v < seen[i] - 0.25));
  });
  const cost = mine.cost + bad.length * 1.5;
  const inked = mine.pairs.reduce((a, p) => a + p.c, 0) / Math.max(1, mine.pairs.length);   // fit of the strokes he did write
  const lead = like ? cost - like.cost : -Infinity;      // > 0: another character fits better
  const whole = !missing.size && !extra.length;
  const rival = like && like.whole && like.cost < GOOD;
  // all of the character is there and nearly nothing else: whatever else looks odd, he may well have it right
  const there = Math.min(...seen) > 0.6 && fits > 0.82 && !missing.size;
  const out = { cost, inked, like: like?.ch, likeCost: like?.cost, missing: [...missing], extra, extraInk: extra.map(j => clean[j]), broken: bad.map(b => b.kind), pairs: mine.pairs, fit: mine.f, seen, fits };
  const say = (verdict, reason) => ({ ...out, verdict, reason, noHook: verdict === 'right' ? noHook(tpl, mine.pairs, clean, size) : [] });

  // every stroke's ink is in its place, nothing is left over and there is as much ink as there should be: right,
  // however oddly it was cut into strokes (joined up and backwards, or one stroke in pieces)
  if (!whole && !extra.length && [...missing].every(k => tight[k] > 0.7) && Math.min(...seen) > 0.84 && fits > 0.9 && amount > 0.82 && amount < 1.3 && lead < 2) return say('right');

  if (whole) {
    // sticking out (or not) matters where it makes another character: 刀 / 力, 午 / 牛, 土 / 士. Elsewhere it is untidiness.
    if (bad.length && rival && lead > -0.5) return say(lead > 1.5 ? 'wrong' : 'unsure', lead > 1.5 ? 'other' : 'form');
    if (cost < GOOD && lead < 2.2) return say('right');
    if (rival && lead > 4.5 && !there) return say('wrong', 'other');
    if (cost < POOR) return say(cost < GOOD + 1.5 && lead < 1 ? 'right' : 'unsure', 'shape');
  } else if (inked < GOOD && !(there && !extra.length)) {
    // one stroke short or over is the most helpful thing to say, even if that makes another character (木 for 本)
    const one = missing.size + extra.length === 1 && ![...missing].some(k => seen[k] >= 0.55);
    if (rival && lead > 1 && !one) return say('wrong', 'other');
    if (missing.size && !extra.length) return say([...missing].some(k => seen[k] < 0.55) ? 'wrong' : 'unsure', 'missing');
    if (extra.length && !missing.size) return say('wrong', 'extra');
  }
  if (there) return say('unsure', 'shape');
  if (rival && lead > 3) return say('wrong', 'other');
  if (cost < POOR + 2 && missing.size + extra.length <= 2) return say(cost < POOR && missing.size + extra.length === 0 ? 'unsure' : 'wrong', 'shape');
  return { ...out, verdict: 'messy', reason: 'shape' };
}
