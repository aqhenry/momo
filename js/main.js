import { h, wait, stageItems, fitItem, autoFit } from './ui.js';
import { store } from './store.js';
import { speak, speakSlow, stopSpeaking, preload, warmCache, clipIds, voiceMap, sfx, praise, retry } from './audio.js';
import { buildDaily, battleUI, finishDaily, showBattleReward, doneToday, weekDots, today, BOSS, buildBoss, finishBoss, hasBoss, bossArt, bossName, bossUnlocked } from './battle.js';
import { S, PRAISE, FIXED, stageDone, fixedSummary } from './phrases.js';
import { brickEl } from './growth.js';
import { BLOCKS, RARITY, blockURL, iconEl } from './blocks.js';
import { answerXP, COMBO_XP, isCombo, levelOf, levelUpDrop, openChest, CHESTS, materialPack } from './rewards.js';
import { spriteEl, spriteURL } from './sprites.js';

const HEARTS = 5;
import { picEl } from './pics.js';
import { furnaceStatus, fishStatus, workbenchAlert } from './craft.js';
import { burst, orbs, banner } from './fx.js';
import { initScene, appHeight } from './scene.js';
import { measureFont } from './pinyin.js';
import * as choice from './items/choice.js';
import * as blend from './items/blend.js';
import * as spell from './items/spell.js';
import * as stroke from './items/stroke.js';
import * as order from './items/order.js';
import { renderRead, renderTap, renderRecite } from './items/text.js';
import { renderPointRead } from './items/english.js';
import { renderCalc, renderCraft, renderPattern, renderFour } from './items/math.js';
import { renderZiCraft } from './items/hanzi.js';
import { renderWriteWord, verdictNote } from './items/write.js';
import { writings, unpack, inkEl, clearWritings, signsOf } from './writing.js';
import { render as renderMathExplore } from './items/math-explore.js';
import { renderClock } from './items/clock.js';
import { render as renderAround } from './items/around.js';
import { renderBridge, renderTeacher, renderCreate, renderMine } from './items/play.js';
import { renderShadow, renderListenPick, renderOddWord } from './items/listen.js';
import { screenListen, listenedToday, listenDoneToday, listenState, listenDots, listenPacks, packProgress, KNOW, GOAL } from './listen.js';
import { listTakes, takeBuffer, micAvailable, micDenied, micGain, louder } from './mic.js';
import { playAudioBuffer } from './audio.js';
import { renderHunt, renderLab, renderDictation, mountPaper } from './items/pinyin-challenge.js';

const ITEM_TYPES = {
  mathExplore: renderMathExplore,
  choice: choice.render,
  blend: blend.render,
  spell: spell.render,
  stroke: stroke.render,
  order: order.render,
  read: renderRead,
  tapText: renderTap,
  calc: renderCalc,
  craft: renderCraft,
  pattern: renderPattern,
  letterHunt: renderHunt,
  pinyinLab: renderLab,
  dictation: renderDictation,
  recite: renderRecite,
  four: renderFour,
  pointRead: renderPointRead,
  bridge: renderBridge,
  teacher: renderTeacher,
  create: renderCreate,
  mine: renderMine,
  shadow: renderShadow,
  listenPick: renderListenPick,
  oddWord: renderOddWord,
  clock: renderClock,
  zicraft: renderZiCraft,
  writeWord: renderWriteWord,
  around: renderAround,
};

const app = document.getElementById('app');
// keep iOS from zooming / showing callouts on long-press
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('contextmenu', e => e.preventDefault());

// ---------- data ----------
let levelIndex = null;
const levelCache = {};
async function loadIndex() {
  if (!levelIndex) levelIndex = await fetch('levels/index.json').then(r => r.json());
  return levelIndex;
}
async function loadLevel(id) {
  if (!levelCache[id]) {
    const meta = (await loadIndex()).find(l => l.id === id);
    const level = await fetch(meta?.path || `levels/${id}/level.json`).then(r => r.json());
    // a stable key per question, for the spaced review that feeds the daily dungeon (js/battle.js)
    level.stages.forEach(st => st.items.forEach((it, i) => { it._key = `${level.id}/${st.id}/${i}`; }));
    levelCache[id] = level;
  }
  return levelCache[id];
}

// ---------- daily dungeon ----------
async function screenBattle() {
  const local = location.hostname === 'localhost';
  const only = local ? new URLSearchParams(location.search).get('only') : null;   // test aid: ?only=choice
  const { level, mobs } = await buildDaily({ loadIndex, loadLevel, profile: await voiceMap('jqx-b'), only });
  if (local) window.__battle = level;
  if (!level.stages[0].items.length) { go('#/'); return; }
  await screenPlay('battle', 'daily', { level, mobs, exit: '#/', onFinish: ({ stars }) => showBattleReward(app, finishDaily(stars), { go }) });
}

// an adventure's boss (js/battle.js buildBoss), after its last stage
async function screenBoss(id) {
  const level = await loadLevel(id);
  const meta = (await loadIndex()).find(m => m.id === id);
  if (!hasBoss(level) || !bossUnlocked(level)) { go(`#/level/${id}`); return; }
  const fight = await buildBoss({ level, meta, loadLevel, profile: await voiceMap(level.audioProfile) });
  const back = `#/level/${id}`;
  await screenPlay(id, 'boss', { level: fight.level, mobs: fight.mobs, exit: back,
    onFinish: result => showBattleReward(app, finishBoss(level, result), { go, boss: { art: fight.art, back, again: `#/boss/${id}/${Date.now()}` } }) });
}

const starsText = n => '★'.repeat(n) + '☆'.repeat(3 - n);   // parent page
function levelStats(level) {
  const done = level.stages.filter(s => store.stage(level.id, s.id)?.done).length;
  const stars = level.stages.reduce((a, s) => a + (store.stage(level.id, s.id)?.stars || 0), 0);
  return { done, total: level.stages.length, stars };
}

// ---------- router ----------
function go(hash) { location.hash = hash; }
async function route() {
  stopSpeaking();
  const [, name, a, b] = location.hash.split('/');
  app.innerHTML = '';
  app.className = '';
  try {
    if (name === 'level') await screenLevel(a);
    else if (name === 'battle') await screenBattle();
    else if (name === 'listen') await screenListen(app, { loadIndex, loadLevel, go, topBar, backBtn });
    else if (name === 'boss') await screenBoss(a);
    else if (name === 'play') await screenPlay(a, b);
    else if (name === 'build') await screenBuild();
    else if (name === 'explore') await screenExplore();
    else if (name === 'book') screenBook();
    else if (name === 'craft') await screenCraft();
    else if (name === 'parent') await screenParent();
    else if (name === 'paper') await screenPaper(a);
    else await screenHome();
  } catch (e) {
    console.error(e);
    app.append(h('div.screen.center', h('div.mc-panel', '出错了：' + e.message, h('div.row-btns', h('button.mc-btn', { onclick: () => go('#/') }, '回首页')))));
  }
}
window.addEventListener('hashchange', route);

function topBar(left, title, right) {
  return h('div.topbar', h('div.tb-left', left), h('div.tb-title', title), h('div.tb-right', right));
}
const iconBtn = (sprite, onclick) => h('button.mc-btn.icon', { onclick: () => { sfx.tap(); onclick(); } }, spriteEl(sprite));
const backBtn = (hash, sprite = 'back') => iconBtn(sprite, () => go(hash));
const starRow = (n, cls = '') => h(`div${cls}`, [0, 1, 2].map(k => spriteEl(k < n ? 'star' : 'star_off')));

function invCount() {
  return Object.values(store.state.inventory).reduce((a, b) => a + b, 0);
}

