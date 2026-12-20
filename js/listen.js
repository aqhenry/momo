// 每日磨耳朵 (#/listen): ten minutes of English a day, for long-sentence listening and repeating.
// A round = a story read aloud page by page (each word lights up as it is said), the same story again where after
// each page he picks the matching picture (that is how we know he is listening), then 跟读 of two or three long
// sentences built up from their end (js/items/listen.js renderShadow, microphone + lenient check).
// Content comes in packs, in learning order: the `listen` block of English adventures (newest adventure first), then
// the listening packs in levels/listen (index.json lists them; independent of the adventures). A pack is
// { id, title, zh, stories: [{ id, title, review?, pages: [{ text, scene, alt, check? }] }], shadow: [...] }.
// Schedule: the current pack is the first one with a story not yet heard on KNOW different days; its stories come
// first each day, then review: every story heard before (and review stories), the longest unheard first. So a pack
// takes about three days, then the next one starts and the old stories come back as review.
// The picture check goes through the pages in a random order; `alt` is a near miss (one detail differs).
// Time counts only while the screen is on and he is responding: an unanswered picture pauses the clock.
// Ten minutes in a day is the check-in: streak, chest by check accuracy, material pack, streak blocks.
import { h, wait, shuffle } from './ui.js';
import { store, save } from './store.js';
import { speak, speakSlow, stopSpeaking, clipBuffer, preload, sfx } from './audio.js';
import { S } from './phrases.js';
import { sceneEl, renderShadow } from './items/listen.js';
import { spriteEl } from './sprites.js';
import { BLOCKS, RARITY, iconEl } from './blocks.js';
import { openChest, materialPack, CHESTS } from './rewards.js';
import { dateKey, dayNum } from './battle.js';
import { banner } from './fx.js';

export const GOAL = 600;            // seconds a day
const PROFILE = 'jqx-b';
const IDLE = 25;                    // seconds without an answer before the clock pauses
export const KNOW = 3;              // days a story is heard (listened to and checked) before it counts as known
const STREAK_BLOCKS = [[3, 'listen-3', 'music_box_block'], [7, 'listen-7', 'echo_shell_block'], [14, 'listen-14', 'gramophone_block'], [30, 'listen-30', 'golden_horn_block']];

export const listenState = () => ({ last: null, streak: 0, best: 0, total: 0, days: {}, checks: {}, done: {}, heard: {}, ...store.state.listen });
export const listenedToday = () => listenState().days[dateKey()] || 0;
export const listenDoneToday = () => !!listenState().done[dateKey()];

function update(fn) { const d = listenState(); fn(d); store.state.listen = d; }
const addTime = sec => update(d => { const k = dateKey(); d.days = { ...d.days, [k]: (d.days[k] || 0) + sec }; d.total += sec; });
const markHeard = key => update(d => {
  const k = dateKey(), list = d.heard[key] || [];
  if (!list.includes(k)) d.heard = { ...d.heard, [key]: [...list, k].slice(-8) };
});
const addCheck = right => update(d => { const k = dateKey(), c = d.checks[k] || { n: 0, right: 0 }; d.checks = { ...d.checks, [k]: { n: c.n + 1, right: c.right + (right ? 1 : 0) } }; });

// the last seven days as dots, today last
export function listenDots() {
  const done = listenState().done, t = dayNum();
  return Array.from({ length: 7 }, (_, k) => {
    const d = new Date((t - 6 + k) * 864e5);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    return h(`span.day-dot${done[key] ? '.on' : ''}${k === 6 ? '.today' : ''}`, '日一二三四五六'[d.getUTCDay()]);
  });
}

