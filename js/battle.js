// 每日副本 (daily dungeon): a short battle built from questions he has already met in the adventures.
//   - Questions come from every adventure (except the first two, recorded in another voice), picked by a simple
//     spaced-review schedule (state.bank, updated by every answer in the adventures too): questions he got
//     wrong come back first as angry "错题怪", then ones that are due, then ones he has not reviewed yet,
//     newer adventures a little more often. Simple 10-以内 sums get fresh numbers each time.
//   - Each question is one exchange: a right answer is a sword hit (first try = critical), a wrong one is the
//     monster's attack (a heart, as in challenge mode). Three monsters of two questions, then a boss of three.
//   - Finishing it once a day is the check-in: streak (a missed day takes 2 off, never resets to zero),
//     milestone blocks at 3 / 7 / 14 / 30 days, a chest by stars and a material pack. Replays the same day are
//     practice: a small material pack only.
import { h, shuffle } from './ui.js';
import { store } from './store.js';
import { picEl } from './pics.js';
import { spriteEl } from './sprites.js';
import { sfx, speak } from './audio.js';
import { burst, banner } from './fx.js';
import { S } from './phrases.js';
import { BLOCKS, RARITY, iconEl } from './blocks.js';
import { openChest, materialPack } from './rewards.js';

export const MOBS = ['mob_slime', 'mob_mushroom', 'mob_ghost', 'mob_bat', 'mob_golem'];
const MOB_NAMES = { mob_slime: '史莱姆', mob_mushroom: '蘑菇怪', mob_ghost: '小幽灵', mob_bat: '蝙蝠', mob_golem: '石头人', boss_slime_king: '史莱姆国王', boss_golem_king: '石头巨人王', boss_ink_squid: '墨水乌贼王', giant: '饥饿的巨人', boss_zombie_king: '僵尸王' };
export const BOSS = 'boss_slime_king';
const PROFILE = 'jqx-b';
export const QUIZ = new Set(['choice', 'calc', 'dictation', 'stroke', 'pinyinLab', 'letterHunt', 'order', 'blend', 'spell', 'craft', 'pattern', 'mathExplore', 'tapText', 'teacher', 'create', 'mine', 'listenPick', 'oddWord', 'clock', 'zicraft', 'writeWord', 'around']);
const CAPS = { around: 1, writeWord: 2, zicraft: 2, clock: 2, stroke: 1, dictation: 2, letterHunt: 1, order: 1, mathExplore: 1, tapText: 1, pinyinLab: 2, teacher: 1, create: 1, mine: 1, listenPick: 2, oddWord: 1 };
const HARD = new Set(['writeWord', 'clock', 'dictation', 'stroke', 'pinyinLab', 'order', 'spell', 'mathExplore', 'teacher', 'create', 'oddWord']);
const PLAN = { 语文: 2, 数学: 2, 英语: 2 };   // regular questions per subject (one maths question is freshly generated)
const BOSS_HP = 3, MOB_HP = 2;
const STREAK_BLOCKS = [[3, 'streak-3', 'campfire_block'], [7, 'streak-7', 'lantern_block'], [14, 'streak-14', 'meteor_block'], [30, 'streak-30', 'aurora_block']];

const pad2 = n => String(n).padStart(2, '0');
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
export const dayNum = (key = dateKey()) => Math.round(Date.parse(`${key}T00:00:00Z`) / 864e5);
export const today = () => dayNum();
export const doneToday = () => store.state.daily?.last === dateKey();

// ---------- choosing questions ----------
function subjectOf(meta, stage) {
  if (meta?.subject === '英语' || /^en/.test(stage.id)) return '英语';
  if (meta?.subject?.includes('数学')) return '数学';
  return '语文';
}

const SIMPLE = /^(\d+)([+-])(\d+)=□$/;
function freshSum(mathLines, src) {
  const q = mathLines[Math.floor(Math.random() * mathLines.length)];
  return { type: 'calc', eq: q.eq, say: q.say, pad: 9, _key: null, _src: src };
}

// every question of an adventure that can be fought: a quiz type whose spoken lines have voice clips
function questionsOf(level, meta, profile, recency = 1) {
  const has = t => !t || [t].flat(3).every(x => !x || !!profile[x]);   // a line may be several clips
  const src = { dictation: level.dictation, toneSounds: level.toneSounds, inputMode: level.inputMode, speech: level.speech };
  const out = [];
  level.stages.forEach(stage => stage.items.forEach((it, i) => {
    if (!QUIZ.has(it.type) || !has(it.say) || !has(it.after)) return;
    if (it.type === 'clock' && it.mode === 'turn') return;     // a demonstration, not a question
    out.push({ it, key: `${level.id}/${stage.id}/${i}`, stage: stage.id, subject: subjectOf(meta, stage), recency, src });
  }));
  return out;
}