// Player level from all XP ever earned (Minecraft-style level number over a green bar).
function playerXP() {
  const { level, into, need } = levelOf(store.state.xp || 0);
  return h('div.home-xp', h('div.xp', h('div.xp-fill', { style: { width: `${(into / need) * 100}%` } }), h('div.xp-ticks'), h('div.xp-level', String(level))));
}

// ---------- home ----------
const SPLASHES = ['拼音小矿工！', '攒经验，开宝箱！', '钻石在等你！', '今天也要加油！', '方块越多越好玩！', '声调要读准！'];

async function screenHome() {
  const levels = await loadIndex();
  const latest = levels[0];

  const gear = h('button.gear', spriteEl('gear'));
  let timer;
  gear.addEventListener('pointerdown', () => { timer = setTimeout(() => go('#/parent'), 1500); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => gear.addEventListener(ev, () => clearTimeout(timer)));

  const rows = await Promise.all(levels.map(async meta => {
    const lv = await loadLevel(meta.id);
    const st = levelStats(lv);
    return h('button.world-row', { onclick: () => { sfx.tap(); go(`#/level/${meta.id}`); } },
      iconEl(meta.block || 'grass'),
      h('div.wr-text',
        h('div.wr-tag', meta.chapter ? `第${cnNumber(meta.chapter)}大关 · ${meta.subject}` : meta.subject),
        h('div.wr-title', meta.title),
        h('div.wr-sub', meta.subtitle || '')),
      h('div.wr-progress', h('div', spriteEl('star'), ` ${st.stars}`), h('div', `${st.done}/${st.total}关`)));
  }));

  // the four kinds of block he owns most, for the build button preview
  const owned = Object.entries(store.state.inventory).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([t]) => t);
  const preview = [...new Set([...owned.sort((a, b) => BLOCKS[b].rarity - BLOCKS[a].rarity), 'grass', 'toy_red', 'diamond', 'planks'])].slice(0, 4);

  app.append(
    h('div.screen.home',
      gear,
      h('div.logo-wrap',
        h('h1.logo', '墨然的方块世界'),
        h('div.splash', SPLASHES[Math.floor(Math.random() * SPLASHES.length)])),
      h('div.home-main',
        h('div.mc-panel.worlds', h('div.panel-title', '冒险任务'), h('div.world-list', rows)),
        h('div.home-side',
          h(`button.mc-btn.daily-btn${doneToday() ? '.done' : ''}`, { onclick: () => { sfx.tap(); go(`#/battle/${Date.now()}`); } },
            picEl(`art:${BOSS}`, 'daily-boss'),
            h('div.daily-text', h('div.daily-title', '每日副本'),
              h('div.daily-sub', spriteEl('flame'), doneToday() ? `今天完成了 · 连续 ${store.state.daily.streak} 天` : `连续 ${store.state.daily?.streak || 0} 天`),
              h('div.week-dots', weekDots())),
            doneToday() ? h('span.daily-check', spriteEl('check')) : h('span.alert-dot', '!')),
          h(`button.mc-btn.daily-btn.listen-btn${listenDoneToday() ? '.done' : ''}`, { onclick: () => { sfx.tap(); go(`#/listen/${Date.now()}`); } },
            h('div.listen-ear', spriteEl('ear')),
            h('div.daily-text', h('div.daily-title', '每日磨耳朵'),
              h('div.daily-sub', spriteEl('ear'), listenDoneToday() ? `完成 · 连续 ${listenState().streak} 天` : `今天 ${Math.floor(listenedToday() / 60)}/${GOAL / 60} 分钟`),
              h('div.week-dots', listenDots())),
            listenDoneToday() ? h('span.daily-check', spriteEl('check')) : h('span.alert-dot', '!')),
          latest ? h('button.mc-btn.big.go', { onclick: () => { sfx.tap(); go(`#/level/${latest.id}`); } }, '开始冒险') : null,
          h('div.mc-panel',
            h('div.build-preview', preview.map(t => iconEl(t))),
            h('div.inv-count', `背包 ${invCount()} 个方块`),
            playerXP(),
            h('div.row-btns',
              h('button.mc-btn', { onclick: () => { sfx.tap(); go('#/build'); } }, '我的建造'),
              h('button.mc-btn', { onclick: () => { sfx.tap(); go('#/explore'); } }, '探索世界'),
              h('button.mc-btn.has-alert', { onclick: () => { sfx.tap(); go('#/craft'); } }, '工作台', workbenchAlert() ? h('span.alert-dot', '!') : null),
              h('button.mc-btn', { onclick: () => { sfx.tap(); go('#/book'); } }, '图鉴')))))));
}

// ---------- level map ----------
async function screenLevel(id) {
  const level = await loadLevel(id);
  const st = levelStats(level);
  const nextIdx = level.stages.findIndex(s => !store.stage(id, s.id)?.done);
  // opening an adventure: make sure its voice clips are on the device (only missing ones are downloaded)
  if (navigator.serviceWorker?.controller) clipIds(levelTexts(level), level.audioProfile).then(warmCache).catch(() => {});

  const board = h('div.map-board');
  const nodes = level.stages.map((s, i) => {
    const p = store.stage(id, s.id);
    const tex = p?.done ? 'gold' : i === nextIdx ? 'grass' : 'stone';
    // growth: a stage he left halfway shows how far he got (it continues from there)
    const run = level.rewardPolicy === 'growth' ? store.run(`${id}/${s.id}`) : null;
    const block = h('div.node-block', { style: { backgroundImage: `url(${blockURL(tex)})` } },
      picEl(s.icon || 'sprite:pickaxe'), h('span.node-num', String(i + 1)),
      run ? h('span.node-run', `${Math.min(run.pos, s.items.length)}/${s.items.length}`) : null);
    return h(`button.node${p?.done ? '.done' : ''}${i === nextIdx ? '.next' : ''}`,
      { onclick: () => { sfx.tap(); go(`#/play/${id}/${s.id}`); } },
      block, h('div.node-sign', s.title), p?.done ? starRow(p.stars, '.node-stars') : h('div.node-stars'));
  });
  // the adventure's boss after the last stage: locked until every stage is finished
  if (hasBoss(level)) {
    const art = bossArt(level, (await loadIndex()).find(m => m.id === id));
    const p = store.stage(id, 'boss'), open = nextIdx === -1;
    const block = h('div.node-block', { style: { backgroundImage: `url(${blockURL(p?.done ? 'gold' : open ? 'nether_bricks' : 'stone')})` } },
      picEl(`art:${art}`), open ? null : h('span.node-lock', spriteEl('lock')));
    nodes.push(h(`button.node.boss-node${p?.done ? '.done' : ''}${open && !p?.done ? '.next' : ''}${open ? '' : '.locked'}`,
      { onclick: () => { sfx.tap(); if (open) go(`#/boss/${id}/${Date.now()}`); else speak(S.bossLocked, { profile: level.audioProfile }); } },
      block, h('div.node-sign', bossName(art)), p?.done ? starRow(p.stars, '.node-stars') : h('div.node-stars')));
  }
  board.append(...nodes);

  app.append(h('div.screen',
    topBar(backBtn('#/'), h('div.plate', spriteEl('map'), level.title), h('div.plate', spriteEl('star'), `${st.stars}/${st.total * 3}`)),
    level.note ? h('div.map-note.plate', level.note) : null,
    level.paperStage ? h('div.map-practice', h('button.mc-btn.small', { onclick: () => go(`#/paper/${id}`) }, spriteEl('speaker'), '纸上听写')) : null,
    board));

  // snake path: rows left→right, then right→left
  const layout = () => {
    const w = board.clientWidth;
    // a long adventure gets six in a row when they fit, so that the boss stays on the first screen
    const cols = nodes.length > 15 && w >= 1080 ? 6 : Math.max(3, Math.min(5, Math.floor(w / 210)));
    const rowH = 200;
    const pts = nodes.map((n, i) => {
      const r = Math.floor(i / cols), c = i % cols;
      const col = r % 2 ? cols - 1 - c : c;
      const x = (col + 0.5) * w / cols, y = 80 + r * rowH;
      n.style.left = `${x}px`;
      n.style.top = `${y}px`;
      return [x, y];
    });
    board.style.height = `${80 + Math.ceil(nodes.length / cols) * rowH}px`;
    const d = 'M' + pts.map(([x, y]) => `${x} ${y}`).join(' L');
    board.querySelector('svg')?.remove();
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.classList.add('map-path');
    svg.innerHTML = `<path d="${d}" stroke="#3b2a14" stroke-width="34"/><path d="${d}" stroke="#9b6b43" stroke-width="26"/><path d="${d}" stroke="#b98b5c" stroke-width="8" stroke-dasharray="10 18"/>`;
    board.prepend(svg);
  };
  layout();
  const onResize = () => { if (board.isConnected) layout(); else removeEventListener('resize', onResize); };
  addEventListener('resize', onResize);
  nodes[nextIdx === -1 ? nodes.length - 1 : nextIdx]?.scrollIntoView({ block: 'center' });
  if (nextIdx === 0 && level.intro) setTimeout(() => { if (board.isConnected) speak(level.intro, { profile: level.audioProfile }); }, 300);
}

