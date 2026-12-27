// 听写词语 (writeWord): he only hears the word and writes it with his finger, one big 田字格 per character.
// fields: word ("中心"), say (word, a sentence, the word again), optional py ["zhōng", "xīn"] (看拼音写词语: shown above the
//         boxes), tips {char: what to remember} (spoken after a second miss, collected by the voice builders), after, q
// 退一笔 takes back the last stroke, 擦掉 clears a box, ✓ hands the word in. js/hanzi-read.js reads each character:
//   right     → the box turns green and is finished; only the others are left to do
//   wrong     → says what is wrong (one stroke short, one too many, another character …); his writing stays so he can mend
//               it. A second miss also marks the spot. Then the answer is written for him stroke by stroke.
//               (handing in the same writing again and again means he is sure of it: then he compares, as below)
//   not sure  → never marked wrong: the printed character appears next to his and he compares them himself
//   a scribble → "慢慢写", no mistake
import { h, shake, wait } from '../ui.js';
import { sfx } from '../audio.js';
import { spriteEl } from '../sprites.js';
import { S } from '../phrases.js';
import { loadHanzi, read, skeleton } from '../hanzi-read.js';
import { drawInk, pack, logWriting } from '../writing.js';
import { charLoader, GRID } from './stroke.js';

const PALM = 120;                       // a touch this wide is a hand resting on the screen, not a finger
const shown = new WeakMap();            // item whose answer was shown → the characters he had right already (they stay)
const hooked = new Set();               // characters whose missing 钩 was mentioned since the app was opened
const LINE = { missing: 'wwMissing', extra: 'wwExtra', other: 'wwOther', shape: 'wwShape' };
const NOTE = { missing: '少一笔', extra: '多一笔', other: '像别的字', shape: '笔画位置不对' };
export const verdictNote = c => (c.v === 'right' ? '写对' : c.v === 'self' ? '自己对照：一样' : c.v === 'unsure' ? '拿不准，请他对照' : c.v === 'messy' ? '看不清'
  : NOTE[c.r] + (c.r === 'other' && c.like ? `「${c.like}」` : ''));