// the spaced-review weighting and the picker shared by the daily dungeon and the adventure bosses
function scheduler(mathLines) {
  const bank = store.state.bank || {};
  const now = today();
  const weight = c => {
    const b = bank[c.key];
    if (b && b.box === 0 && b.due <= now) return 8;          // got it wrong: 错题怪
    if (b && b.due <= now) return 3;                          // due for review
    if (!b) return 0.6 + c.recency;                           // not reviewed yet: newer adventures a bit more
    return 0.15;                                              // reviewed recently and right
  };
  const used = new Set(), types = {};
  const take = (cands, w = weight) => {
    const fresh = cands.filter(c => !used.has(c.key));
    const capped = fresh.filter(c => (types[c.it.type] || 0) < (CAPS[c.it.type] ?? 9));
    const ok = capped.length ? capped : fresh;                // a small adventure may need more of one type
    let t = Math.random() * ok.reduce((a, c) => a + w(c), 0);
    const c = ok.find(c => (t -= w(c)) < 0) || ok[0];
    if (!c) return null;
    used.add(c.key);
    types[c.it.type] = (types[c.it.type] || 0) + 1;
    return c;
  };
  const toItem = c => {
    const it = { ...c.it, _key: c.key, _src: c.src, _angry: bank[c.key]?.box === 0 };
    // a plain sum gets new numbers (its spoken question is one of the recorded battle lines)
    const m = SIMPLE.exec(it.eq || '');
    if (it.type === 'calc' && m && !it.scene && !it.accept && !it.mid && mathLines.length) {
      const same = mathLines.filter(q => q.eq.includes(m[2]));
      const q = same[Math.floor(Math.random() * same.length)] || mathLines[0];
      Object.assign(it, { eq: q.eq, say: q.say, after: undefined });
    }
    return it;
  };
  return { weight, take, toItem };
}

async function battleLines(loadLevel, profile) {
  const battle = await loadLevel('battle').catch(() => null);
  return (battle?.stages[0].items || []).filter(q => !q.say || profile[q.say]);
}

// monsters of two questions each for the regular questions, then the boss
function monsters(regular, boss, bossArt) {
  const mobs = [];
  const kinds = shuffle([...MOBS]);
  for (let k = 0; k < Math.ceil(regular.length / MOB_HP); k++) {
    const qs = regular.slice(k * MOB_HP, (k + 1) * MOB_HP);
    mobs.push({ art: kinds[k % kinds.length], hp: qs.length, angry: qs.some(q => q._angry) });
  }
  mobs.push({ art: bossArt, hp: boss.length, boss: true });
  return mobs;
}

// Build today's dungeon as a one-stage level for the play screen (js/main.js screenPlay).
// `only` (a question type) is a test aid for local previews: a dungeon of just that type.
export async function buildDaily({ loadIndex, loadLevel, profile, only = null }) {
  const index = await loadIndex();
  const maxCh = Math.max(...index.map(m => m.chapter || 0));
  let pool = [];
  let mathSrc = null, speech = {};
  for (const meta of index) {
    if (meta.audioProfile !== PROFILE) continue;
    const level = await loadLevel(meta.id);
    const qs = questionsOf(level, meta, profile, (meta.chapter || 1) / maxCh);
    if (level.inputMode === 'write' && !mathSrc) mathSrc = qs[0]?.src;
    speech = { ...level.speech, ...speech };              // interaction lines (newest adventure wins)
    pool.push(...qs);
  }
  if (only) pool = pool.filter(c => c.it.type === only);
  const mathLines = await battleLines(loadLevel, profile);
  const { weight, take, toItem } = scheduler(mathLines);

  const regular = [];
  for (const [subject, n] of Object.entries(PLAN)) {
    const cands = pool.filter(c => c.subject === subject);
    for (let k = 0; k < n - (subject === '数学' ? 1 : 0); k++) { const c = take(cands); if (c) regular.push(toItem(c)); }
  }
  if (mathLines.length && !only) regular.push(freshSum(mathLines, mathSrc));
  const boss = [];
  for (let k = 0; k < BOSS_HP; k++) {
    const c = take(pool, c => weight(c) * (HARD.has(c.it.type) ? 2.5 : 1));
    if (c) boss.push(toItem(c));
  }
  const reg = shuffle(regular);
  return {
    level: { id: 'battle', title: '每日副本', audioProfile: PROFILE, rewardPolicy: 'challenge', speech, stages: [{ id: 'daily', title: '每日副本', icon: `art:${BOSS}`, items: [...reg, ...boss] }] },
    mobs: monsters(reg, boss, BOSS),
  };
}