// ---------- play ----------
// opts (daily dungeon, js/battle.js): { level, mobs, onFinish } — a generated one-stage level fought as a battle
async function screenPlay(levelId, stageId, opts = {}) {
  const here = location.hash;
  const level = opts.level || await loadLevel(levelId);
  const ui = opts.mobs ? battleUI(opts.mobs) : null;
  const stageIdx = level.stages.findIndex(s => s.id === stageId);
  const stage = level.stages[stageIdx];
  const practice = level.rewardPolicy === 'practice';
  // challenge: hearts, at most two tries per question, a missed question returns once at the end,
  // stars and chest from first-try accuracy, no hearts left = stage failed (see CLAUDE.md)
  const challenge = level.rewardPolicy === 'challenge';
  // growth (js/growth.js, default for new adventures): no hearts, no failing; a wrong answer cracks the question's
  // block, hints come first, then the answer is shown and he does the question again himself; put right = gold.
  // Every answer is saved, so leaving and coming back continues the stage.
  const growth = level.rewardPolicy === 'growth';
  const kid = practice || challenge || growth;     // child-friendly play screen (icons, pause, tap guards)
  const easy = practice || growth;                 // every completed answer counts in full (XP, combos)

  // a growth stage in progress (not battles): same question order, answers, cracks and gold blocks as he left them
  const runKey = `${levelId}/${stageId}`;
  const keepRun = growth && !opts.mobs;
  let run = keepRun ? store.run(runKey) : null;
  if (run && (run.order?.length !== stage.items.length || run.order.some(k => !stage.items[k]) || Date.now() - run.at > 21 * 864e5)) {
    store.clearRun(runKey); run = null;
  }
  const items = run ? run.order.map(k => stage.items[k]) : [...stageItems(stage)];
  const baseTotal = items.length;
  const say = (text, options = {}) => speak(text, { ...options, profile: level.audioProfile });
  const slots = stage.items.map(() => h('div.hb-slot'));
  const hotbar = h('div.hotbar', slots);
  let hearts = HEARTS;
  const heartRow = h('div.hearts', Array.from({ length: HEARTS }, () => spriteEl('heart')));
  const paintHearts = () => [...heartRow.children].forEach((el, k) => {
    el.style.backgroundImage = `url(${spriteURL(k < hearts ? 'heart' : 'heart_off')})`;
  });
  const xpFill = h('div.xp-fill');
  const xpLevel = h('div.xp-level', '0');
  const paintXP = () => {
    const { level: lv, into, need } = levelOf(store.state.xp || 0);
    xpFill.style.width = `${(into / need) * 100}%`;
    xpLevel.textContent = String(lv);
  };
  paintXP();
  const xp = h('div.xp', xpFill, h('div.xp-ticks'), xpLevel);
  const body = h('div.item-body');
  autoFit(body);
  if (kid) app.classList.add('child-practice');
  // Ignore carry-over taps during a transition and accidental rapid double taps.
  let tapAfter = 0;
  body.addEventListener('click', event => {
    if (!kid || !event.target.closest('button')) return;
    const now = performance.now();
    if (now < tapAfter) { event.preventDefault(); event.stopImmediatePropagation(); return; }
    tapAfter = now + 240;
  }, true);
  app.append(h('div.screen',
    topBar(kid ? iconBtn('back', pause) : backBtn(`#/level/${levelId}`, 'cross'), ui ? ui.arena : h('div.plate', picEl(stage.icon || 'sprite:pickaxe'), stage.title),
      h('button.mc-btn.icon', { 'aria-label': '再听一次', onclick: () => say(current?._ask || current?.say || '') }, spriteEl('speaker'))),
    h('div.play-wrap',
      h('div.mc-panel.play-panel', body),
      h('div.hud', challenge ? (ui ? h('div.bt-hud', ui.player, heartRow) : heartRow) : ui ? h('div.bt-hud', ui.player) : null, xp, hotbar))));

  let current = null;
  let firstTry = 0;
  let streak = 0;   // first-try answers in a row
  let fixedCount = 0;   // growth: questions put right after a mistake
  let mistakes = [];
  const earned = [];
  const qstate = [];    // per question: { attempts, reveals } (kept when a question is shown again)
  const bricks = [];    // growth: per question { s: 'stone' | 'gold' | 'crack', c: cracks }
  let paused = false, pendingNext = null, cooldownTimer = null;
  let startAt = 0;
  if (run) {
    ({ firstTry, fixedCount, streak } = run);
    mistakes = run.mistakes || [];
    run.bricks.forEach((b, k) => { if (b) { bricks[k] = b; paintBrick(k); } });
    if (run.cur) qstate[run.cur.i] = { attempts: run.cur.attempts, reveals: run.cur.reveals };
    startAt = Math.min(run.pos, items.length - 1);
  }
  // the hearts rule is explained once per adventure (until a stage of it is finished), not before every stage
  const explainHearts = challenge && !ui && !level.stages.some(s => store.stage(levelId, s.id)?.done);
  const explainGrowth = growth && !ui && !run && !level.stages.some(s => store.stage(levelId, s.id)?.done);

  function saveRun(pos, cur = null) {
    if (!keepRun) return;
    store.saveRun(runKey, {
      order: items.map(it => stage.items.indexOf(it)), pos, cur,
      firstTry, fixedCount, streak, mistakes, bricks: [...bricks].map(b => b || null),
    });
  }
  function paintBrick(k) {
    const b = bricks[k];
    const now = slots[k].classList.contains('now');
    slots[k].className = `hb-slot gblock-slot${now ? ' now' : ''}`;
    slots[k].replaceChildren(brickEl(b.s, b.c, k));
  }

  function pause() {
    if (paused) return;
    paused = true;
    const overlay = h('div.practice-pause', h('div.mc-panel',
      h('div.challenge-title', '休息一下？'),
      growth && !ui ? h('div.pause-saved', spriteEl('check'), '进度已保存，下次接着玩') : null,
      h('div.pause-actions',
        h('button.mc-btn.go', { onclick: () => {
          paused = false; overlay.remove(); tapAfter = performance.now() + 450;
          if (pendingNext) { const resume = pendingNext; pendingNext = null; resume(); }
          else say(current?.say);
        } }, spriteEl('forward'), '继续玩'),
        h('button.mc-btn', { onclick: () => go(opts.exit || `#/level/${levelId}`) }, spriteEl('map'), opts.exit === '#/' ? '回首页' : '回地图'))));
    app.append(overlay);
    say(growth && !ui ? S.growSaved : level.speech?.pause);
  }

  // again: the same question shown fresh after its answer was shown (growth), to do it himself
  async function show(i, again = false) {
    current = items[i];
    tapAfter = performance.now() + 450;
    body.innerHTML = '';
    // every question starts from a clean panel: classes an item type adds (write-body, four-body, …) must not leak
    body.className = 'item-body';
    body.style.zoom = '';
    void body.offsetWidth; body.classList.add('enter');
    if (!kid && current.source) body.append(h('div.item-source', current.source));
    if (!kid && stage.note) body.append(h('div.challenge-note', stage.note));
    slots.forEach((s, k) => s.classList.toggle('now', k === i));
    const q = (qstate[i] ||= { attempts: 0, reveals: 0 });
    let attempts = q.attempts, since = 0, solved = false;   // since: wrong tries since it was last shown fresh
    const limit = triesFor(current, growth);
    // the syllable a tone question is about, played on its own and clearly shaped (see tools/tone_build.py)
    // a daily-dungeon question keeps the settings of the adventure it came from (writing pad, letter bank, tones)
    const src = current._src || level;
    const speech = { ...level.speech, ...src.speech };
    const snd = src.toneSounds && current.sound ? `♪${current.sound}` : null;
    const pre = ui?.show(i);            // a new monster (or the boss) arriving
    current._ask = [current.say, snd, snd].flat(3);
    const ctx = {
      practice,
      challenge,
      growth,
      write: src.inputMode === 'write',
      dictation: src.dictation,
      toneSounds: !!src.toneSounds,
      speech,
      say: (t, fallback) => say(t, { fallback }),
      slow: t => speakSlow(t, { profile: level.audioProfile }),
      profile: level.audioProfile,
      levelId: current._key ? current._key.split('/').slice(0, 2).join('/') : levelId,
      // a slip that is not an answer (tapping ahead while point-reading, repeating an equation): a gentle hint, no heart
      nudge(hint) {
        if (solved) return;
        sfx.tap();
        if (hint) say(hint);
      },
      wrong(got, hint) {
        if (solved) return;
        attempts++; since++;
        q.attempts = attempts;
        mistakes.push({ q: current.q || [current.say].flat(3).join(' '), got: String(got ?? '') });
        if (growth) {
          // the block cracks a little more; no buzzer, no hearts, a short visible pause
          bricks[i] = { s: 'crack', c: Math.min(3, attempts) };
          paintBrick(i);
          slots[i].firstChild.animate([{ transform: 'none' }, { transform: 'translateX(-4px) rotate(-6deg)' }, { transform: 'translateX(4px) rotate(5deg)' }, { transform: 'none' }], { duration: 300 });
          sfx.crack();
          ui?.wrong(true);
          saveRun(i, { i, attempts, reveals: q.reveals });
          if (hint === null) return;            // a slip recorded quietly (e.g. extra strokes in handwriting)
          tapAfter = performance.now() + 700;
          body.classList.add('cooldown');
          clearTimeout(cooldownTimer);
          cooldownTimer = setTimeout(() => body.classList.remove('cooldown'), 700);
          if (since >= limit) showAnswer();
          else say([hint || retry(), snd]);
          return;
        }
        if (!challenge) {
          if (hint !== null) { (practice ? sfx.tap : sfx.wrong)(); say([hint || retry(), snd]); }
          return;
        }
        sfx.wrong();
        ui?.wrong();
        tapAfter = performance.now() + 1200;      // think before the next tap
        // show the pause: inputs dim and ignore touches until it is over (a tap that does nothing looks broken)
        body.classList.add('cooldown');
        clearTimeout(cooldownTimer);
        cooldownTimer = setTimeout(() => body.classList.remove('cooldown'), 1200);
        hearts--;
        paintHearts();
        heartRow.classList.remove('hurt'); void heartRow.offsetWidth; heartRow.classList.add('hurt');
        if (hearts <= 0) { solved = true; fail(); return; }
        if (attempts >= limit) reveal();
        else say([hint || retry(), snd]);
      },
      async right(after) {
        if (solved || !body.isConnected) return;
        solved = true;
        const first = attempts === 0 && !current._redo;
        if (first) firstTry++;
        ui?.right(first);
        if (!current._redo) store.recordItem(current._key, first, today());   // spaced review (js/battle.js)
        if (easy || first) streak++; else streak = 0;
        // XP instead of a block per answer; a full XP bar (level-up) gives one block.
        let gain = answerXP(current, easy || first);
        if (challenge && current._redo) gain = 1;
        const combo = (easy || first) && isCombo(streak);
        if (combo) gain += COMBO_XP;
        const before = levelOf(store.state.xp || 0).level;
        const smelting = furnaceStatus() && !furnaceStatus().ready;
        const fishing = fishStatus() && !fishStatus().ready;
        store.addXP(gain);
        if (smelting && furnaceStatus().ready) setTimeout(() => { if (body.isConnected) { banner('furnace', '熔炉烧好啦！去工作台取出来'); sfx.chest(); } }, 1600);
        else if (fishing && fishStatus().ready) setTimeout(() => { if (body.isConnected) { banner('prismarine', '鱼上钩啦！去工作台收竿'); sfx.chest(); } }, 1600);
        const nowLevel = levelOf(store.state.xp).level;
        const ups = [];
        for (let k = before; k < nowLevel; k++) {
          const block = levelUpDrop(level.blockSet);
          ups.push({ block, isNew: store.addBlock(block) });
          earned.push(block);
        }
        sfx.right();
        orbs(xp, undefined, 4 + gain * 2);
        const mended = growth && attempts > 0;
        if (growth) {
          // a block in the hotbar for every question: plain stone, or gold-veined where he put a mistake right
          bricks[i] = { s: mended ? 'gold' : 'stone', c: Math.min(3, attempts) };
          paintBrick(i);
          slots[i].append(h('span.xp-gain', `+${gain}`));
          if (mended) {
            fixedCount++;
            store.bump('fixed');
            const r = slots[i].getBoundingClientRect();
            setTimeout(() => { sfx.mend(); burst('gold', { x: r.left + r.width / 2, y: r.top + r.height / 2 }, 14); }, 250);
          }
          saveRun(i + 1);
        } else {
          slots[i].innerHTML = '';
          slots[i].className = 'hb-slot xp-done';
          slots[i].append(spriteEl('orb'), h('span.xp-gain', `+${gain}`));
        }
        setTimeout(() => { paintXP(); sfx.place(); }, 750);
        ups.forEach(({ block, isNew }, k) => setTimeout(() => {
          if (!body.isConnected) return;
          sfx.chest();
          burst(block, undefined, 18);
          banner(block, `升级啦！${BLOCKS[block].name}${isNew ? '（新）' : ''}`);
        }, 900 + k * 1400));
        const lines = [mended ? FIXED[Math.floor(Math.random() * FIXED.length)] : praise(level.blockSet), snd, after];
        if (combo) lines.push(practice ? level.speech.combo : S.combo);
        if (ups.length) lines.push(S.levelUp);
        await say(lines);
        await wait(350);
        if (!body.isConnected || location.hash !== here) return;
        advance(i);
      },
    };
    // a missed question in challenge mode: show and say the answer, then move on; it comes back once at the end
    async function reveal() {
      solved = true;
      body.classList.add('revealed');
      let demo = null;
      try { demo = ctx.reveal?.(); } catch (e) { console.error(e); }
      ui?.missed();
      if (!current._redo) store.recordItem(current._key, false, today());
      slots[i].className = 'hb-slot missed';
      slots[i].replaceChildren(spriteEl('cross'));
      const again = !current._redo;
      if (again) {
        items.push({ ...current, _redo: true });
        const slot = h('div.hb-slot.redo');
        slots.push(slot);
        hotbar.append(slot);
      }
      await say([again ? S.reveal : S.revealLast, snd, current.after]);
      await Promise.resolve(demo).catch(() => {});
      await wait(600);
      if (!body.isConnected || location.hash !== here) return;
      advance(i);
    }
    // growth: the hints did not help, so show the answer, then the same question comes back fresh for him to do.
    // After two showings the block stays cracked for now (the daily dungeon brings the question back).
    async function showAnswer() {
      solved = true;
      body.classList.add('revealed');
      let shown = false;
      let demo = null;            // 听写 writes the answer stroke by stroke: wait for it
      try { if (ctx.reveal) { demo = ctx.reveal(); shown = true; } } catch (e) { console.error(e); }
      q.reveals++;
      const again = q.reveals <= 2;
      saveRun(again ? i : i + 1, again ? { i, attempts, reveals: q.reveals } : null);
      await say([shown ? S.growShow : null, snd, current.after]);
      await Promise.resolve(demo).catch(() => {});
      await wait(again ? 900 : 500);
      if (!body.isConnected || location.hash !== here) return;
      if (again) {
        const redo = () => show(i, true);
        if (paused) pendingNext = redo; else redo();
        return;
      }
      ui?.missed();
      if (!current._redo) store.recordItem(current._key, false, today());
      await say(S.growLater);
      if (!body.isConnected || location.hash !== here) return;
      advance(i);
    }
    preload(itemTexts(current), { profile: level.audioProfile });
    ITEM_TYPES[current.type](body, current, ctx);
    fitItem(body);      // shrink it if it does not fit (js/ui.js), instead of cutting it off
    if (growth && bricks[i]?.s === 'crack') paintBrick(i);     // a question he left with cracks: they are still there
    setTimeout(() => {
      if (!body.isConnected || current !== items[i] || paused) return;
      if (again) { say([S.growTry, ...current._ask]); return; }
      if (ui && i === 0) { say([S.battleStart, pre, ...current._ask]); return; }
      if (explainHearts && i === 0) { say([S.challengeIntro, ...current._ask]); return; }
      if (explainGrowth && i === 0) { say([S.growIntro, ...current._ask]); return; }
      if (run && i === startAt) { say([S.growResume, pre, ...current._ask]); return; }
      // 听写 is explained before the word, so the word is the last thing he hears
      if (current.type === 'writeWord' && !wroteBefore) { wroteBefore = true; say([pre, S.wwGuide, ...current._ask]); return; }
      if (current._redo && !items[i - 1]?._redo) { say([S.redo, ...current._ask]); return; }
      const prev = items[i - 1];
      const guide = kid && (i === 0 || prev.type !== current.type || (['clock', 'around'].includes(current.type) && prev.mode !== current.mode))
        ? current.type === 'dictation' ? speech.letters : current.type === 'pinyinLab' ? speech.labGuide
          : current.type === 'around' ? (current.mode === 'shadow' ? S.arSunGuide : S.arPlaceGuide)
          : current.type === 'clock' && current.mode === 'set' ? S.clockSetGuide
          : current.type === 'clock' && current.mode === 'turn' ? S.clockTurnGuide
          : src.inputMode === 'write' && current.type === 'clock' && current.mode === 'write' ? speech.write
          : src.inputMode === 'write' && (i === 0 || prev._src !== src) && ['calc', 'craft'].includes(current.type) ? speech.write : null
        : null;
      say([pre, ...current._ask, guide]);
    }, 350);
  }

  function advance(i) {
    const next = () => { if (i + 1 < items.length) show(i + 1); else finish(); };
    if (paused) pendingNext = next;
    else next();
  }

  // out of hearts: the stage is not finished and gives no chest; the XP he earned stays
  function fail() {
    stopSpeaking();
    const overlay = h('div.practice-pause', h('div.mc-panel.fail-panel',
      h('div.fail-hearts', Array.from({ length: HEARTS }, () => spriteEl('heart_off'))),
      h('div.challenge-title', '生命值用完了'),
      h('div.pause-actions',
        h('button.mc-btn.go', { onclick: () => { overlay.remove(); route(); } }, spriteEl('forward'), '再挑战'),
        h('button.mc-btn', { onclick: () => go(opts.exit || `#/level/${levelId}`) }, spriteEl("map"), opts.exit === '#/' ? '回首页' : '回地图'))));
    setTimeout(() => { if (body.isConnected) { app.append(overlay); say(S.outOfHearts); } }, 900);
  }

  function finish() {
    const total = baseTotal;
    const rate = firstTry / total;
    // growth: finishing (with the mistakes put right) is full marks; first-try numbers stay for the parent page
    const stars = easy ? 3 : rate >= 0.9 ? 3 : rate >= 0.7 ? 2 : 1;
    if (opts.onFinish) { opts.onFinish({ stars, firstTry, total, mistakes, fixed: growth ? fixedCount : undefined }); return; }
    const replay = !!store.stage(levelId, stageId)?.done;
    if (keepRun) store.clearRun(runKey);
    store.finishStage(levelId, stageId, { stars, firstTry, total, mistakes, fixed: growth ? fixedCount : undefined });
    const chest = openChest(stars, practice ? false : replay, level.blockSet);
    const fresh = chest.blocks.map(b => store.addBlock(b));
    const pack = materialPack(stars);
    for (const [b, n] of Object.entries(pack)) store.addBlock(b, n);
    // one-time achievement blocks: every listed stage of this adventure finished
    const achieved = (level.achievements || [])
      .filter(a => a.stages.every(id => store.stage(levelId, id)?.done) && store.achieve(a.id))
      .map(a => ({ ...a, isNew: store.addBlock(a.block) }));
    showReward(level, stageIdx, stars, chest, fresh, earned, practice ? false : replay, achieved, pack, growth ? { bricks: [...bricks], fixed: fixedCount } : null);
  }

  // test aid (localhost): jump to any question, used by test/layout_audit.js
  if (location.hostname === 'localhost') window.__play = { show: k => show(k), items, stopSpeaking };
  if (run && run.pos >= items.length) finish();     // he left during the last answer's praise
  else show(startAt);
}

