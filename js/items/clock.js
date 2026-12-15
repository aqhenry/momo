// clock — 认识钟表 (整时 and 半时), on an analogue clock drawn by js/clock.js. Modes:
//   hand  — tap the hand asked for: `ask: "hour" | "minute"`, `time`
//   set   — 我说你拨: drag the hands to `time` ("4:30"), starting from `from`. The hands move separately (like a
//           学具钟 whose hands are set by hand): the minute hand stops on the numbers, the hour hand on a number or
//           halfway between two, so at 4时半 it must stand between 4 and 5 (on the 4 is wrong). ✓ checks.
//   turn  — 拨一拨: the hands are geared like a real clock; he turns the minute hand from `from` to `time` and
//           watches the hour hand creep (its path is shaded). Never wrong: turning back or too far is a reminder.
//   write — 记录时间: read the clock and write the time, `format: "digital"` (□:□□, 7:00 / 8:30) or
//           `"text"` (□ then 时 / 时半). Numbers come from the writing pad in write mode, else the keypad.
// Times are "h:mm" with h 1..12 and mm 00 or 30. `hint` is the item's own advice when the hour is wrong; wrong
// minutes, swapped hands and 整时/半时 slips get the shared lines in js/phrases.js (S.clock*).
import { h, shake, promptEl } from '../ui.js';
import { sfx } from '../audio.js';
import { S } from '../phrases.js';
import { spriteEl } from '../sprites.js';
import { writePad } from '../writepad.js';
import { numpad, signpad } from './math.js';
import { clockSVG, clockPoint, pickHand, parseTime, hourAt } from '../clock.js';

const same = (a, b, mod) => Math.abs((((a - b) % mod) + mod + mod / 2) % mod - mod / 2) < 0.01;
const handName = { hour: '时针', minute: '分针' };

