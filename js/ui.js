import { picEl } from './pics.js';
import { gridSVG } from './pinyin.js';

// Tiny element builder: h('div.cls', {onclick}, child, 'text', ...)
export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) {
    kids.unshift(props);
    props = null;
  }
  for (const [k, v] of Object.entries(props || {})) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = v;
    else if (v !== undefined && v !== null && v !== false) el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export const shuffle = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Keep the learning phases in order while varying the word order within each phase.
export function stageItems(stage) {
  if (stage.shuffle) return shuffle(stage.items);
  if (!stage.shuffleWithinPhase) return stage.items;
  const phases = new Map();
  for (const item of stage.items) {
    if (!phases.has(item.phase)) phases.set(item.phase, []);
    phases.get(item.phase).push(item);
  }
  return [...phases.values()].flatMap(shuffle);
}

export const wait = ms => new Promise(r => setTimeout(r, ms));

export function shake(el) {
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

// Text with ▢ placeholders: the first ▢ becomes the highlighted "current" blank.
export function contextLine(text) {
  const el = h('div.context');
  let first = true;
  for (const part of text.split(/(▢)/)) {
    if (part === '▢') {
      el.append(h(first ? 'span.blank.now' : 'span.blank', '　'));
      first = false;
    } else if (part) {
      // segments wrapped in {…} are pinyin
      for (const seg of part.split(/(\{[^}]*\})/)) {
        if (/^\{.*\}$/.test(seg)) el.append(h('span.py.inline', seg.slice(1, -1)));
        else if (seg) el.append(seg);
      }
    }
  }
  return el;
}

// Shared prompt block: picture, label, big text, pinyin on grid, info card, context sentence.
export function promptEl(p = {}, ctx) {
  const box = h('div.prompt');
  if (p.card) box.append(h('div.card', p.card.map(line => h('div', line))));
  if (p.pic) {
    const frame = p.n > 1 ? h('div.frame.multi', Array.from({ length: p.n }, () => picEl(p.pic))) : h('div.frame', picEl(p.pic, 'big'));
    if (p.picSay) {
      frame.classList.add('tappable');
      frame.addEventListener('click', () => ctx.say(p.picSay));
    }
    box.append(frame);
  }
  if (p.label) box.append(h('div.label', p.label));
  if (p.text) box.append(h(`div.ptext${p.en ? '.en' : ''}${p.big ? '.big' : ''}`, p.text));
  if (p.py) box.append(h('div.paper', gridSVG(p.py, 36, { minWidth: 180 })));
  if (p.context) box.append(h('div.paper', contextLine(p.context)));
  return box;
}

// ---------- fit a question to the play panel ----------
// Instead of each item type guessing sizes for every screen, a question that does not fit is shrunk (CSS zoom)
// until it does: nothing is cut off at a side and nothing hides below the panel. In write mode only the left
// column shrinks, so the writing pad keeps its size; in a handwriting (stroke) question only the prompt does.
// Within one question the zoom only ever gets smaller, so the page does not jump while he answers.
const FIT_MIN = 0.55;

function overflowRatio(body, target) {
  const t = target.getBoundingClientRect();
  if (t.width < 1) return 1;
  let minL = t.left, maxR = t.right;
  for (const el of target.querySelectorAll('*')) {
    if (el.ownerSVGElement) continue;     // shapes inside a picture: the <svg> clips them (e.g. a clock close-up)
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const pos = getComputedStyle(el).position;
    if (pos === 'absolute' || pos === 'fixed') continue;
    if (r.left < minL) minL = r.left;
    if (r.right > maxR) maxR = r.right;
  }
  const side = Math.max(t.left - minL, maxR - t.right);
  const wide = Math.max(maxR - minL, t.width + side) / t.width;
  // height: the panel (body) must not need scrolling; shrinking the target takes away what sticks out
  let tall = 1;
  if (target === body) tall = body.scrollHeight / Math.max(1, body.clientHeight);
  else {
    const over = body.scrollHeight - body.clientHeight;
    if (over > 1) tall = t.height / Math.max(1, t.height - over);
  }
  return Math.max(wide, tall);
}

export function fitTarget(body) {
  const left = body.querySelector('.m-write-left');
  if (left) return left;
  // handwriting: the character grid keeps its size (it maps touches itself); only the prompt above it may shrink
  if (body.querySelector('.tzg-writer')) return body.querySelector(':scope > .prompt');
  // 听写: the boxes are sized to the panel by js/items/write.js
  if (body.querySelector('.ww')) return null;
  // a clock whose hands are dragged keeps its size too (touches are mapped onto it); its side column may shrink
  if (body.querySelector('.clk-live')) return body.querySelector('.clk-side');
  return body;
}

export function fitItem(body, { keep = false } = {}) {
  const target = fitTarget(body);
  // a new question (or another target): start again from full size
  for (const el of [body, ...body.querySelectorAll('[data-fit]')]) {
    if (el !== target || !keep) { el.style.zoom = ''; delete el.dataset.fit; }
  }
  if (!target || !body.isConnected) return 1;
  const apply = z => {
    target.style.zoom = z === 1 ? '' : z;
    if (z === 1) delete target.dataset.fit; else target.dataset.fit = z;
  };
  let best = { z: keep ? Number(target.dataset.fit || 1) : 1 };
  best.r = overflowRatio(body, target);
  for (let pass = 0; pass < 5 && best.r > 1.001; pass++) {
    const next = Math.max(FIT_MIN, Math.floor((best.z / best.r) * 100) / 100);
    if (next >= best.z) break;
    apply(next);
    const r = overflowRatio(body, target);
    if (r >= best.r - 0.005) { apply(best.z); break; }   // shrinking this part does not help (something else is too big)
    best = { z: next, r };
  }
  return best.z;
}

// keep a question fitted while it changes (rows filled in, a phase changes, the window turns)
export function autoFit(body) {
  let queued = false;
  const refit = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; if (body.isConnected) fitItem(body, { keep: true }); });
  };
  new MutationObserver(refit).observe(body, { childList: true, subtree: true, characterData: true });
  const onResize = () => { if (body.isConnected) fitItem(body); else removeEventListener('resize', onResize); };
  addEventListener('resize', onResize);
  body.addEventListener('load', refit, true);   // a picture that loads late can change the size
  document.fonts?.ready.then(refit);             // and so can a font (楷体, Andika) arriving after the first draw
  document.fonts?.addEventListener?.('loadingdone', refit);
  return refit;
}