let wroteBefore = false;      // 听写 explained since the app was opened

// Everything an item might say, so its clips are fetched before they're needed.
function itemTexts(it) {
  const opts = (it.options || []).map(o => (typeof o === 'string' ? o : o.say || o.text));
  // the new play types' own lines (js/items/play.js): bridge planks, homework lines to correct, words to make
  const parts = [...(it.steps || []), ...(it.lines || []).filter(l => typeof l === 'object'), ...(it.blocks || []), ...(it.tiles || []).filter(t => typeof t === 'object')].flatMap(p => [p.say, p.after, p.hint, p.ask]);
  return [it.say, it.after, it.hint, it.text, it.heard, ...(it.build || []), it.prompt?.picSay, it.read, it.sound && `♪${it.sound}`, ...(it.strokes || []), ...(it.pieces || []), ...opts, ...parts, ...(it.words || []), ...Object.values(it.tips || {}), ...PRAISE, ...FIXED];
}

// How many wrong tries a question gets in challenge mode before its answer is shown. A choice never gets
// so many that eliminating options would leave only the right one.
// In growth mode the answer is shown and the question done again, so a choice may use its second try.
// A bridge never shows its answer: each plank's wrong options simply grey out.
function triesFor(it, growth = false) {
  if (it.type === 'bridge' || it.type === 'shadow' || (it.type === 'clock' && it.mode === 'turn')) return Infinity;
  if (it.type === 'clock' && it.mode === 'hand') return 1;      // two hands: a second try would be a giveaway
  if (it.type === 'listenPick') return growth ? Math.min(2, it.options.length - 1) : Math.max(1, Math.min(2, it.options.length - 2));
  if (it.type === 'oddWord') return 3;
  if (it.type === 'choice') return growth ? Math.min(2, it.options.length - 1) : Math.max(1, Math.min(2, it.options.length - 2));
  if (it.type === 'teacher') return 4;
  if (['letterHunt', 'dictation', 'writeWord', 'pointRead', 'order', 'four', 'mine', 'create', 'around'].includes(it.type)) return 3;
  return 2;
}