// ten minutes reached today: the check-in and its reward (once a day)
export function finishListen() {
  const d = listenState(), key = dateKey();
  if (d.done[key]) return null;
  const gap = d.last ? dayNum(key) - dayNum(d.last) : 1;
  d.streak = gap === 1 ? d.streak + 1 : Math.max(1, d.streak - 2);
  d.best = Math.max(d.best, d.streak);
  const c = d.checks[key] || { n: 0, right: 0 };
  const stars = !c.n || c.right / c.n >= 0.8 ? 3 : 2;
  d.done = { ...d.done, [key]: stars };
  d.last = key;
  store.state.listen = d;
  const chest = openChest(stars, false);
  const out = { stars, streak: d.streak, chest: chest.kind, blocks: chest.blocks, fresh: chest.blocks.map(b => store.addBlock(b)), streakBlocks: [], pack: materialPack(stars) };
  for (const [n, id, block] of STREAK_BLOCKS) if (d.streak >= n && store.achieve(id)) out.streakBlocks.push({ block, n, isNew: store.addBlock(block) });
  for (const [b, n] of Object.entries(out.pack)) store.addBlock(b, n);
  save();
  return out;
}

// every pack in learning order: adventures' own material (newest first), then the listening packs
export async function listenPacks(loadIndex, loadLevel) {
  const packs = [];
  for (const meta of await loadIndex()) {
    if (meta.subject !== '英语') continue;
    const lv = await loadLevel(meta.id).catch(() => null);
    if (lv?.listen?.stories?.length) packs.push({ id: lv.id, title: meta.title, zh: meta.title, adventure: true, ...lv.listen });
  }
  const list = await fetch('levels/listen/index.json').then(r => r.json()).catch(() => []);
  const got = await Promise.all(list.map(m => fetch(m.path).then(r => r.json()).catch(() => null)));
  for (const p of got) if (p?.stories?.length) packs.push(p);
  return packs;
}

const keyOf = (pack, story) => `${pack.id}/${story.id}`;

// today's order: the current pack's stories not yet known, then review (longest unheard first)
export function planStories(packs, heard = listenState().heard) {
  const all = packs.flatMap((pack, pi) => pack.stories.map((story, si) => ({ pack, story, pi, si, key: keyOf(pack, story), days: heard[keyOf(pack, story)] || [] })));
  const cur = packs.findIndex(p => p.stories.some(s => !s.review && (heard[keyOf(p, s)] || []).length < KNOW));
  const day = dayNum();
  const fresh = all.filter(e => e.pi === cur && !e.story.review && e.days.length < KNOW)
    .sort((a, b) => a.days.length - b.days.length || ((a.si + day) % 7) - ((b.si + day) % 7));
  const review = all.filter(e => !fresh.includes(e) && (cur < 0 || e.days.length || (e.story.review && e.pi <= cur)))
    .sort((a, b) => (a.days.at(-1) || '').localeCompare(b.days.at(-1) || '') || a.pi - b.pi || a.si - b.si);
  return { cur, fresh, review };
}

// parent page: each pack's state
export function packProgress(packs, heard = listenState().heard) {
  const { cur } = planStories(packs, heard);
  return packs.map((p, k) => {
    // the first, simple packs (easy, all stories review): only review now
    if (p.easy) return { pack: p, days: p.stories.map(s => (heard[keyOf(p, s)] || []).length), state: 'easy' };
    const days = p.stories.filter(s => !s.review).map(s => Math.min(KNOW, (heard[keyOf(p, s)] || []).length));
    return { pack: p, days, state: cur < 0 || k < cur ? (days.every(d => d >= KNOW) ? 'known' : 'part') : k === cur ? 'now' : days.some(Boolean) ? 'part' : 'later' };
  });
}

