// New play types (2026-12-14), made with growth mode in mind (js/growth.js) but usable in any adventure:
//   bridge  — 搭桥过岩浆: quick questions; each right answer lays a plank over the lava, then he walks across
//   teacher — 当小老师: a monster's homework with a few mistakes; find each wrong line and pick the correction
//   create  — 自己出题: open questions with many right answers (equations with a given result, words with a character)
//   mine    — 挖矿: a wall of stone blocks; dig out the ones that fit the rule
// Like every item type they call ctx.right / ctx.wrong / ctx.nudge and implement ctx.reveal.
import { h, shake, promptEl, wait, shuffle } from '../ui.js';
import { sfx } from '../audio.js';
import { picEl } from '../pics.js';
import { blockURL, iconEl } from '../blocks.js';
import { spriteEl, spriteURL } from '../sprites.js';
import { burst } from '../fx.js';
import { S } from '../phrases.js';
import { writePad } from '../writepad.js';
import { veinSVG } from '../growth.js';
import { numpad, signpad, TOKEN, isTrue } from './math.js';

const CJK = /[㐀-鿿]/;
const LATIN = /[a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/;
// text in the right typeface: 楷体 for Chinese, Andika for pinyin and English, the pixel font for maths
// (`py` / `en` force Andika)
function textEl(text, o = {}, tag = 'span') {
  const font = o.py || o.en ? 't-py' : CJK.test(text) ? 't-kai' : LATIN.test(text) ? 't-py' : 't-ui';
  return h(`${tag}.${font}`, text);
}
const centre = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
const opt = o => (typeof o === 'string' ? { text: o } : o);
// Element.append(null) would add the text "null"
const put = (el, ...kids) => el.append(...kids.filter(Boolean));

// ---------- bridge: 搭桥过岩浆 ----------
// steps: [{ q, py?, en?, pic?, say, options: [..], answer, after?, hint? }]
// A wrong plank only greys out (the bridge never breaks); a plank laid after a mistake gets gold veins.
export function renderBridge(root, item, ctx) {
  const steps = item.steps;
  const n = steps.length;
  let k = 0, misses = 0, busy = false, done = false;
  const slots = steps.map(() => h('div.br-slot'));
  const kid = h('div.br-kid', picEl('art:kid'));
  const chest = h('div.br-chest', spriteEl('chest_gold'));
  const lava = h('div.br-lava', { style: { backgroundImage: `url(${blockURL('magma')})` } });
  const scene = h('div.br-scene',
    h('div.br-cliff.left'), h('div.br-gap', lava, h('div.br-planks', slots)), h('div.br-cliff.right', chest), kid);
  const qBox = h('div.br-q');
  const opts = h('div.br-opts');
  root.classList.add('bridge-body');
  put(root, item.prompt ? promptEl(item.prompt, ctx) : null, scene, qBox, opts);

  // where he stands: on the left cliff, on plank j, or on the right cliff (percent of the scene's width)
  const CLIFF = 14;
  const at = j => (j < 0 ? CLIFF - 6 : j >= n ? 100 - CLIFF + 2 : CLIFF + (100 - 2 * CLIFF) * (j + 0.5) / n);
  const move = (j, ms = 450) => { kid.style.transitionDuration = `${ms}ms`; kid.style.left = `${at(j)}%`; };
  move(-1, 0);

  function lay(j, gold) {
    const s = slots[j];
    s.classList.remove('next');
    s.classList.add('laid');
    if (gold) { s.classList.add('gold'); s.insertAdjacentHTML('beforeend', veinSVG(1, true, j)); }
  }
  function showStep() {
    const s = steps[k];
    misses = 0;
    slots.forEach((el, j) => el.classList.toggle('next', j === k));
    qBox.replaceChildren(...[s.pic && picEl(s.pic, 'big'), s.q && textEl(s.q, s, 'div')].filter(Boolean));
    opts.replaceChildren(...(item.fixed ? s.options.map((o, i) => ({ ...opt(o), i })) : shuffle(s.options.map((o, i) => ({ ...opt(o), i }))))
      .map(o => {
        const b = h('button.br-opt', { style: { backgroundImage: `url(${blockURL('planks')})` }, onclick: () => tap(o, b) }, textEl(o.text, { ...s, ...o }));
        return b;
      }));
    item._ask = k === 0 ? [item.say, s.say] : [s.say];
  }
  async function tap(o, btn) {
    if (busy || done || btn.disabled) return;
    const s = steps[k];
    if (o.i !== s.answer) {
      misses++;
      btn.disabled = true;
      btn.classList.add('wrong');
      shake(btn);
      ctx.wrong(o.text, s.hint || item.hint);
      return;
    }
    busy = true;
    btn.classList.add('right');
    sfx.place();
    lay(k, misses > 0);
    burst('planks', centre(slots[k]), 8);
    move(k);
    k++;
    if (s.after) await Promise.race([ctx.say(s.after), wait(3000)]);
    else await wait(500);
    if (!root.isConnected || done) return;
    if (k < n) { busy = false; showStep(); ctx.say(steps[k].say); return; }
    done = true;
    await cross();
    ctx.right(item.after);
  }
  async function cross() {
    qBox.replaceChildren();
    opts.replaceChildren();
    move(n, 900);
    await wait(950);
    chest.firstChild.style.backgroundImage = `url(${spriteURL('chest_gold_open')})`;
    chest.classList.add('open');
    sfx.chest();
    burst('gold', centre(chest), 16);
    await wait(400);
  }
  ctx.reveal = () => {
    done = true;
    for (let j = k; j < n; j++) lay(j, false);
    qBox.replaceChildren();
    opts.replaceChildren();
    move(n, 900);
  };
  showStep();
}

// ---------- teacher: 当小老师 ----------
// lines: [{ text, py?, en?, fix?, bad?, options?, ask?, say?, hint? }] — a line with `fix` is wrong: `bad` (default:
// what follows the last "=", or the whole line) is the part to correct and `options` holds the right one.
// who: the art of the monster whose homework it is (default mob_slime), name: the sheet's title.
export function renderTeacher(root, item, ctx) {
  const lines = item.lines.map((l, i) => ({ ...l, i }));
  const wrongs = lines.filter(l => l.fix !== undefined);
  let open = null, done = false;
  const sheet = h('div.tc-sheet');
  const marks = h('div.tc-marks', wrongs.map(() => h('span.tc-dot', '?')));   // one per mistake to find
  const fixBox = h('div.tc-fix');
  root.classList.add('teacher-body');
  put(root, item.prompt ? promptEl(item.prompt, ctx) : null, h('div.tc-wrap',
    h('div.tc-who', picEl(`art:${item.who || 'mob_slime'}`), h('div.tc-name', item.name || '史莱姆的作业'), marks),
    h('div.tc-paper', sheet)), fixBox);

  for (const l of lines) {
    const bad = l.bad ?? (l.text.includes('=') ? l.text.slice(l.text.lastIndexOf('=') + 1) : l.text);
    const at = l.text.lastIndexOf(bad);
    const font = l.font = { py: l.py ?? item.py, en: l.en ?? item.en };
    l.badEl = textEl(bad, font);
    l.badEl.classList.add('tc-bad');
    l.fixEl = h('span.tc-new');
    l.el = h('button.tc-line', { onclick: () => tap(l) },
      h('span.tc-num', String(l.i + 1)),
      h('span.tc-text', at > 0 ? textEl(l.text.slice(0, at), font) : null, h('span.tc-badwrap', l.badEl, l.fixEl), textEl(l.text.slice(at + bad.length), font)),
      l.mark = h('span.tc-mark'));
    sheet.append(l.el);
  }
  const paintMarks = () => wrongs.forEach((l, j) => {
    const dot = marks.children[j];
    dot.className = `tc-dot${l.fixed ? ' ok' : ''}`;
    dot.replaceChildren(l.fixed ? spriteEl('check') : '?');
  });
  const setFix = l => { l.fixEl.replaceChildren(textEl(String(l.fix), { ...l.font, py: l.font.py || l.options?.some(o => opt(o).py) })); l.mark.replaceChildren(spriteEl('quill')); };

  function tap(l) {
    if (done || open || l.fixed || l.ok) return;
    if (l.fix === undefined) {
      // he marked a right line: gently say so and tick it, so it is not tapped again
      l.ok = true;
      l.el.classList.add('ok');
      l.mark.replaceChildren(spriteEl('check'));
      ctx.wrong(l.text, l.hint || S.teacherRight);
      return;
    }
    sfx.tap();
    open = l;
    l.el.classList.add('found');
    const choices = (item.fixed ? l.options : shuffle(l.options)).map(opt);
    fixBox.replaceChildren(h('div.tc-ask', spriteEl('quill'), '改成：'),
      ...choices.map(o => {
        const b = h('button.option.tc-choice', { onclick: () => pick(o, b) }, textEl(o.text, { py: o.py ?? l.py ?? item.py, en: l.en ?? item.en }));
        return b;
      }));
    item._ask = [l.ask || S.teacherFix];
    ctx.say(l.ask || S.teacherFix);
  }
  async function pick(o, btn) {
    const l = open;
    if (!l || btn.disabled || done) return;
    if (o.text !== String(l.fix)) {
      btn.disabled = true;
      btn.classList.add('wrong');
      shake(btn);
      ctx.wrong(`${l.text} → ${o.text}`, l.hint || S.teacherFixWrong);
      return;
    }
    l.fixed = true;
    open = null;
    l.el.classList.add('fixed');
    setFix(l);
    fixBox.replaceChildren();
    paintMarks();
    sfx.place();
    item._ask = [item.say];
    if (wrongs.every(x => x.fixed)) {
      done = true;
      if (l.say) await ctx.say(l.say);
      ctx.right(item.after);
    } else if (l.say) ctx.say(l.say);
  }
  ctx.reveal = () => {
    done = true;
    fixBox.replaceChildren();
    for (const l of wrongs) {
      l.fixed = true;
      l.el.classList.add('found', 'fixed');
      setFix(l);
    }
    paintMarks();
  };
}

// ---------- create: 自己出题 ----------
// Equations: eq "□+□=8" (□ numbers, ○ signs from `signs`), count: how many different true ones to make.
// Words: base "白", tiles ["菜", …], words (every right word), pos "after" (白▢, default) or "before" (▢白).
export function renderCreate(root, item, ctx) {
  const count = item.count || 3;
  const made = [];
  const cards = Array.from({ length: count }, () => h('div.cr-card.empty', spriteEl('quill')));
  const book = h('div.cr-book', h('div.cr-head', picEl('art:kid'), h('div.cr-title', '我出的题')), h('div.cr-cards', cards));
  root.classList.add('create-body');
  const addCard = (text, font) => {
    const card = cards[made.length - 1];
    card.className = 'cr-card';
    card.replaceChildren(textEl(text, font), spriteEl('star', 'cr-star'));
    card.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 350 });
  };
  return item.base ? createWords(root, item, ctx, { count, made, book, cards, addCard }) : createEquations(root, item, ctx, { count, made, book, addCard });
}