function showReward(level, stageIdx, stars, chest, fresh, earned, replay, achieved = [], pack = {}, grown = null) {
  const next = level.stages[stageIdx + 1];
  const signs = signsOf(level.stages[stageIdx].items.filter(it => it.type === 'writeWord').map(it => it.word));
  const practice = ['practice', 'challenge', 'growth'].includes(level.rewardPolicy);
  app.innerHTML = '';
  const kind = chest.kind === 'wood' ? 'chest' : `chest_${chest.kind}`;
  const chestIcon = spriteEl(kind, `chest ${chest.kind}`);
  const stars3 = starRow(stars, '.reward-stars');
  const blocks = h('div.reward-blocks');
  const best = Math.max(...chest.blocks.map(b => BLOCKS[b].rarity));
  const btns = practice ? h('div.row-btns.reward-actions',
    h('button.mc-btn.icon', { 'aria-label': '回地图', onclick: () => go(`#/level/${level.id}`) }, spriteEl('map')),
    h('button.mc-btn.go', { 'aria-label': next ? '下一关' : '去建造', onclick: () => go(next ? `#/play/${level.id}/${next.id}` : '#/build') }, spriteEl(next ? 'forward' : 'bricks')),
    next ? h('button.mc-btn.icon', { 'aria-label': '去建造', onclick: () => go('#/build') }, spriteEl('bricks')) : null)
    : h('div.row-btns',
    h('button.mc-btn', { onclick: () => go(`#/level/${level.id}`) }, spriteEl('map'), '回地图'),
    h('button.mc-btn', { onclick: () => go('#/build') }, spriteEl('bricks'), '去建造'),
    next ? h('button.mc-btn.go', { onclick: () => go(`#/play/${level.id}/${next.id}`) }, '下一关') : null);
  btns.style.visibility = 'hidden';
  [...stars3.children].forEach((s, k) => { s.style.animationDelay = `${0.2 + k * 0.25}s`; });

  app.append(h('div.dim'), h('div.screen.center',
    h(`div.mc-panel.reward.best${best}`,
      h('div.reward-title', '过关啦！'),
      stars3,
      h('div.chest-wrap', h('div.rays'), chestIcon),
      h('div.chest-name', CHESTS[chest.kind].name + (replay ? '（重玩）' : '')),
      blocks,
      Object.keys(pack).length ? h('div.reward-pack', h('span.pack-tag', '材料包'),
        Object.entries(pack).map(([b, n]) => h('div.pack-item', h(`div.inv-slot.r${BLOCKS[b]?.rarity || 0}`, iconEl(b)), h('span.pack-n', `×${n}`)))) : null,
      achieved.length ? h('div.reward-ach', achieved.map(a => h('div.ach-card.got',
        h(`div.inv-slot.r${BLOCKS[a.block].rarity}`, iconEl(a.block)),
        h('div.ach-text', h('div.craft-name', { style: { color: RARITY[BLOCKS[a.block].rarity].color } }, BLOCKS[a.block].name), h('div.ach-title', `成就：${a.title}`))))) : null,
      // growth: the row of blocks he built in this stage; the gold-veined ones are the mistakes he put right
      grown?.bricks.length ? h('div.reward-bricks',
        h('div.rbk-row', grown.bricks.map((b, k) => b ? brickEl(b.s, b.c, k) : null)),
        grown.fixed ? h('div.rbk-cap', spriteEl('check'), `金砖 ${grown.fixed} 块：你改正的地方`) : null) : null,
      // 听写: the words he wrote right, in his own hand, on wooden signs
      signs.length ? h('div.reward-signs', signs.map(cells => h('div.sign', cells.map(c => inkEl(c, signs.length > 6 ? 38 : 46, { color: '#2a1a0c' }))))) : null,
      h('div.reward-sub', `这一关一共得到 ${earned.length + chest.blocks.length + achieved.length + Object.values(pack).reduce((a, n) => a + n, 0)} 个方块`),
      btns)));
  // many rewards at once (signs, achievements, gold blocks): shrink the panel rather than cut it off
  const panel = blocks.closest('.reward');
  const fitReward = () => { panel.style.zoom = ''; const k = (appHeight() - 16) / panel.offsetHeight; if (k < 1) panel.style.zoom = Math.floor(k * 100) / 100; };
  fitReward();
  const lines = [stageDone(stars)];
  if (grown?.fixed) lines.push(grown.fixed <= 12 ? fixedSummary(grown.fixed) : FIXED[1]);
  if (replay) lines.push(S.replayChest);
  speak(lines, { profile: level.audioProfile });
  for (let k = 0; k < stars; k++) setTimeout(() => sfx.tap(), 200 + k * 250);

  // chest shakes, pops open, blocks drop into slots (rarest last)
  setTimeout(() => {
    chestIcon.style.backgroundImage = `url(${spriteURL(kind + '_open')})`;
    chestIcon.classList.add('open');
    if (best >= 3) chestIcon.parentElement.classList.add('glow');
    sfx.chest();
    const r = chestIcon.getBoundingClientRect();
    const order = chest.blocks.map((b, i) => i).sort((a, b) => BLOCKS[chest.blocks[a]].rarity - BLOCKS[chest.blocks[b]].rarity);
    burst(chest.blocks[order.at(-1)], { x: r.left + r.width / 2, y: r.top + r.height / 3 }, 18);
    order.forEach((i, k) => {
      const b = chest.blocks[i], rar = BLOCKS[b].rarity;
      blocks.append(h(`div.rb.r${rar}`, { style: { animationDelay: `${k * 0.18}s` } },
        h(`div.inv-slot.r${rar}`, iconEl(b), fresh[i] ? h('span.new-tag', '新') : null),
        h('div.rb-name', { style: { color: RARITY[rar].color } }, BLOCKS[b].name)));
    });
    fitReward();
    btns.style.visibility = '';
    if (achieved.length) {
      setTimeout(() => {
        if (!blocks.isConnected) return;
        achieved.forEach((a, k) => setTimeout(() => { banner(a.block, `成就达成：${BLOCKS[a.block].name}`); sfx.chest(); }, k * 1500));
        speak(S.achieve, { profile: level.audioProfile });
      }, 600);
    } else if (best >= 3) setTimeout(() => { if (blocks.isConnected) speak(best === 4 ? S.legendFind : S.epicFind, { profile: level.audioProfile }); }, 500);
  }, 1300);
}