// rounds: story (listen), story (pick the picture), 跟读
function* rounds(packs) {
  const day = dayNum();
  const rot = (a, k) => (a.length ? [...a.slice(k % a.length), ...a.slice(0, k % a.length)] : a);
  let { fresh, review } = planStories(packs);
  // preview aid (local / LAN only, never the published site): ?pack=<id> plays that pack's stories first
  const want = location.protocol !== 'https:' && new URLSearchParams(location.search).get('pack');
  const forced = want && packs.find(p => p.id === want);
  if (forced) {
    fresh = forced.stories.map((story, si) => ({ pack: forced, story, si, key: keyOf(forced, story), days: listenState().heard[keyOf(forced, story)] || [] }));
    review = [];
  }
  const stories = [...fresh, ...review];
  if (!stories.length) return;
  // 跟读: the current pack's sentences first, then the others (rotated by day)
  const now = fresh[0]?.pack;
  const tag = p => (p.shadow || []).map(s => ({ ...s, level: p.id }));
  const shadows = [...(now ? tag(now) : []), ...rot(packs.filter(p => p !== now).flatMap(tag), day * 3)];
  let sh = 0;
  for (let r = 0; ; r++) {
    const entry = stories[r % stories.length];
    yield { kind: 'listen', entry, first: r === 0 };
    yield { kind: 'check', entry, first: r === 0 };
    const n = r === 0 ? 3 : 2;
    if (shadows.length) {
      yield { kind: 'shadow', items: Array.from({ length: n }, () => shadows[sh++ % shadows.length]), first: r === 0 };
    }
  }
}