// ---------- adventure bosses ----------
// Every adventure voiced with jqx-b has a boss after its last stage (unlocked when all stages are finished):
// two monsters of two questions, then the boss with five, all from this adventure, spread over its stages and
// picked by the same spaced review (questions he got wrong first). The first win gives the adventure's trophy
// banner (`boss.block` in its level.json); every win gives a chest by stars (one lower on replays) and materials.
export const ADV_BOSS_HP = 5, ADV_MOBS = 2;
export const hasBoss = level => level.audioProfile === PROFILE && level.stages.length > 1;
export const bossArt = (level, meta) => level.boss?.art || { 数学: 'boss_golem_king', 英语: BOSS }[meta?.subject] || 'boss_ink_squid';
export const bossName = art => MOB_NAMES[art];
export const bossUnlocked = level => level.stages.every(s => store.stage(level.id, s.id)?.done);

export async function buildBoss({ level, meta, loadLevel, profile }) {
  const pool = questionsOf(level, meta, profile);
  const { weight, take, toItem } = scheduler(await battleLines(loadLevel, profile));
  const seen = {};                                            // spread the questions over the adventure's stages
  const spread = c => weight(c) / (1 + 3 * (seen[c.stage] || 0));
  const pick = w => { const c = take(pool, w); if (c) seen[c.stage] = (seen[c.stage] || 0) + 1; return c && toItem(c); };
  const regular = Array.from({ length: ADV_MOBS * MOB_HP }, () => pick(spread)).filter(Boolean);
  const boss = Array.from({ length: ADV_BOSS_HP }, () => pick(c => spread(c) * (HARD.has(c.it.type) ? 2.5 : 1))).filter(Boolean);
  const art = bossArt(level, meta);
  const reg = shuffle(regular);
  return {
    // a growth adventure's boss cannot beat him either: fight until it is down (js/growth.js)
    level: { ...level, rewardPolicy: level.rewardPolicy === 'growth' ? 'growth' : 'challenge', stages: [{ id: 'boss', title: MOB_NAMES[art], icon: `art:${art}`, items: [...reg, ...boss] }] },
    mobs: monsters(reg, boss, art),
    art,
  };
}

export function finishBoss(level, result) {
  const replay = !!store.stage(level.id, 'boss')?.done;
  store.finishStage(level.id, 'boss', result);
  const chest = openChest(result.stars, replay, level.blockSet);
  const out = { first: !replay, stars: result.stars, chest: chest.kind, blocks: chest.blocks, fresh: chest.blocks.map(b => store.addBlock(b)), extra: [], pack: materialPack(result.stars) };
  const block = level.boss?.block;
  if (block && BLOCKS[block] && store.achieve(`boss-${level.id}`)) out.extra.push({ block, isNew: store.addBlock(block), label: `打败大怪物：${BLOCKS[block].name}` });
  for (const [b, n] of Object.entries(out.pack)) store.addBlock(b, n);
  return out;
}