// ---------- workbench ----------
async function screenCraft() {
  const { mountCraft } = await import('./craft.js');
  mountCraft(app, { onBack: () => history.length > 1 ? history.back() : go('#/') });
}

// ---------- build ----------
async function screenBuild() {
  const { mountBuild } = await import('./build3d.js');
  mountBuild(app, { onBack: () => go('#/'), onBook: () => go('#/book'), onExplore: () => go('#/explore') });
}

// ---------- explore (first person, his build in a bigger generated island) ----------
async function screenExplore() {
  const { mountExplore } = await import('./explore3d.js');
  mountExplore(app, { world: store.state.world3d, onBack: () => go('#/'), onBuild: () => go('#/build') });
}

// Paper practice has no automatic grading or block rewards: the child and parent check the writing.
async function screenPaper(levelId) {
  const level = await loadLevel(levelId);
  const items = level.stages.filter(s => [level.paperStage].flat().includes(s.id)).flatMap(s => s.items).filter(it => ['dictation', 'writeWord'].includes(it.type));
  if (!items.length) throw new Error('这个冒险还没有纸上听写。');
  const body = h('div.mc-panel.paper-practice');
  app.append(h('div.screen',
    topBar(backBtn(`#/level/${levelId}`), h('div.plate', spriteEl('book'), '纸上听写'), ''), body));
  mountPaper(body, items, { profile: level.audioProfile });
}

