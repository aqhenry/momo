// What drops when. Answers give XP, not blocks: filling the XP bar (a player level) gives one block, and each
// finished stage opens a chest. Rarer blocks come from gold chests, level-ups, crafting (js/craft.js) and
// achievements (finishing a recitation etc.), so blocks stay worth something.
import { blocksOfRarity } from './blocks.js';
import { store } from './store.js';

// weights for rarity 0..4 (普通 优秀 稀有 史诗 传说)
const TABLES = {
  easy:   [70, 25, 5, 0, 0],
  medium: [50, 35, 13, 2, 0],
  hard:   [35, 38, 20, 6, 1],
  levelup: [0, 40, 42, 15, 3],
  wood:   [55, 35, 10, 0, 0],
  iron:   [20, 42, 30, 8, 0],
  gold:   [0, 22, 43, 27, 8],
};

export const CHESTS = {
  wood: { name: '木箱', count: 1 },
  iron: { name: '铁箱', count: 2 },
  gold: { name: '金箱', count: 3 },
};

const pick = arr => arr[Math.floor(Math.random() * arr.length)];

function rollRarity(weights, min = 0) {
  const w = weights.map((v, i) => (i < min ? 0 : v));
  let t = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) if ((t -= w[i]) < 0) return i;
  return w.findLastIndex(v => v > 0);
}

// fall back to a lower rarity if this adventure's set has nothing at that rarity
const blockOf = (rarity, set) => {
  for (let r = rarity; r >= 0; r--) { const list = blocksOfRarity(r, set); if (list.length) return pick(list); }
};

// 1 easy, 2 medium, 3 hard; a level item can set `difficulty` itself.
export function difficulty(item) {
  if (item.difficulty) return item.difficulty;
  if (item.type === 'dictation' || item.type === 'four') return 3;
  if (item.type === 'pinyinLab') return item.parts.length === 3 ? 3 : 2;
  if (item.type === 'spell') return item.word.trim().split(/\s+/).length > 1 ? 3 : 2;
  if (item.type === 'stroke' || item.type === 'tapText' || item.type === 'writeWord') return 3;
  if (item.type === 'clock') return item.mode === 'set' || item.mode === 'write' ? 2 : 1;
  if (item.type === 'blend' || item.type === 'order' || item.type === 'craft' || item.type === 'pattern' || item.type === 'zicraft' || item.type === 'around') return 2;
  if (item.type === 'calc') {
    const blanks = (item.eq.match(/□|○/g) || []).length;
    if (blanks >= 3 || item.eq.includes('○') && item.scene) return 3;          // writing a whole equation
    if (blanks === 2 || !/=□$/.test(item.eq.replace(/\s/g, ''))) return 2;   // a missing number in the middle
  }
  return 1;
}

// XP for one answer: harder questions give more; a retried answer still gives 1.
export const answerXP = (item, firstTry) => (firstTry ? difficulty(item) : 1);
export const COMBO_XP = 3;

// every third first-try answer in a row
export const isCombo = streak => streak > 0 && streak % 3 === 0;

// XP needed to go from player level L to L+1 grows slowly, so level-ups stay roughly one every 1–2 stages.
export const xpToNext = level => 20 + 4 * Math.min(level, 10);
export function levelOf(xp) {
  let level = 0;
  while (xp >= xpToNext(level)) { xp -= xpToNext(level); level++; }
  return { level, into: xp, need: xpToNext(level) };
}
export const levelUpDrop = set => blockOf(rollRarity(TABLES.levelup), set);

// Stage chest: stars pick the chest; replaying an already-finished stage gives one chest lower (never fewer than one block),
// so new homework stays the best source of rare blocks. Gold chests always hold something rare or better,
// and a legendary is guaranteed after 6 gold chests without one.
export function openChest(stars, replay, set) {
  let kind = stars >= 3 ? 'gold' : stars === 2 ? 'iron' : 'wood';
  if (replay) kind = kind === 'gold' ? 'iron' : 'wood';
  const n = CHESTS[kind].count;
  const out = [];
  for (let i = 0; i < n; i++) out.push(blockOf(rollRarity(TABLES[kind], kind === 'gold' && i === 0 ? 2 : 0), set));
  if (kind === 'gold') {
    const s = store.state;
    if (out.some(b => blocksOfRarity(4, set).includes(b))) s.pity = 0;
    else if ((s.pity = (s.pity || 0) + 1) >= 6) { out[0] = blockOf(4, set); s.pity = 0; }
  }
  return { kind, blocks: out };
}

// Material pack: every finished stage (replays too) also gives basic workbench materials, 2 + stars of them.
// Chests and level-ups hardly ever hold 普通 blocks (gold chests never do), so without this the first recipes
// (木棍, 木镐, 熔炉) were out of reach. Weighted towards what the recipes use most (planks, logs, cobble).
// snow (→ ice in the furnace → packed ice) and moss (mossy cobble) were otherwise only in one adventure's drops.
const PACK = { planks: 4, log: 3, cobble: 4, sand: 2, dirt: 2, grass: 2, clay: 1, wool_white: 1, hay: 1, snow: 1, moss_block: 1 };
// Ores follow the pickaxes (2026-12-06): iron ore was a 1-in-20 优秀 roll (~one per 30 stages, 3 needed for the
// iron pickaxe), diamonds/obsidian a few percent of gold chests. With a 木镐 a pack may hold iron ore (about one
// every 2–3 stages); with a 铁镐 also a diamond, gold or obsidian (about one every 7 stages).
export const ORE_CHANCE = { iron: 0.4, rare: 0.15 };
const RARE_ORES = [['diamond', 2], ['gold', 1], ['obsidian', 1]];
export function materialPack(stars, { ores = true } = {}) {
  const entries = Object.entries(PACK), total = entries.reduce((a, [, w]) => a + w, 0);
  const out = {};
  for (let k = 0; k < 2 + Math.max(1, stars); k++) {
    let t = Math.random() * total;
    const [b] = entries.find(([, w]) => (t -= w) < 0) || entries[0];
    out[b] = (out[b] || 0) + 1;
  }
  const tools = store.state.tools || {};
  if (ores && tools.wood_pickaxe && Math.random() < ORE_CHANCE.iron) out.iron_ore = (out.iron_ore || 0) + 1;
  if (ores && tools.iron_pickaxe && Math.random() < ORE_CHANCE.rare) {
    let t = Math.random() * RARE_ORES.reduce((a, [, w]) => a + w, 0);
    const [b] = RARE_ORES.find(([, w]) => (t -= w) < 0) || RARE_ORES[0];
    out[b] = (out[b] || 0) + 1;
  }
  return out;   // { blockType: count }
}
