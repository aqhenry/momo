// Progress, inventory and build world, persisted in localStorage on this device.
const KEY = 'momo.v1';

const fresh = () => ({
  progress: {},   // levelId -> stageId -> { done, stars, firstTry, total, mistakes: [] }
  inventory: {},  // blockType -> count
  found: {},      // blockType -> date first obtained (collection book)
  world: null,    // old 2D build area cells (migrated into world3d)
  world3d: null,  // "x,y,z" -> blockType
  pity: 0,        // gold chests since the last legendary
  totalBlocks: 0,
  xp: 0,          // all XP ever earned (player level comes from this, see rewards.js levelOf)
  achievements: {},  // achievement id -> date
  items: {},      // workbench materials (stick, iron_ingot) -> count
  tools: {},      // pickaxes owned -> date (they unlock recipe tiers)
  furnace: null,  // { job: index into SMELT, start: xp when loaded }
  trophies: {},   // trophy id -> tiers claimed (0..3)
  stats: { crafted: 0, smelted: 0, fished: 0 },
  pets: {},       // pet id -> date tamed (workbench 宠物 tab)
  fishing: null,  // { start: xp when the line was cast }
  bank: {},       // item key -> { box 0..5, due: day number, seen } (spaced review for the daily dungeon, js/battle.js)
  daily: { last: null, streak: 0, best: 0, days: {} },
  exploreTime: 0.1,   // explore mode's day/night clock, 0..1 (0 = sunrise), js/explore3d.js   // daily dungeon check-ins (days: date -> stars)
  runs: {},       // "levelId/stageId" -> a growth-mode stage in progress, saved after every answer (js/main.js)
  listen: { last: null, streak: 0, best: 0, total: 0, days: {}, checks: {}, done: {}, heard: {} },   // 每日磨耳朵 (js/listen.js): seconds per day, picture checks, check-ins, days each story was heard
});

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = { ...fresh(), ...JSON.parse(raw) };
      s.stats = { crafted: 0, smelted: 0, fished: 0, ...s.stats };
      // anything already owned counts as found
      for (const t of Object.keys(s.inventory)) s.found[t] ||= new Date().toISOString();
      return s;
    }
  } catch (e) { /* private mode or blocked storage */ }
  return fresh();
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
}

export const store = {
  get state() { return state; },

  stage(levelId, stageId) {
    return state.progress[levelId]?.[stageId] || null;
  },

  finishStage(levelId, stageId, result) {
    const lv = (state.progress[levelId] ||= {});
    const prev = lv[stageId];
    lv[stageId] = {
      done: true,
      stars: Math.max(prev?.stars || 0, result.stars),
      firstTry: result.firstTry,
      total: result.total,
      mistakes: result.mistakes,
      fixed: result.fixed,      // growth mode: questions he put right himself after a mistake
      plays: (prev?.plays || 0) + 1,
      at: new Date().toISOString(),
    };
    save();
  },

  resetLevel(levelId) {
    delete state.progress[levelId];
    for (const k of Object.keys(state.runs || {})) if (k.startsWith(`${levelId}/`)) delete state.runs[k];
    save();
  },

  // growth mode: a stage in progress, so leaving and coming back continues where he was (it never restarts)
  run(key) { return state.runs?.[key] || null; },
  saveRun(key, run) { (state.runs ||= {})[key] = { ...run, at: Date.now() }; save(); },
  clearRun(key) { if (state.runs?.[key]) { delete state.runs[key]; save(); } },

  // returns true the first time this kind of block is ever obtained
  addBlock(type, n = 1) {
    state.inventory[type] = (state.inventory[type] || 0) + n;
    state.totalBlocks += n;
    const isNew = !state.found[type];
    if (isNew) state.found[type] = new Date().toISOString();
    save();
    return isNew;
  },

  // a block dug back out of the build area (not a new reward)
  returnBlock(type) {
    state.inventory[type] = (state.inventory[type] || 0) + 1;
    save();
  },

  takeBlock(type) {
    if (!state.inventory[type]) return false;
    state.inventory[type]--;
    save();
    return true;
  },

  addXP(n) {
    state.xp = (state.xp || 0) + n;
    save();
  },

  // one-time rewards; returns false if already earned
  achieve(id) {
    if (state.achievements[id]) return false;
    state.achievements[id] = new Date().toISOString();
    save();
    return true;
  },

  // workbench: inputs/outputs are block types or material keys (anything not a block lives in `items`)
  count(t, isBlock) {
    return (isBlock ? state.inventory[t] : state.items[t]) || 0;
  },
  // take every input; false (and nothing taken) if something is missing
  spend(inputs, isBlock) {
    if (Object.entries(inputs).some(([t, n]) => this.count(t, isBlock(t)) < n)) return false;
    for (const [t, n] of Object.entries(inputs)) {
      if (isBlock(t)) state.inventory[t] -= n; else state.items[t] -= n;
    }
    save();
    return true;
  },
  gainItem(t, n = 1) {
    state.items[t] = (state.items[t] || 0) + n;
    save();
  },
  setTool(id) { state.tools[id] = new Date().toISOString(); save(); },
  setFurnace(f) { state.furnace = f; save(); },
  setFishing(f) { state.fishing = f; save(); },
  tamePet(id) { state.pets[id] = new Date().toISOString(); save(); },
  // an answer to a level question (first try or not) moves it up or down the review boxes
  recordItem(key, firstTry, today) {
    if (!key) return;
    state.bank ||= {};
    const b = state.bank[key] || { box: 1, due: today, seen: 0 };
    b.seen++;
    if (firstTry) { b.box = Math.min(5, b.box + 1); b.due = today + [1, 1, 2, 4, 8, 16][b.box]; }
    else { b.box = 0; b.due = today + 1; }
    state.bank[key] = b;
    save();
  },
  setDaily(d) { state.daily = d; save(); },
  bump(stat, n = 1) { state.stats[stat] = (state.stats[stat] || 0) + n; save(); },
  claimTrophy(id) { state.trophies[id] = (state.trophies[id] || 0) + 1; save(); },

  setExploreTime(t) { state.exploreTime = t; save(); },

  setWorld3d(world) {
    state.world3d = world;
    save();
  },

  resetAll() {
    state = fresh();
    save();
  },
};