// ---------- collection book ----------
function screenBook() {
  const found = store.state.found;
  const all = Object.keys(BLOCKS);
  const sections = RARITY.map((r, ri) => {
    const list = all.filter(t => BLOCKS[t].rarity === ri);
    const got = list.filter(t => found[t]).length;
    return h('div.book-sec',
      h('div.book-head', { style: { color: r.color } }, `${r.name}  ${got}/${list.length}`),
      h('div.book-grid', list.map(t => found[t]
        ? h(`div.book-cell.r${ri}`, h(`div.inv-slot.r${ri}`, iconEl(t), h('span.inv-n', String(store.state.inventory[t] || 0))), h('div.book-name', BLOCKS[t].name))
        : h('div.book-cell.unknown', h(`div.inv-slot.r${ri}`, iconEl(t), h('span.qmark-s', '?')), h('div.book-name', '？？？')))));
  });
  const got = all.filter(t => found[t]).length;
  app.append(h('div.screen.book',
    topBar(backBtn('#/build'), h('div.plate', spriteEl('book'), `方块图鉴  ${got}/${all.length}`), ''),
    h('div.mc-panel.book-panel', sections)));
  speak(S.bookIntro);
}

// ---------- parent ----------
async function screenParent() {
  app.className = 'parent';
  const levels = await loadIndex();
  const box = h('div.parent-body');
  for (const meta of levels) {
    const lv = await loadLevel(meta.id);
    const rows = lv.stages.map((s, i) => {
      const p = store.stage(lv.id, s.id);
      const miss = p?.mistakes || [];
      return h('div.p-stage',
        h('div.p-head', `${i + 1}. ${s.title}`,
          h('span.p-stat', p?.done ? `${starsText(p.stars)}  一次答对 ${p.firstTry}/${p.total}${p.fixed != null ? `  改正 ${p.fixed}` : ''}  玩了${p.plays}次  ${new Date(p.at).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}` : '未完成')),
        miss.length ? h('ul.p-miss', miss.map(m => h('li', `${m.q}  →  选了：${m.got}`))) : null);
    });
    if (hasBoss(lv)) {
      const p = store.stage(lv.id, 'boss');
      rows.push(h('div.p-stage', h('div.p-head', `Boss：${bossName(bossArt(lv, meta))}（从本大关抽 9 题）`,
        h('span.p-stat', p?.done ? `${starsText(p.stars)}  一次答对 ${p.firstTry}/${p.total}  打了${p.plays}次` : bossUnlocked(lv) ? '未挑战' : '闯完全部关卡后解锁'))));
    }
    box.append(h('div.mc-panel.p-level',
      h('h2', `${meta.subject} · ${lv.title}`),
      h('div.p-note', lv.parentNote || lv.note || ''),
      lv.rewardPolicy === 'practice' ? h('div.p-note', '练习完成并订正即可获得三星；首次答对情况仅供复习参考，重练不减少奖励。') : null,
      lv.rewardPolicy === 'growth' ? h('div.p-note', '成长模式：不扣心、不会失败。答错时方块裂开，先给提示，提示不够就显示答案，再让他自己重做一遍；自己改对的题变成金砖。每答一题自动保存，退出后回来接着做，不会从头再来。做完即三星；“一次答对”是第一次就对的题数，“改正”是错了以后自己改对的题数。') : null,
      lv.rewardPolicy === 'challenge' ? h('div.p-note', '挑战模式：每关 5 颗心，答错一次少一颗，心用完本关失败；每题最多两次机会，错了会显示答案并在最后重考；星星和宝箱按一次答对率（90% 三星、70% 两星）。') : null,
      rows,
      h('button.mc-btn.small', { onclick: () => { if (confirm('清空这个任务的进度？')) { store.resetLevel(lv.id); route(); } } }, '重置这个任务')));
  }
  box.append(writingReport());
  box.append(await listenReport());
  box.append(h('div.mc-panel',
    h('h2', '方块'),
    h('div', `背包 ${invCount()} 个，累计获得 ${store.state.totalBlocks} 个；经验等级 ${levelOf(store.state.xp || 0).level}（共 ${store.state.xp || 0} 点经验）`),
    h('div.p-note', '每题只得经验，经验条满一次得到 1 个方块；每关结束开宝箱（木 1 / 铁 2 / 金 3 个）。合成和背诵成就可得到专属方块。'),
    h('div.p-note', `屏幕：窗口 ${innerWidth}×${innerHeight}，可视 ${Math.round(visualViewport?.height || 0)}，屏幕 ${screen.width}×${screen.height}，使用高度 ${appHeight()}，${navigator.standalone ? '主屏幕应用' : '浏览器'}`),
    h('div.row-btns',
      h('button.mc-btn.small', { onclick: () => { ['diamond', 'gold', 'toy_red', 'toy_blue', 'toy_yellow'].forEach(b => store.addBlock(b, 2)); route(); } }, '奖励 10 个方块'),
      h('button.mc-btn.small', { onclick: () => { Object.keys(BLOCKS).forEach(b => store.addBlock(b, 5)); route(); } }, '试玩：每种方块送 5 个'),
      // growth mode and the new play types (levels/demo-growth, not in the adventure list)
      h('button.mc-btn.small', { onclick: () => go('#/level/demo-growth') }, '新玩法试玩'),
      h('button.mc-btn.small.danger', { onclick: () => { if (confirm('清空所有进度、方块和建造？不能恢复。')) { store.resetAll(); route(); } } }, '清空全部数据'))));
  app.append(h('div.screen', topBar(backBtn('#/'), h('div.plate', '家长页面'), ''), box));
}