function createEquations(root, item, ctx, { count, made, book, addCard }) {
  const tokens = item.eq.match(TOKEN);
  const signs = item.signs || ['+', '-'];
  const row = h('div.m-eq.cr-row');
  let blanks = [], busy = false, done = false, pending = null;
  function newRow() {
    blanks = [];
    row.replaceChildren(...tokens.map((t, i) => {
      if (t !== '□' && t !== '○') return /\d/.test(t) ? h('span.m-box', t) : h('span.m-sign', t);
      const b = { i, kind: t === '□' ? 'num' : 'sign', el: h(`span.m-box.blank.${t === '□' ? 'num' : 'sign'}`), val: '' };
      blanks.push(b);
      return b.el;
    }));
    paint();
  }
  const numPad = ctx.write ? writePad(key, { say: () => ctx.say(S.writeConfirm) }) : numpad(item.pad ?? 9, key);
  const sgnPad = tokens.includes('○') ? signpad(signs, key) : null;
  if (ctx.write) {
    root.classList.add('write-body');
    root.append(h('div.m-write', h('div.m-write-left', item.prompt ? promptEl(item.prompt, ctx) : null, book, row, sgnPad), numPad));
  } else put(root, item.prompt ? promptEl(item.prompt, ctx) : null, book, row, h('div.m-pads', sgnPad, numPad));
  newRow();

  function next() { return blanks.find(b => b.val === ''); }
  function paint() {
    const n = next();
    blanks.forEach(b => { b.el.textContent = b.val; b.el.classList.toggle('now', b === n); });
    numPad.classList.toggle('off', !n || n.kind !== 'num');
    sgnPad?.classList.toggle('off', !n || n.kind !== 'sign');
  }
  async function key(k) {
    if (done) return;
    if (busy) { if (k !== 'back') pending = k; return; }
    if (k === 'back') {
      const f = blanks.filter(b => b.val !== '');
      if (f.length) { f.at(-1).val = ''; sfx.dig(); paint(); }
      return;
    }
    const n = next();
    if (!n || (n.kind === 'num') !== /\d/.test(k)) return;
    n.val = k;
    sfx.tap();
    paint();
    if (!next()) await check();
  }
  async function check() {
    const filled = tokens.map((t, i) => blanks.find(b => b.i === i)?.val ?? t);
    const str = filled.join('');
    busy = true;
    if (made.includes(str)) {
      blanks.forEach(b => b.el.classList.add('wrong'));
      shake(row);
      ctx.nudge(S.createSame);
    } else if (isTrue(filled)) {
      made.push(str);
      blanks.forEach(b => b.el.classList.add('right'));
      addCard(str);
      sfx.place();
      if (made.length >= count) { done = true; ctx.right(item.after); return; }
      ctx.say(S.createGood);
    } else {
      blanks.forEach(b => b.el.classList.add('wrong'));
      shake(row);
      ctx.wrong(str, item.hint || S.createFalse);
    }
    await wait(900);
    if (done) return;
    newRow();
    busy = false;
    if (pending) { const k = pending; pending = null; key(k); }
  }
  // shown answer: the remaining cards get true equations he has not made yet
  ctx.reveal = () => {
    done = true;
    const free = tokens.map((t, i) => (t === '□' || t === '○' ? i : -1)).filter(i => i >= 0);
    const fill = (j, cur) => {
      if (made.length >= count) return;
      if (j === free.length) { const s = cur.join(''); if (isTrue(cur) && !made.includes(s)) { made.push(s); addCard(s); } return; }
      const vals = tokens[free[j]] === '○' ? signs : Array.from({ length: (item.pad ?? 9) + 1 }, (_, v) => String(v));
      for (const v of vals) { const c = [...cur]; c[free[j]] = v; fill(j + 1, c); }
    };
    fill(0, [...tokens]);
  };
}

