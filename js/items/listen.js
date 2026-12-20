// Listening and speaking for long English sentences (磨耳朵 / 跟读):
//   shadow      跟读: the sentence is built up from its end ("in the barn" → "sleeping in the barn" → whole), each
//               part: listen → say it into the microphone → hear yourself → encouragement. Never a wrong answer.
//               fields: text, build[] (the parts, last = whole sentence), pic | scene, say.
//   listenPick  听句子选图: hear a long sentence, pick the picture that matches all of it (the pictures differ in
//               details, so the whole sentence matters). fields: text, options[] (scenes), answer, say.
//   oddWord     怪物读错了: the sentence is shown, a monster reads it with one word changed; tap that word.
//               fields: text, heard, who (monster art), say.
// A scene: { bg: 'day'|'dusk'|'night'|'cave'|'farm', items: [[picSpec, n], …] }.
// The English lines are their own clips (the profile's English voice, tools/tts_profile.py).
import { h, shake, wait, shuffle } from '../ui.js';
import { picEl } from '../pics.js';
import { spriteEl } from '../sprites.js';
import { S, SHADOW } from '../phrases.js';
import { sfx, whenQuiet, clipBuffer, playAudioBuffer, decodeAudio } from '../audio.js';
import { record, features, envelope, judge, micAvailable, saveTake, louder, FRAME } from '../mic.js';

export function sceneEl(scene, cls = '') {
  if (!scene) return null;
  if (typeof scene === 'string') scene = { items: [[scene, 1]] };
  const items = (scene.items || []).map(it => (Array.isArray(it) ? it : [it, 1]));
  const count = items.reduce((a, [, n]) => a + n, 0);
  const size = count <= 1 ? 'one' : count <= 2 ? 'two' : count <= 4 ? 'few' : count <= 6 ? 'some' : 'many';
  const el = h(`div.scene.bg-${scene.bg || 'day'}.sz-${size}${cls ? '.' + cls : ''}`,
    items.map(([spec, n]) => h('div.sc-group', Array.from({ length: n }, () => picEl(spec)))));
  // the size class is only a starting point: whenever the box changes size, shrink the pictures until all fit
  let last = '';
  new ResizeObserver(() => {
    const key = `${el.clientWidth}x${el.clientHeight}`;
    if (!el.isConnected || key === last) return;
    last = key;
    fitScene(el);
  }).observe(el);
  return el;
}

function fitScene(el) {
  el.style.removeProperty('--pic');
  if (!el.clientWidth || !el.clientHeight) return;
  let pic = parseFloat(getComputedStyle(el).getPropertyValue('--pic')) || 96;
  const over = () => {
    const r = el.getBoundingClientRect();
    return [...el.children].some(g => {
      const b = g.getBoundingClientRect();
      return b.top < r.top - 1 || b.bottom > r.bottom + 1 || b.left < r.left - 1 || b.right > r.right + 1;
    });
  };
  while (pic > 28 && over()) {
    pic = Math.floor(pic * 0.9);
    el.style.setProperty('--pic', `${pic}px`);
  }
}