export function renderWriteWord(root, item, ctx) {
  loadHanzi().catch(() => {});
  const chars = [...item.word];
  let active = null, busy = false, done = false;     // active: the pointer that is writing
  const dpr = Math.min(devicePixelRatio || 1, 2);

  const cells = chars.map((ch, k) => {
    const canvas = h('canvas.ww-ink');
    const ghost = h('div.ww-ghost');
    const model = h('div.ww-model.t-kai', ch);
    const box = h('div.tianzige.ww-box', { html: GRID });
    box.append(ghost, canvas, model);
    const undo = h('button.mc-btn.ww-tool', { 'aria-label': '退一笔', onclick: () => { if (!open(c)) return; sfx.tap(); c.strokes.pop(); c.marks = null; paint(c); } }, spriteEl('undo'), '退一笔');
    const wipe = h('button.mc-btn.ww-tool', { 'aria-label': '擦掉', onclick: () => { if (!open(c)) return; sfx.dig(); clear(c); } }, spriteEl('rubber'), '擦掉');
    const tools = h('div.ww-tools', undo, wipe);
    const same = h('button.mc-btn.go.ww-tool', { 'aria-label': '一样', onclick: () => accept(c) }, spriteEl('check'), '一样');
    const differ = h('button.mc-btn.ww-tool', { 'aria-label': '不一样', onclick: () => { sfx.dig(); uncompare(c); clear(c); ctx.say(S.wwAgain); } }, spriteEl('rubber'), '不一样');
    const judge = h('div.ww-tools.ww-judge', same, differ);
    const el = h('div.ww-cell', item.py ? h('div.ww-py', item.py[k]) : null, box, tools, judge);
    const c = { ch, k, el, box, canvas, ghost, undo, wipe, g: canvas.getContext('2d'), strokes: [], cur: null, marks: null, misses: 0, messy: 0, locked: false, comparing: false };
    return c;
  });
  const listen = h('button.mc-btn.ww-listen', { 'aria-label': '再听一遍', onclick: () => ctx.say(item.say) }, spriteEl('speaker'));
  const ok = h('button.mc-btn.go.ww-ok', { 'aria-label': '写好了', onclick: check }, spriteEl('check'), h('span', '写好了'));
  root.classList.add('ww-body');
  root.append(h('div.ww', h('div.ww-cells', cells.map(c => c.el)), h('div.ww-side', listen, ok)));

  // ---------- size: as big as the panel allows ----------
  let size = 0;
  function layout() {
    const n = chars.length, W = root.clientWidth - 24, H = root.clientHeight - 24;
    const other = 78 + (item.py ? 62 : 0);                     // the buttons under a box, the pinyin above it
    size = Math.floor(Math.max(180, Math.min(460, H - other, (W - 150 - (n - 1) * 36) / n)));
    for (const c of cells) {
      c.box.style.width = c.box.style.height = `${size}px`;
      c.box.style.setProperty('--ww', `${size}px`);
      c.canvas.width = c.canvas.height = size * dpr;
      c.canvas.style.width = c.canvas.style.height = `${size}px`;
      paint(c);
    }
  }

  // ---------- ink ----------
  function paint(c) {
    const { g } = c;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, size, size);
    if (c.comparing) { drawInk(g, beside(c.strokes), size, { color: '#23272e', width: 0.032 }); return; }
    drawInk(g, c.strokes, size, { color: c.locked ? '#1f6b2c' : '#23272e' });
    if (c.marks?.extra?.length) drawInk(g, c.marks.extra, size, { color: '#ef8a1d' });
    if (c.marks?.missing?.length) { g.globalAlpha = 0.75; drawInk(g, c.marks.missing, size, { color: '#4fb33a' }); g.globalAlpha = 1; }
    const has = c.strokes.length > 0;
    c.undo.disabled = c.wipe.disabled = !has || c.locked;
    ok.classList.toggle('ready', cells.every(q => q.locked || q.strokes.length));
  }
  // comparing: his character is fitted into the left half of the box, the printed one stands in the right half
  function beside(strokes) {
    const p = strokes.flat(), xs = p.map(q => q.x), ys = p.map(q => q.y);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h0 = Math.max(...ys) - y0, k = 38 / Math.max(w, h0, 20);
    return strokes.map(s => s.map(q => ({ x: 25.5 + (q.x - x0 - w / 2) * k, y: 50 + (q.y - y0 - h0 / 2) * k })));
  }
  let frame = 0;
  const later = c => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; paint(c); }); };
  const open = c => !busy && !done && !c.locked && !c.comparing;
  function clear(c) { c.strokes = []; c.cur = null; c.marks = null; paint(c); }
  const at = (c, e) => {
    const r = c.canvas.getBoundingClientRect();
    const f = v => Math.max(-4, Math.min(104, v));
    return { x: f((e.clientX - r.left) * 100 / r.width), y: f((e.clientY - r.top) * 100 / r.height) };
  };
  for (const c of cells) {
    const { canvas } = c;
    canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (!open(c) || e.width > PALM || e.height > PALM) return;
      if (active !== null) {
        // something is already on the glass. A finger that is writing moves; a resting hand does not: it gives way
        const rest = cells.find(q => q.cur), p = rest?.cur || [];
        if (p.some(q => Math.hypot(q.x - p[0].x, q.y - p[0].y) > 3)) return;
        if (rest) { rest.strokes.pop(); rest.cur = null; paint(rest); }
      }
      active = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic or lost pointer */ }
      c.marks = null;
      c.el.classList.remove('bad');
      c.cur = [at(c, e)];
      c.strokes.push(c.cur);
      paint(c);
    });
    canvas.addEventListener('pointermove', e => {
      if (!c.cur || e.pointerId !== active) return;
      e.preventDefault();
      const evs = e.getCoalescedEvents?.();
      for (const ev of evs?.length ? evs : [e]) {
        const p = at(c, ev), q = c.cur.at(-1);
        if (Math.hypot(p.x - q.x, p.y - q.y) > 0.25) c.cur.push(p);
      }
      later(c);
    });
    const up = e => {
      if (e.pointerId !== active) return;
      active = null;
      c.cur = null;
      paint(c);
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
  }

  // ---------- handing it in ----------
  const which = c => (chars.length > 1 ? S.wwWhich[c.k] : null);
  async function check() {
    if (busy || done || active !== null) return;
    const asking = cells.find(c => c.comparing);
    if (asking) { shake(asking.el.querySelector('.ww-judge')); ctx.nudge(S.wwCompare); return; }
    const empty = cells.find(c => !c.locked && !c.strokes.length);
    if (empty) { shake(empty.box); ctx.nudge(S.wwEmpty); return; }
    busy = true;
    let ready = true;
    try { await loadHanzi(); } catch (e) { ready = false; }      // no table: he compares every character himself
    if (!root.isConnected) return;
    busy = false;
    const todo = cells.filter(c => !c.locked);
    for (const c of todo) c.r = ready ? read(c.strokes, c.ch) : { verdict: 'unsure' };
    logWriting({ w: item.word, q: ctx.levelId, cells: todo.map(c => ({ c: c.ch, v: c.r.verdict, r: c.r.reason, like: c.r.reason === 'other' ? c.r.like : undefined, cost: c.r.cost && Math.round(c.r.cost * 10) / 10, s: pack(c.strokes) })) });
    const good = todo.filter(c => c.r.verdict === 'right');
    good.forEach(lock);
    if (cells.every(c => c.locked)) { finish(); return; }
    if (good.length) sfx.place();
    const wrong = todo.find(c => c.r.verdict === 'wrong');
    if (wrong) {
      // he has just seen the answer and written it again: if it still does not read as right, let him be the judge
      // the same when he hands in the same writing for the third time: he is sure of it
      const same = wrong.sent?.length === wrong.strokes.length && wrong.sent.every((s, i) => s === wrong.strokes[i]);
      if (shown.has(item) || (same && wrong.misses > 1)) { compare(wrong); return; }
      wrong.sent = [...wrong.strokes];
      miss(wrong);
      return;
    }
    const unsure = todo.find(c => c.r.verdict === 'unsure');
    if (unsure) { compare(unsure); return; }
    const messy = todo.find(c => c.r.verdict === 'messy');
    if (++messy.messy > 1) { compare(messy); return; }
    messy.el.classList.add('bad');
    shake(messy.box);
    ctx.nudge([which(messy), S.wwMessy]);
  }

  function miss(c) {
    const { reason, fit } = c.r;
    c.misses++;
    c.el.classList.add('bad');
    shake(c.box);
    if (c.misses > 1) {
      // show the spot: his extra stroke in orange, the missing one in green where it belongs
      const back = p => ({ x: (p.x - fit.tx) / fit.sx, y: (p.y - fit.ty) / fit.sy });
      c.marks = { extra: reason === 'extra' ? c.r.extraInk : [], missing: reason === 'missing' ? c.r.missing.map(i => skeleton(c.ch)[i].map(back)) : [] };
      paint(c);
    }
    ctx.wrong(`${c.ch}：${NOTE[reason]}${reason === 'other' && c.r.like ? `「${c.r.like}」` : ''}`,
      [which(c), S[LINE[reason]], c.misses > 1 ? item.tips?.[c.ch] : null].filter(Boolean));
  }

  function lock(c) {
    c.locked = true;
    c.marks = null;
    c.el.classList.remove('bad');
    c.el.classList.add('good');
    paint(c);
  }
  // his character and the printed one side by side: 一样 or 不一样?
  function compare(c) {
    c.comparing = true;
    c.el.classList.remove('bad');
    c.el.classList.add('compare');
    paint(c);
    ctx.nudge([which(c), S.wwCompare].filter(Boolean));
  }
  function uncompare(c) { c.comparing = false; c.el.classList.remove('compare'); paint(c); }
  function accept(c) {
    if (!c.comparing) return;
    uncompare(c);
    sfx.place();
    lock(c);
    logWriting({ w: item.word, q: ctx.levelId, cells: [{ c: c.ch, v: 'self', s: pack(c.strokes) }] });
    if (cells.every(q => q.locked)) finish();
    else check();
  }

  function finish() {
    if (done) return;
    done = true;
    shown.delete(item);
    const hook = cells.find(c => c.r?.noHook?.length && !hooked.has(c.ch));      // only a reminder: 钩 is easy to forget
    if (hook) hooked.add(hook.ch);
    root.querySelector('.ww').classList.add('done');
    ctx.right([hook ? S.wwHook : null, item.after]);
  }

  // the answer: each unfinished character is written stroke by stroke, one after the other
  ctx.reveal = async () => {
    done = true;
    shown.set(item, cells.map(c => (c.locked ? c.strokes : null)));
    for (const c of cells) {
      if (c.locked) continue;
      uncompare(c);
      clear(c);
      c.el.classList.remove('bad');
      c.el.classList.add('demo');
    }
    for (const c of cells) {
      if (c.locked || !root.isConnected) continue;
      const writer = window.HanziWriter.create(c.ghost, c.ch, {
        width: size, height: size, padding: size * 0.08, showCharacter: false, showOutline: true,
        strokeColor: '#2f8a3a', outlineColor: '#dfe8dc', strokeAnimationSpeed: 1.3, delayBetweenStrokes: 180, charDataLoader: charLoader,
      });
      await Promise.race([writer.animateCharacter(), wait(9000)]);
    }
  };

  shown.get(item)?.forEach((s, k) => { if (s) { cells[k].strokes = s; lock(cells[k]); } });
  layout();
  const onResize = () => { if (root.isConnected && cells[0].el.isConnected) layout(); else removeEventListener('resize', onResize); };
  addEventListener('resize', onResize);
}