// 听写本 for the parent: what he wrote and how it was read, newest first
function writingReport() {
  const list = writings().reverse();
  const byDay = {};
  for (const w of list.slice(0, 80)) (byDay[new Date(w.at).toLocaleDateString('zh-CN')] ||= []).push(w);
  const panel = h('div.mc-panel.p-level',
    h('h2', '听写本'),
    h('div.p-note', '他每次点“写好了”时写下的字，和程序的判断。写对：直接通过；少一笔、多一笔、像别的字：提示他自己改；拿不准的字不算错，把标准字放在旁边让他自己对照（“自己对照：一样”的，请您再看一眼）。笔迹只存在这台 iPad 上，最多留最近 240 次。'),
    list.length ? null : h('div.p-note', '还没有听写记录。'),
    Object.entries(byDay).map(([day, ws]) => h('div', h('div.p-head', day), h('div.p-inks', ws.map(w =>
      h('div.p-ink', h('div.p-ink-row', w.cells.map(c => h(`div.p-ink-cell.v-${c.v}`, inkEl(unpack(c.s), 64), h('div.p-ink-note', `${c.c} ${verdictNote(c)}`)))), h('div.p-stat', w.w)))))));
  if (list.length) {
    const out = h('textarea.p-copy', { readonly: 'readonly', hidden: true });
    const copy = h('button.mc-btn.small', { onclick: async () => {
      const text = JSON.stringify(writings());
      try { await navigator.clipboard.writeText(text); copy.textContent = '已复制'; } catch (e) { out.value = text; out.hidden = false; out.select(); }
    } }, '复制笔迹数据');
    panel.append(h('div.p-note', '觉得哪个字判得不准？点“复制笔迹数据”发给开发的人，可以照着他真实的笔迹调整。'),
      h('div.row-btns', copy, h('button.mc-btn.small', { onclick: () => { if (confirm('清空听写本里的笔迹？关卡进度不受影响。')) { clearWritings(); route(); } } }, '清空听写本')), out);
  }
  return panel;
}

// 每日磨耳朵 for the parent: minutes and picture checks per day, and his 跟读 recordings (kept 14 days on this iPad)
async function listenReport() {
  const d = listenState(), t = today();
  const days = Array.from({ length: 7 }, (_, k) => {
    const dt = new Date((t - k) * 864e5);
    const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
    const c = d.checks[key];
    return h('div.p-listen-day', h('span', `${dt.getUTCMonth() + 1}/${dt.getUTCDate()}`),
      h('div.p-listen-bar', h('div', { style: { width: `${Math.min(100, ((d.days[key] || 0) / GOAL) * 100)}%` } })),
      h('span', `${Math.round((d.days[key] || 0) / 60)} 分钟${d.done[key] ? ' ✓' : ''}`),
      h('span.p-stat', c ? `听句选图 ${c.right}/${c.n} 一次选对` : ''));
  });
  const packs = await listenPacks(loadIndex, loadLevel).catch(() => []);
  const STATE = { known: '听熟了', part: '听过一些', now: '正在听', later: '还没开始', easy: '简单包，只做复习' };
  const packRows = packProgress(packs).map(({ pack, days, state }) => h(`div.p-pack.${state}`,
    h('span.p-pack-name', pack.zh || pack.title),
    h('span.p-pack-en', pack.stories.map(s => s.title).join(' · ')),
    h('span.p-stat', state === 'later' ? STATE.later : state === 'easy' ? `${STATE.easy}（听过 ${days.join(' / ')} 天）` : `${STATE[state]}${state === 'known' ? ' ✓' : `（${days.join(' / ')} 天，听满 ${KNOW} 天算听熟）`}`)));
  const takes = (await listTakes()).slice(0, 60);
  const byDay = {};
  for (const tk of takes) (byDay[new Date(tk.at).toLocaleDateString('zh-CN')] ||= []).push(tk);
  const rec = Object.entries(byDay).map(([day, list]) => h('div.p-takes', h('div.p-head', day),
    list.map(tk => h('div.p-take',
      h('button.mc-btn.small', { onclick: async () => { const b = await takeBuffer(tk).catch(() => null); if (b) playAudioBuffer(louder(b)); } }, '▶'),
      h('button.mc-btn.small', { onclick: () => speak(tk.text, { profile: 'jqx-b' }) }, '原声'),
      h('span.p-take-text', tk.text),
      h('span.p-stat', '★'.repeat(tk.tier) + '☆'.repeat(3 - tk.tier))))));
  return h('div.mc-panel.p-level',
    h('h2', '每日磨耳朵'),
    h('div.p-note', `每天 10 分钟：听故事（每个词读到时亮起）→ 再听一遍，页序打乱，每句选出对的图（另一张图只差一处，要听完整句才选得对）→ 长句子跟读（从句尾一段段加长，录下他的声音）。只有屏幕开着、并且他在回应时才计时：一句话之后 25 秒没有选图，就暂停计时。累计 ${Math.round(d.total / 60)} 分钟，连续打卡 ${d.streak} 天（最长 ${d.best} 天）。`),
    h('div.p-note', `故事包按顺序来：每天先听当前包的新故事，再复习以前听过的（最久没听的先来）。一个故事在 ${KNOW} 个不同的日子听完并选完图，就算听熟；当前包都听熟了，第二天自动开始下一个包。`),
    h('div.p-note', `跟读检测只看他有没有开口、说了多长、音节和节奏像不像原声，用来鼓励（一到三颗星），不判对错、不打发音分。录音只存在这台 iPad 上，14 天后自动删除。麦克风：${micAvailable() ? (micDenied() ? '被拒绝了，请在 设置 → Safari / 网站设置 里允许麦克风' : '可以使用（第一次会询问是否允许）') : '这个地址不能用麦克风（需要正式的 https 网址），跟读时改为跟着说再点勾'}。iPad 收音偏小，检测时把他的声音放大 ×${micGain().toFixed(1)}（至少 ×4，他说话一直偏小声时会自动再调大）；回放录音时音量也会自动拉齐。`),
    days,
    packRows.length ? h('h3', '故事包') : null,
    packRows,
    takes.length ? h('h3', '跟读录音') : null,
    rec);
}

// ---------- boot ----------
for (const t of ['stone', 'cobble', 'planks', 'dirt', 'grass', 'snow']) {
  document.documentElement.style.setProperty(`--tex-${t}`, `url(${blockURL(t)})`);
}
initScene();
Promise.all([measureFont(), document.fonts.load('24px Pixel'), document.fonts.load('32px Kai')]).catch(() => {}).then(route);
// Offline-first service worker (sw.js). Only on the published https site: local previews always load fresh files.
// A new release downloads in the background; it is applied (one quick reload) only on the home screen, never
// in the middle of a stage, so there is no need to close and reopen the app after publishing.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || localStorage.getItem('momo.sw') === '1')) {
  const onHome = () => ['', '#', '#/'].includes(location.hash);
  const whenHome = fn => {
    if (onHome()) return fn();
    const check = () => { if (onHome()) { window.removeEventListener('hashchange', check); fn(); } };
    window.addEventListener('hashchange', check);
  };
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    whenHome(() => { if (!reloading) { reloading = true; location.reload(); } });
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    const apply = () => whenHome(() => reg.waiting?.postMessage('skipWaiting'));
    if (reg.waiting) apply();
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) apply(); });
    });
    // look for a new release whenever the app comes back to the front
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    setTimeout(async () => {
      // the newest two adventures' clips first, then everything else not yet on the device
      const index = await loadIndex().catch(() => []);
      const first = [];
      for (const meta of index.slice(0, 2)) {
        const lv = await loadLevel(meta.id).catch(() => null);
        if (lv) first.push(...await clipIds(levelTexts(lv), lv.audioProfile));
      }
      warmCache(first);
    }, 4000);
  }).catch(() => {});
}

// Everything an adventure may say (for downloading its clips ahead of time).
function levelTexts(level) {
  return [level.intro, ...Object.values(level.speech || {}), ...Object.values(S).filter(v => typeof v === 'string'), ...level.stages.flatMap(s => s.items.flatMap(itemTexts))];
}

// 1..99 in Chinese numerals: 十一, 二十, 二十三 (chapter labels; a plain lookup stopped at 十)
function cnNumber(n) {
  const d = '零一二三四五六七八九';
  if (n <= 10) return n === 10 ? '十' : d[n];
  const t = Math.floor(n / 10), u = n % 10;
  return `${t > 1 ? d[t] : ''}十${u ? d[u] : ''}`;
}