export function renderClock(root, item, ctx) {
  const t = parseTime(item.time);
  const want = { hour: hourAt(t), minute: t.m };
  const start = parseTime(item.from || item.time);
  const mode = item.mode || 'set';
  const c = clockSVG({ hour: mode === 'write' ? want.hour : hourAt(start), minute: mode === 'write' ? want.minute : start.m, arrow: mode === 'turn' ? 'cw' : null });
  const face = h('div.clk-face', c.svg);
  let locked = false;
  root.classList.add('clock-body');
  const done = () => { locked = true; root.querySelectorAll('button').forEach(b => { b.disabled = true; }); ctx.right(item.after); };

  if (mode === 'write') return renderWrite(root, item, ctx, t, face);

  const side = h('div.clk-side', promptEl(item.prompt, ctx));
  const play = h('div.clk-play.clk-live', side, face);
  root.append(play);

  // ---------- hand: tap the hour or the minute hand ----------
  if (mode === 'hand') {
    c.svg.addEventListener('pointerdown', e => {
      if (locked) return;
      const hand = pickHand(c, clockPoint(c.svg, e), { near: true });
      if (!hand) return;
      e.preventDefault();
      const g = hand === 'hour' ? c.hourG : c.minG;
      if (hand === item.ask) { g.classList.add('glow'); sfx.place(); done(); return; }
      g.classList.add('miss');
      setTimeout(() => g.classList.remove('miss'), 700);
      ctx.wrong(handName[hand], item.hint);
    });
    ctx.reveal = () => { locked = true; (item.ask === 'hour' ? c.hourG : c.minG).classList.add('glow'); };
    return;
  }

  // ---------- set / turn: drag ----------
  const T0 = start.h % 12 * 60 + start.m, T1 = T0 + (((t.h % 12 * 60 + t.m) - T0 + 720) % 720 || 720);
  let T = T0;                                   // turn mode: minutes since 12:00 (may run past 720)
  let drag = null;
  const showTurn = () => { c.set(T / 60, T % 60); c.trail(T0 / 60, (T - T0) / 60); };
  c.svg.addEventListener('pointerdown', e => {
    if (locked) return;
    const p = clockPoint(c.svg, e);
    if (p.r > 104) return;
    e.preventDefault();
    try { c.svg.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
    const hand = mode === 'turn' ? 'minute' : pickHand(c, p);
    drag = { hand, id: e.pointerId, last: p.r < 16 ? null : p.deg };   // turn: the hand turns as far as the finger does
    (hand === 'hour' ? c.hourG : c.minG).classList.add('active');
    if (mode !== 'turn') move(p);
  });
  c.svg.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) move(clockPoint(c.svg, e)); });
  const up = e => { if (drag && e.pointerId === drag.id) release(); };
  c.svg.addEventListener('pointerup', up);
  c.svg.addEventListener('pointercancel', up);

  function move(p) {
    if (p.r < 16) return;                       // too near the middle to tell a direction
    if (mode === 'turn') {
      if (drag.last === null) { drag.last = p.deg; return; }
      const d = ((p.deg - drag.last + 540) % 360) - 180;
      drag.last = p.deg;
      T = Math.max(T0 - 360, Math.min(T1 + 360, T + d / 6));
      showTurn();
    } else if (drag.hand === 'hour') c.set(p.deg / 30, c.minute);
    else c.set(c.hour, p.deg / 6);
  }
  async function release() {
    const hand = drag.hand;
    drag = null;
    c.hourG.classList.remove('active'); c.minG.classList.remove('active');
    if (mode === 'turn') {
      T = Math.round(T / 5) * 5;
      showTurn();
      sfx.tap();
      if (T === T1) { done(); return; }
      if (T < T0) ctx.nudge(S.clockTurnWay);
      else if (T > T1) ctx.nudge(S.clockTurnBack);
      return;
    }
    // the minute hand stops on a number, the hour hand on a number or halfway between two
    const hour = hand === 'hour' ? Math.round(c.hour * 2) / 2 : c.hour, minute = hand === 'minute' ? Math.round(c.minute / 5) * 5 : c.minute;
    await c.animate(hour, minute, 120);
    sfx.tap();
  }

  if (mode === 'turn') {
    ctx.reveal = async () => { locked = true; const from = T; const steps = 20; for (let k = 1; k <= steps; k++) { T = from + (T1 - from) * k / steps; showTurn(); await new Promise(r => setTimeout(r, 30)); } };
    return;
  }

  const check = h('button.mc-btn.go.clk-check', { 'aria-label': '拨好了', onclick: () => {
    if (locked || drag) return;
    const hourOk = same(c.hour, want.hour, 12), minuteOk = same(c.minute, want.minute, 60);
    if (hourOk && minuteOk) { c.hourG.classList.add('glow'); c.minG.classList.add('glow'); done(); return; }
    shake(face);
    // hands swapped: the long hand on the hour's number, the short one where the long one should be
    const swapped = !hourOk && !minuteOk && same(c.minute, (t.h % 12) * 5, 60) && same(c.hour, want.minute / 5, 12);
    const hint = swapped ? S.clockSwap : !minuteOk ? (t.m ? S.clockSetHalf : S.clockSetWhole) : item.hint || (t.m ? S.clockHourHalf : S.clockHourWhole);
    ctx.wrong(`时针${Math.round(c.hour * 2) / 2} 分针${Math.round(c.minute)}`, hint);
  } }, spriteEl('confirm'));
  side.append(check);
  ctx.reveal = () => { locked = true; check.disabled = true; c.animate(want.hour, want.minute, 600).then(() => { c.hourG.classList.add('glow'); c.minG.classList.add('glow'); }); };
}