export async function screenListen(app, { loadIndex, loadLevel, go, topBar, backBtn }) {
  const packs = await listenPacks(loadIndex, loadLevel);
  const say = t => speak(t, { profile: PROFILE });
  const slow = t => speakSlow(t, { profile: PROFILE });
  const here = location.hash;
  const alive = () => location.hash === here && panel.isConnected;

  const fill = h('div.ls-fill');
  const label = h('span.ls-min');
  const clock = h('div.ls-clock', spriteEl('ear'), h('div.ls-bar', fill), label);
  const panel = h('div.mc-panel.ls-panel');
  app.append(h('div.screen.listen-screen', topBar(backBtn('#/'), h('div.plate', '每日磨耳朵'), clock), panel));
  if (!packs.length) { panel.append(h('div.ls-empty', '还没有磨耳朵的内容')); return; }

  let paused = false, goalShown = listenDoneToday(), ticks = 0;
  function paint() {
    const t = listenedToday();
    fill.style.width = `${Math.min(100, (t / GOAL) * 100)}%`;
    label.textContent = t >= GOAL ? `${Math.floor(t / 60)} 分钟` : `${Math.floor(t / 60)}/${GOAL / 60} 分钟`;
    clock.classList.toggle('done', t >= GOAL);
  }
  paint();
  const timer = setInterval(() => {
    if (!alive()) { clearInterval(timer); save(); return; }
    if (paused || document.hidden) return;
    addTime(1);
    if (++ticks % 5 === 0) save();
    paint();
  }, 1000);

  // an unanswered question pauses the clock until he taps
  let idleTimer = null;
  const armIdle = onBack => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (!alive()) return;
      paused = true;
      const veil = h('button.ls-idle', { onclick: () => { veil.remove(); paused = false; sfx.tap(); onBack?.(); } },
        h('div.mc-panel', spriteEl('ear'), h('div', '还在听吗？点一下继续')));
      panel.append(veil);
      say(S.listenIdle);
    }, IDLE * 1000);
  };
  const disarm = () => clearTimeout(idleTimer);

  // ---------- one page of a story, read aloud, its words lighting up ----------
  async function readPage(textEl, words, text) {
    const buf = await clipBuffer(text, { profile: PROFILE }).catch(() => null);
    const dur = buf?.duration || words.length * 0.4;
    const weights = words.map(w => w.textContent.replace(/[^A-Za-z]/g, '').length + 2);
    const total = weights.reduce((a, b) => a + b, 0);
    const lead = 0.12, span = Math.max(0.3, dur - lead - 0.25);
    let acc = 0;
    const timers = words.map((w, k) => { const at = lead + (span * acc) / total; acc += weights[k]; return setTimeout(() => w.classList.add('said'), at * 1000); });
    await say(text);
    timers.forEach(clearTimeout);
    words.forEach(w => w.classList.add('said'));
  }
  const wordSpans = text => text.split(/\s+/).filter(Boolean).map(w => h('span.ls-word', w));
  const textCls = text => (text.length > 44 ? '.long' : '');   // the longer two-sentence pages of the MC packs

  async function listenPass(entry, first) {
    const story = entry.story;
    panel.replaceChildren();
    const dots = story.pages.map(() => h('span.ls-dot'));
    const stage = h('div.ls-stage');
    panel.append(h('div.ls-story', h('div.ls-head', h('div.ls-title', story.title), h('div.ls-dots', dots)), stage));
    preload(story.pages.map(p => p.text), { profile: PROFILE });
    for (let k = 0; k < story.pages.length && alive(); k++) {
      const page = story.pages[k];
      dots.forEach((d, j) => { d.className = `ls-dot${j < k ? ' done' : j === k ? ' now' : ''}`; });
      const words = wordSpans(page.text);
      const text = h(`div.ls-text${textCls(page.text)}`, words);
      stage.replaceChildren(h('button.ls-page', { onclick: () => { sfx.tap(); say(page.text); } }, sceneEl(page.scene, 'ls-scene')), text);
      // the first picture is already there while the story is introduced
      if (k === 0) await say([first ? (listenedToday() > 3 ? S.listenResume : S.listenIntro) : S.listenMore, entry.days.length || story.review ? null : S.listenNew, S.listenStory, story.title].filter(Boolean));
      await wait(250);
      if (!alive()) return;
      await readPage(text, words, page.text);
      await wait(900);
      await goalPoint();
    }
  }

  async function checkPass(entry, first) {
    const story = entry.story;
    // a random order, so knowing the story by heart does not help: he has to listen to each sentence
    const pages = shuffle(story.pages.filter(p => p.check !== false));
    panel.replaceChildren();
    const dots = pages.map(() => h('span.ls-dot'));
    const stage = h('div.ls-stage');
    panel.append(h('div.ls-story', h('div.ls-head', h('div.ls-title', story.title), h('div.ls-dots', dots)), stage));
    if (first) await say(S.listenCheck);
    for (let k = 0; k < pages.length && alive(); k++) {
      const page = pages[k];
      dots.forEach((d, j) => { d.className = `ls-dot${j < k ? ' done' : j === k ? ' now' : ''}`; });
      // the other picture: the near miss written for this page (another page of the story only as a fallback)
      const others = story.pages.filter(p => p !== page && JSON.stringify(p.scene) !== JSON.stringify(page.scene));
      const alt = page.alt || others[Math.floor(Math.random() * others.length)]?.scene;
      await new Promise(resolve => {
        let missed = false;
        const text = h(`div.ls-text.hidden${textCls(page.text)}`, wordSpans(page.text));
        const cards = shuffle([[page.scene, true], [alt, false]].filter(([s]) => s)).map(([scene, right]) => {
          const card = h('button.ls-card', { onclick: async () => {
            if (card.classList.contains('off') || !alive()) return;
            disarm();
            if (right) {
              addCheck(!missed);
              sfx.ding();
              card.classList.add('right');
              text.classList.remove('hidden');
              await wait(900);
              resolve();
            } else {
              missed = true;
              card.classList.add('off');
              sfx.tap();
              await say(page.text);
              armIdle(() => say(page.text));
            }
          } }, sceneEl(scene, 'ls-scene'));
          return card;
        });
        stage.replaceChildren(h(`div.ls-cards.n${cards.length}`, cards),
          h('div.ls-under', h('button.mc-btn.icon', { 'aria-label': '再听一遍', onclick: () => { sfx.tap(); say(page.text); } }, spriteEl('speaker')), text,
            h('button.mc-btn.icon', { 'aria-label': '慢一点', onclick: () => { sfx.tap(); slow(page.text); } }, spriteEl('slow'))));
        say(page.text).then(() => { if (alive()) armIdle(() => say(page.text)); });
      });
      await goalPoint();
    }
    if (alive()) markHeard(entry.key);
  }

  async function shadowPass(items, first) {
    for (const [k, item] of items.entries()) {
      if (!alive()) return;
      panel.replaceChildren();
      const box = h('div.ls-shadow');
      panel.append(h('div.ls-head', h('div.ls-title', '跟读'), h('div.ls-dots', items.map((_, j) => h(`span.ls-dot${j < k ? '.done' : j === k ? '.now' : ''}`)))), box);
      if (k === 0) await say(S.listenShadow);
      await new Promise(resolve => renderShadow(box, { ...item, say: null }, {
        say, slow, profile: PROFILE, levelId: `daily/${item.level}`,
        right: () => setTimeout(resolve, 600),
      }));
      await goalPoint();
    }
  }

  // ten minutes: the check-in and its reward, then he may keep listening
  async function goalPoint() {
    if (goalShown || listenedToday() < GOAL || !alive()) return;
    goalShown = true;
    const r = finishListen();
    if (!r) return;
    paused = true;
    await new Promise(resolve => showReward(r, () => { paused = false; resolve(); }));
  }

  function showReward(r, onMore) {
    const extra = r.streakBlocks.map(s => ({ block: s.block, isNew: s.isNew, label: `磨耳朵连续 ${s.n} 天：${BLOCKS[s.block].name}` }));
    const blocks = h('div.reward-blocks', [...r.blocks.map((b, i) => [b, r.fresh[i]]), ...extra.map(s => [s.block, s.isNew])].map(([b, isNew], k) => {
      const rar = BLOCKS[b].rarity;
      return h(`div.rb.r${rar}`, { style: { animationDelay: `${0.4 + k * 0.18}s` } },
        h(`div.inv-slot.r${rar}`, iconEl(b), isNew ? h('span.new-tag', '新') : null),
        h('div.rb-name', { style: { color: RARITY[rar].color } }, BLOCKS[b].name));
    }));
    const pack = h('div.reward-pack', h('span.pack-tag', '材料包'),
      Object.entries(r.pack).map(([b, n]) => h('div.pack-item', h(`div.inv-slot.r${BLOCKS[b]?.rarity || 0}`, iconEl(b)), h('span.pack-n', `×${n}`))));
    const veil = h('div.ls-reward',
      h('div.mc-panel.reward',
        h('div.reward-title', '磨耳朵完成！'),
        h('div.bt-stars', [0, 1, 2].map(k => spriteEl('star', k < r.stars ? 'on' : 'off'))),
        h('div.chest-name', CHESTS[r.chest].name),
        h('div.streak-row', spriteEl('ear'), h('span.streak-n', `连续 ${r.streak} 天`), h('div.week-dots', listenDots())),
        blocks, pack,
        h('div.row-btns.reward-actions',
          h('button.mc-btn.icon', { 'aria-label': '回首页', onclick: () => go('#/') }, spriteEl('back')),
          h('button.mc-btn.go', { 'aria-label': '继续听', onclick: () => { veil.remove(); sfx.tap(); say(S.listenFree); onMore(); } }, spriteEl('ear')))));
    panel.append(veil);
    sfx.chest();
    say([S.listenDone, r.streak <= 12 ? S.listenCheckin(r.streak) : S.checkinMore]);
    extra.forEach((s, k) => setTimeout(() => { banner(s.block, s.label); sfx.chest(); }, 1500 + k * 1500));
  }

  for (const step of rounds(packs)) {
    if (!alive()) break;
    if (step.kind === 'listen') await listenPass(step.entry, step.first);
    else if (step.kind === 'check') await checkPass(step.entry, step.first);
    else await shadowPass(step.items, step.first);
  }
  disarm();
  stopSpeaking();
}