const norm = w => w.toLowerCase().replace(/[^a-z']/g, '');

// ---------- 跟读 ----------
const modelCache = new Map();
async function modelOf(text, profile) {
  if (!modelCache.has(text)) {
    modelCache.set(text, clipBuffer(text, { profile }).then(buf => {
      if (!buf) return { heard: true, speech: Math.max(1.2, text.split(/\s+/).length * 0.32), beats: 0, contour: [] };
      return features(envelope(buf), { minLevel: 0.002, clean: true });
    }).catch(() => ({ heard: true, speech: 2, beats: 0, contour: [] })));
  }
  return modelCache.get(text);
}

let micNoticeSaid = false, selfSaid = false;

// ctx: say, slow, right, profile, levelId (the daily listening screen passes its own small ctx)
export function renderShadow(root, item, ctx) {
  const steps = item.build?.length ? item.build : [item.text];
  const words = item.text.split(/\s+/).filter(Boolean);
  const wordEls = words.map(w => h('span.sh-word', w));
  const dots = steps.map(() => h('span.sh-dot'));
  const chunkEl = h('div.sh-chunk');
  const level = h('div.sh-level');
  const status = h('div.sh-status');
  const micBtn = h('button.sh-mic', { onclick: () => { if (phase === 'nomic') nextAfterNoMic(); } }, level, spriteEl('mic'));
  const okBtn = h('button.mc-btn.sh-ok.hidden', { onclick: () => nextAfterNoMic() }, spriteEl('check'));
  const stars = h('div.sh-stars');
  // listen again (normal or slow), then say it again: the step starts over
  const tools = h('div.sh-tools',
    h('button.mc-btn.icon', { 'aria-label': '再听一遍', onclick: () => tool(false) }, spriteEl('speaker')),
    h('button.mc-btn.icon', { 'aria-label': '慢一点', onclick: () => tool(true) }, spriteEl('slow')));
  const picture = item.scene ? sceneEl(item.scene, 'sh-scene') : item.pic ? h('div.frame.sh-pic', picEl(item.pic, 'big')) : null;
  root.append(h('div.shadow',
    picture,
    h('div.sh-main',
      h('div.sh-sentence', wordEls),
      chunkEl,
      h('div.sh-dots', dots),
      h('div.sh-row', tools, h('div.sh-mic-wrap', micBtn, status), okBtn),
      stars)));

  let s = 0, phase = 'idle', gen = 0, tries = 0;
  const useMic = micAvailable();
  ctx.reveal = () => {};
  item._ask = [item.say];

  function paint() {
    const part = steps[s].split(/\s+/).filter(Boolean);
    // the part is normally the end of the sentence: light those words up
    const tail = words.slice(-part.length).map(norm).join(' ') === part.map(norm).join(' ');
    wordEls.forEach((el, k) => el.classList.toggle('on', tail ? k >= words.length - part.length : false));
    chunkEl.textContent = steps[s];
    chunkEl.classList.toggle('whole', s === steps.length - 1);
    dots.forEach((d, k) => { d.className = `sh-dot${k < s ? ' done' : k === s ? ' now' : ''}`; });
  }
  function setPhase(p, text = '') {
    phase = p;
    micBtn.className = `sh-mic ${p}`;
    status.textContent = text;
  }
  function tool(slow) {
    if (phase === 'record' || phase === 'done') return;
    sfx.tap();
    okBtn.classList.add('hidden');
    runStep(true, slow);
  }

  async function runStep(again = false, slow = false) {
    const my = ++gen;
    paint();
    if (!again) tries = 0;
    setPhase('listen', '听');
    const text = steps[s];
    if (s === steps.length - 1 && steps.length > 1 && !again) await ctx.say(S.shadowWhole);
    if (my !== gen) return;
    await (slow ? ctx.slow(text) : ctx.say(text));
    if (my !== gen || !root.isConnected) return;
    item._ask = [text];
    if (!useMic) {
      setPhase('nomic', '跟着说');
      okBtn.classList.remove('hidden');
      if (!micNoticeSaid) { micNoticeSaid = true; ctx.say(S.shadowNoMic); }
      return;
    }
    const model = await modelOf(text, ctx.profile);
    if (my !== gen) return;
    if (s === 0 && !again) await ctx.say(S.shadowTurn);
    if (!localStorage.getItem('momo.mic')) await ctx.say(S.micAsk);
    if (my !== gen) return;
    sfx.turn();
    await wait(250);
    setPhase('record', '说吧');
    const take = await record({
      expect: Math.max(0.8, model.speech),
      onLevel: (v, voiced) => { level.style.setProperty('--lv', v.toFixed(2)); micBtn.classList.toggle('voiced', voiced); },
    });
    level.style.setProperty('--lv', '0');
    if (my !== gen || !root.isConnected) return;
    if (take.error) {   // no permission / no microphone: carry on without it
      setPhase('nomic', '跟着说');
      okBtn.classList.remove('hidden');
      if (!micNoticeSaid) { micNoticeSaid = true; ctx.say(S.shadowNoMic); }
      return;
    }
    const got = features(take.env);
    const verdict = judge(got, model, text);
    if (!verdict.tier) {
      tries++;
      setPhase('idle', '');
      if (tries < 2) { await ctx.say(S.shadowNone); if (my === gen) runStep(true); return; }
      await ctx.say(S.shadowGoOn);
      if (my === gen) next();
      return;
    }
    saveTake({ text, full: item.text, level: ctx.levelId || '', tier: verdict.tier, score: verdict.score }, take.blob);
    setPhase('play', '');
    try {
      if (take.blob) {
        if (!selfSaid) { selfSaid = true; await ctx.say(S.shadowSelf); }
        const buf = await decodeAudio(await take.blob.arrayBuffer());
        if (my !== gen) return;
        await playAudioBuffer(louder(buf), model.speech * 3 + 3);
      }
    } catch (e) { /* an unplayable take is still praised */ }
    if (my !== gen) return;
    showStars(verdict.tier);
    const lines = [SHADOW[verdict.tier][Math.floor(Math.random() * SHADOW[verdict.tier].length)]];
    if (verdict.quiet) lines.push(S.shadowQuiet);
    else if (verdict.tier < 3 && verdict.short) lines.push(S.shadowShort);
    (ctx.onTake || (() => {}))(verdict);
    await ctx.say(lines);
    if (my === gen) next();
  }
  function showStars(n) {
    stars.replaceChildren(...[1, 2, 3].map(k => spriteEl(k <= n ? 'star' : 'star_off', k <= n ? 'on' : '')));
    stars.classList.remove('pop'); void stars.offsetWidth; stars.classList.add('pop');
  }
  function nextAfterNoMic() {
    if (phase !== 'nomic') return;
    sfx.tap();
    okBtn.classList.add('hidden');
    next();
  }
  function next() {
    if (!root.isConnected) return;
    if (s < steps.length - 1) { s++; runStep(); return; }
    setPhase('done', '');
    dots.forEach(d => { d.className = 'sh-dot done'; });
    ctx.right(item.after);
  }
  paint();
  setPhase('idle', '');
  // the question's intro (said by the play screen) first, then listen
  setTimeout(async () => { await wait(150); await whenQuiet(); if (root.isConnected && phase === 'idle') runStep(); }, 0);
}

// ---------- 听句子选图 ----------
export function renderListenPick(root, item, ctx) {
  const order = item.fixed ? item.options.map((_, k) => k) : shuffle(item.options.map((_, k) => k));
  let done = false;
  const text = h('div.lp-text', item.text);
  const cards = order.map(k => h('button.lp-card', { onclick: () => pick(k, cards[order.indexOf(k)]) }, sceneEl(item.options[k])));
  root.append(h('div.listen-pick',
    h(`div.lp-cards.n${cards.length}`, cards),
    h('div.lp-bottom',
      h('button.mc-btn.icon', { 'aria-label': '再听一遍', onclick: () => { sfx.tap(); ctx.say(item.text); } }, spriteEl('speaker')),
      text,
      h('button.mc-btn.icon', { 'aria-label': '慢一点', onclick: () => { sfx.tap(); ctx.slow(item.text); } }, spriteEl('slow')))));
  function pick(k, card) {
    if (done || card.classList.contains('off')) return;
    if (k === item.answer) {
      done = true;
      card.classList.add('right');
      text.classList.add('show');
      ctx.right(item.after ?? item.text);
    } else {
      card.classList.add('off');
      shake(card);
      ctx.wrong(k, item.hint || [S.lpHint, item.text]);
    }
  }
  ctx.reveal = () => {
    done = true;
    cards[order.indexOf(item.answer)].classList.add('right');
    text.classList.add('show');
  };
}

// ---------- 怪物读错了 ----------
export function renderOddWord(root, item, ctx) {
  const words = item.text.split(/\s+/).filter(Boolean);
  const heard = item.heard.split(/\s+/).filter(Boolean);
  const bad = words.findIndex((w, k) => norm(w) !== norm(heard[k] || ''));
  let done = false;
  const tiles = words.map((w, k) => h('button.en-word.ow-word', { onclick: () => tap(k) }, w));
  root.append(h('div.odd-word',
    h('div.ow-mob',
      picEl(`art:${item.who || 'zombie'}`, 'ow-art'),
      h('button.mc-btn.ow-bubble', { 'aria-label': '再听它读', onclick: () => { sfx.tap(); ctx.say(item.heard); } }, spriteEl('speaker')),
      item.name ? h('div.ow-name', item.name) : null),
    h('div.ow-book', h('div.ow-line', tiles))));
  function mark() {
    const t = tiles[bad];
    t.classList.add('found');
    t.prepend(h('span.ow-said', heard[bad].replace(/[^A-Za-z']/g, '')));
  }
  function tap(k) {
    if (done) return;
    if (k === bad) {
      done = true;
      mark();
      ctx.right(item.after ?? [S.oddRight, item.text]);
    } else if (!tiles[k].classList.contains('off')) {
      tiles[k].classList.add('off');
      shake(tiles[k]);
      ctx.wrong(words[k], item.hint || [S.oddHint, item.heard]);
    }
  }
  ctx.reveal = () => { done = true; mark(); };
}

export { FRAME };