// ---------- the fight (drawn over the play screen) ----------
export function battleUI(mobs) {
  const arena = h('div.arena');
  const player = h('div.bt-player', picEl('art:kid'), spriteEl('sword', 'bt-sword'));
  let m = -1, left = 0;               // current monster, its questions left
  const owner = [];                   // question index -> monster index
  mobs.forEach((mob, k) => { for (let j = 0; j < mob.hp; j++) owner.push(k); });
  let mobEl = null, bar = null;

  function spawn(k) {
    m = k;
    const mob = mobs[k];
    left = mob.hp;
    bar = h('div.bt-hp', Array.from({ length: mob.hp }, () => h('span.seg')));
    mobEl = h(`div.bt-mob${mob.boss ? '.boss' : ''}${mob.angry ? '.angry' : ''}`, picEl(`art:${mob.art}`));
    arena.replaceChildren(h('div.bt-name', mob.angry ? `错题${MOB_NAMES[mob.art]}` : MOB_NAMES[mob.art]), mobEl, bar);
    mobEl.animate([{ transform: 'translateY(-40px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.3,1.6,.6,1)' });
  }
  function seg(cls) {
    const s = [...bar.children].find(x => !x.classList.contains('hit') && !x.classList.contains('miss'));
    s?.classList.add(cls);
    left--;
    if (left <= 0) setTimeout(() => leave(cls === 'hit' || [...bar.children].some(x => x.classList.contains('hit'))), 650);
  }
  function leave(defeated) {
    if (!mobEl?.isConnected) return;
    if (defeated) {
      const r = mobEl.getBoundingClientRect();
      burst(mobs[m].boss ? 'amethyst' : 'slime', { x: r.left + r.width / 2, y: r.top + r.height / 2 }, mobs[m].boss ? 30 : 14);
      mobEl.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(1.6)' }], { duration: 300, fill: 'forwards' });
    } else mobEl.animate([{ transform: 'none' }, { transform: 'translateX(220px)', opacity: 0 }], { duration: 450, fill: 'forwards' });
  }
  function swing(first) {
    const from = player.getBoundingClientRect(), to = mobEl.getBoundingClientRect();
    const fly = spriteEl('sword', 'bt-fly');
    document.body.append(fly);
    const dx = to.left + to.width / 2 - from.left - from.width / 2, dy = to.top + to.height / 2 - from.top - from.height / 2;
    fly.style.left = `${from.left + from.width / 2 - 24}px`;
    fly.style.top = `${from.top + from.height / 2 - 24}px`;
    fly.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${dx}px,${dy}px) rotate(720deg)` }], { duration: 380, easing: 'ease-in' }).onfinish = () => {
      fly.remove();
      if (!mobEl?.isConnected) return;
      mobEl.animate([{ filter: 'brightness(3)', transform: 'translateX(0)' }, { filter: 'none', transform: 'translateX(10px)' }, { transform: 'translateX(-8px)' }, { transform: 'none' }], { duration: 360 });
      const dmg = h(`div.bt-dmg${first ? '.crit' : ''}`, first ? '暴击！' : '命中！');
      arena.append(dmg);
      dmg.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-36px)', opacity: 0 }], { duration: 900 }).onfinish = () => dmg.remove();
      sfx.place();
    };
  }
  return {
    arena, player,
    // returns a line to say before the question when a new monster arrives
    show(i) {
      const k = owner[i];
      if (k === undefined) {               // a missed question coming back at the end: an angry ghost per question
        mobs.push({ art: 'mob_ghost', hp: 1, angry: true });
        owner[i] = mobs.length - 1;
        spawn(owner[i]);
        return null;
      }
      if (k !== m) { spawn(k); return mobs[k].boss ? S.bossCome : mobs[k].angry ? S.mistakeMob : null; }
      // the boss down to half its health: it gets angry (red, shaking) — one more push to beat it
      const mob = mobs[k];
      if (mob.boss && !mob.raged && mob.hp >= 3 && mob.hp - left >= Math.ceil(mob.hp / 2)) {
        mob.raged = true;
        mobEl.classList.add('rage');
        mobEl.animate([{ transform: 'none' }, { transform: 'scale(1.25) rotate(-6deg)' }, { transform: 'scale(1.25) rotate(6deg)' }, { transform: 'none' }], { duration: 600 });
        sfx.dig();
        return S.bossRage;
      }
      return null;
    },
    right(first) { swing(first); setTimeout(() => seg('hit'), 380); },
    // soft (growth mode): the monster only blocks with a wobble, it does not hit him
    wrong(soft = false) {
      if (!mobEl) return;
      if (soft) { mobEl.animate([{ transform: 'none' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(8deg)' }, { transform: 'none' }], { duration: 380 }); return; }
      mobEl.animate([{ transform: 'none' }, { transform: 'translateY(40px) scale(1.25)' }, { transform: 'none' }], { duration: 380 });
      player.animate([{ transform: 'none' }, { transform: 'translateX(-10px)', filter: 'brightness(2) sepia(1) hue-rotate(-50deg)' }, { transform: 'none' }], { duration: 380 });
    },
    missed() { seg('miss'); },
  };
}

// ---------- the reward: check-in, chest, materials ----------
export function finishDaily(stars) {
  const d = { last: null, streak: 0, best: 0, days: {}, ...store.state.daily };
  const key = dateKey(), first = d.last !== key;
  const out = { first, stars, blocks: [], fresh: [], streakBlocks: [], pack: {} };
  if (first) {
    const gap = d.last ? dayNum(key) - dayNum(d.last) : 1;
    d.streak = gap === 1 ? d.streak + 1 : Math.max(1, d.streak - 2);
    d.best = Math.max(d.best, d.streak);
    d.days = { ...d.days, [key]: stars };
    d.last = key;
    const chest = openChest(stars, false);
    out.chest = chest.kind;
    out.blocks = chest.blocks;
    out.fresh = chest.blocks.map(b => store.addBlock(b));
    for (const [n, id, block] of STREAK_BLOCKS) {
      if (d.streak >= n && store.achieve(id)) out.streakBlocks.push({ block, n, isNew: store.addBlock(block) });
    }
    out.pack = materialPack(stars);
    store.setDaily(d);
  } else out.pack = materialPack(1, { ores: false });   // same-day replays: no ores, so the dungeon can't be farmed
  for (const [b, n] of Object.entries(out.pack)) store.addBlock(b, n);
  out.streak = d.streak;
  return out;
}

// the last seven days as dots (done / not), today last
export function weekDots() {
  const days = store.state.daily?.days || {};
  const t = dayNum();
  return Array.from({ length: 7 }, (_, k) => {
    const d = new Date((t - 6 + k) * 864e5);
    const key = `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
    return h(`span.day-dot${days[key] ? '.on' : ''}${k === 6 ? '.today' : ''}`, '日一二三四五六'[d.getUTCDay()]);
  });
}