function createWords(root, item, ctx, { count, made, book, addCard }) {
  const before = item.pos === 'before';
  const slot = h('span.cr-slot.t-kai');
  const word = h('div.cr-word', before ? [slot, h('span.cr-base.t-kai', item.base)] : [h('span.cr-base.t-kai', item.base), slot]);
  let busy = false, done = false;
  const tiles = (item.fixed ? item.tiles : shuffle(item.tiles)).map(t => {
    const b = h('button.option.cr-tile', { onclick: () => tap(t, b) }, h('span.t-kai', t));
    return { t, b };
  });
  put(root, item.prompt ? promptEl(item.prompt, ctx) : null, book, word, h('div.cr-tiles', tiles.map(x => x.b)));
  async function tap(t, btn) {
    if (busy || done || btn.disabled) return;
    const w = before ? t + item.base : item.base + t;
    slot.textContent = t;
    busy = true;
    if (made.includes(w)) {
      ctx.nudge(S.createSame);
    } else if (item.words.includes(w)) {
      made.push(w);
      btn.disabled = true;
      btn.classList.add('right');
      slot.classList.add('right');
      addCard(w);
      sfx.place();
      if (made.length >= count) { done = true; ctx.right(item.after); return; }
      ctx.say([w, S.wordGood]);          // not awaited: he may pick the next character while it is said
      await wait(700);
    } else {
      btn.disabled = true;
      btn.classList.add('wrong');
      slot.classList.add('wrong');
      shake(word);
      ctx.wrong(w, item.hint || S.createNotWord);
      await wait(900);
    }
    if (done) return;
    slot.textContent = '';
    slot.className = 'cr-slot t-kai';
    busy = false;
  }
  ctx.reveal = () => {
    done = true;
    for (const w of item.words) {
      if (made.length >= count) break;
      if (made.includes(w)) continue;
      made.push(w);
      addCard(w);
    }
  };
}