// ---------- write: 记录时间 ----------
function renderWrite(root, item, ctx, t, face) {
  const digital = item.format !== 'text';
  const mm = t.m ? '30' : '00', suffix = t.m ? '时半' : '时';
  const blanks = [{ kind: 'num', want: String(t.h) }];
  if (digital) blanks.push({ kind: ctx.write ? 'num' : 'sign', want: mm, minute: true });
  else blanks.push({ kind: 'sign', want: suffix, suffix: true });
  for (const b of blanks) b.el = h(`span.m-box.blank.${b.kind === 'num' ? 'num' : 'sign'}${b.suffix ? '.clk-suffix' : ''}`);
  blanks.forEach(b => { b.val = ''; });
  const row = h('div.m-eq.clk-row', digital ? [blanks[0].el, h('span.m-sign.clk-colon', ':'), blanks[1].el] : [blanks[0].el, blanks[1].el]);
  const signs = digital ? ['00', '30'] : ['时', '时半'];
  const hasSign = blanks.some(b => b.kind === 'sign');
  const sgnPad = hasSign ? signpad(signs, key) : null;
  sgnPad?.classList.add('clk-signs');
  const next = () => blanks.find(b => b.val === '');
  const numPad = ctx.write ? writePad(key, { expect: () => { const n = next(); return n?.kind === 'num' ? [n.want] : null; }, say: () => ctx.say(S.writeConfirm) }) : numpad(12, key);
  let busy = false, locked = false;
  const tag = h('div.clk-format', digital ? '电子表示法' : '文字表示法');
  if (ctx.write) {
    root.classList.add('write-body');
    root.append(h('div.m-write', h('div.m-write-left', promptEl(item.prompt, ctx), h('div.clk-write-row', face, h('div.clk-answer', tag, row, sgnPad))), numPad));
  } else {
    root.append(promptEl(item.prompt, ctx), h('div.clk-write-row', face, h('div.clk-answer', tag, row)), h('div.m-pads', sgnPad, numPad));
  }
  // numbers fill the number boxes left to right; the 时 / 时半 (or 00 / 30) buttons stay out and fill their box
  // whenever he taps one (tapping the other changes it)
  function paint() {
    const n = next();
    blanks.forEach(b => { b.el.textContent = b.val; b.el.classList.toggle('now', b === n && !locked); });
    numPad.classList.toggle('off', locked || !blanks.some(b => b.kind === 'num' && b.val === ''));
    sgnPad?.classList.toggle('off', locked);
  }
  paint();
  function key(k) {
    if (busy || locked) return;
    if (k === 'back') {
      const filled = blanks.filter(b => b.val !== '' && b.kind === 'num');
      if (filled.length) { filled.at(-1).val = ''; sfx.dig(); paint(); }
      return;
    }
    const isSign = signs.includes(k) && blanks.some(b => b.kind === 'sign');
    const n = isSign ? blanks.find(b => b.kind === 'sign') : blanks.find(b => b.kind === 'num' && b.val === '');
    if (!n) return;
    n.val = k; sfx.tap(); paint();
    if (!next()) judge();
  }
  function judge() {
    const bad = blanks.filter(b => b.val !== b.want);
    if (!bad.length) {
      locked = true;
      blanks.forEach(b => { b.el.classList.remove('now'); b.el.classList.add('right'); });
      paint();
      ctx.right(item.after);
      return;
    }
    busy = true;
    bad.forEach(b => { b.el.classList.add('wrong'); shake(b.el); });
    const hourBad = bad.includes(blanks[0]);
    const hint = !hourBad ? (blanks[1].minute ? (t.m ? S.clockWriteHalf : S.clockWriteWhole) : (t.m ? S.clockSeeHalf : S.clockSeeWhole))
      : item.hint || (t.m ? S.clockReadHalf : S.clockReadWhole);
    ctx.wrong(blanks.map(b => b.val).join(digital ? ':' : ''), hint);
    setTimeout(() => {
      busy = false;
      if (locked) return;
      bad.forEach(b => { b.val = ''; b.el.classList.remove('wrong'); });
      paint();
    }, 900);
  }
  ctx.reveal = () => {
    locked = true; busy = true;
    blanks.forEach(b => { b.val = b.want; b.el.classList.remove('wrong', 'now'); b.el.classList.add('right'); });
    paint();
  };
}