// the victory screen: the daily dungeon (check-in streak) or an adventure boss (`boss`: { art, back, again })
export function showBattleReward(app, r, { go, profile = PROFILE, boss = null }) {
  app.innerHTML = '';
  const extra = boss ? r.extra : r.streakBlocks.map(s => ({ block: s.block, isNew: s.isNew, label: `连续打卡 ${s.n} 天：${BLOCKS[s.block].name}` }));
  const blocks = h('div.reward-blocks', [...r.blocks.map((b, i) => [b, r.fresh[i]]), ...extra.map(s => [s.block, s.isNew])].map(([b, isNew], k) => {
    const rar = BLOCKS[b].rarity;
    return h(`div.rb.r${rar}`, { style: { animationDelay: `${0.4 + k * 0.18}s` } },
      h(`div.inv-slot.r${rar}`, iconEl(b), isNew ? h('span.new-tag', '新') : null),
      h('div.rb-name', { style: { color: RARITY[rar].color } }, BLOCKS[b].name));
  }));
  const pack = h('div.reward-pack', h('span.pack-tag', '材料包'),
    Object.entries(r.pack).map(([b, n]) => h('div.pack-item', h(`div.inv-slot.r${BLOCKS[b]?.rarity || 0}`, iconEl(b)), h('span.pack-n', `×${n}`))));
  app.append(h('div.dim'), h('div.screen.center',
    h('div.mc-panel.reward.battle-reward',
      h('div.reward-title', '胜利！'),
      h('div.bt-stars', [0, 1, 2].map(k => spriteEl('star', k < r.stars ? 'on' : 'off'))),
      h('div.bt-win', picEl(`art:${boss?.art || BOSS}`, 'beaten'), spriteEl('sword', 'bt-sword big')),
      boss ? null : h('div.streak-row', spriteEl('flame'), h('span.streak-n', `连续 ${r.streak} 天`), h('div.week-dots', weekDots())),
      boss || r.first ? null : h('div.reward-sub', '今天的奖励已经领过了，这次是练习'),
      blocks, pack,
      h('div.row-btns.reward-actions',
        h('button.mc-btn.icon', { 'aria-label': boss ? '回地图' : '回首页', onclick: () => go(boss?.back || '#/') }, spriteEl(boss ? 'map' : 'back')),
        h('button.mc-btn.go', { 'aria-label': '再打一次', onclick: () => go(boss?.again || `#/battle/${Date.now()}`) }, spriteEl('sword'))))));
  const lines = boss ? [S.bossWin, extra.length ? S.bossTrophy : null]
    : [S.battleWin, r.first ? (r.streak <= 12 ? S.checkin(r.streak) : S.checkinMore) : S.battleAgain];
  speak(lines.filter(Boolean), { profile });
  sfx.chest();
  extra.forEach((s, k) => setTimeout(() => { banner(s.block, s.label); sfx.chest(); }, 1500 + k * 1500));
}