// ---------- mine: 挖矿 ----------
// blocks: [{ text, ok?, hint? }] (py / en for the typeface), rule: a short sign above the wall, ore: the block
// that drops into the bag for every right one (default diamond), cols.
export function renderMine(root, item, ctx) {
  const blocks = (item.fixed ? item.blocks : shuffle(item.blocks)).map(b => ({ ...b }));
  const need = blocks.filter(b => b.ok).length;
  const ore = item.ore || 'diamond';
  let got = 0, done = false;
  const bag = h('div.mn-bag', Array.from({ length: need }, () => h('div.mn-slot')));
  const wall = h('div.mn-wall', { style: { gridTemplateColumns: `repeat(${item.cols || Math.min(blocks.length, 4)}, auto)` } });
  for (const b of blocks) {
    b.el = h('button.mn-block', { style: { backgroundImage: `url(${blockURL(item.stone || 'stone')})` }, onclick: () => dig(b) },
      textEl(b.text, { py: b.py ?? item.py, en: b.en ?? item.en }));
    wall.append(b.el);
  }
  root.classList.add('mine-body');
  put(root, item.prompt ? promptEl(item.prompt, ctx) : null, item.rule ? h('div.mn-rule.plate', spriteEl('pickaxe'), item.rule) : null, wall, bag);

  async function dig(b) {
    if (done || b.dug || b.el.disabled) return;
    if (!b.ok) {
      b.el.disabled = true;
      b.el.classList.add('hard');
      shake(b.el);
      ctx.wrong(b.text, b.hint || item.hint || S.mineWrong);
      return;
    }
    b.dug = true;
    sfx.dig();
    b.el.classList.add('cracking');
    b.el.insertAdjacentHTML('beforeend', veinSVG(3, false, got));
    await wait(280);
    if (!root.isConnected) return;
    sfx.place();
    burst(item.stone || 'stone', centre(b.el), 12);
    b.el.classList.remove('cracking');
    b.el.classList.add('dug');
    b.el.replaceChildren(iconEl(ore, 'mn-gem'), textEl(b.text, { py: b.py ?? item.py, en: b.en ?? item.en }));
    bag.children[got].replaceChildren(iconEl(ore));
    got++;
    if (got === need) { done = true; ctx.right(item.after); }
  }
  ctx.reveal = () => {
    done = true;
    blocks.filter(b => b.ok && !b.dug).forEach(b => b.el.classList.add('show'));
  };
}
