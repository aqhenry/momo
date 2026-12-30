// Every collectible block: name, rarity, and procedural 16x16 pixel textures (original art, Minecraft-like feel).
// A block may have a different top (and bottom) texture, e.g. grass, logs, pumpkins.

export const RARITY = [
  { key: 'common', name: '普通', color: '#d8d8d8' },
  { key: 'uncommon', name: '优秀', color: '#6fdc4f' },
  { key: 'rare', name: '稀有', color: '#4fb8ff' },
  { key: 'epic', name: '史诗', color: '#c870ff' },
  { key: 'legendary', name: '传说', color: '#ffb020' },
];

// keys are stored in saved inventories/worlds, so never rename one.
// `set`: blocks that only drop in adventures with that blockSet (each new adventure brings its own).
export const BLOCKS = {
  // 通用探索方块：所有冒险都可掉落，贴图均为原创。
  coal_ore: { name: '煤矿石', rarity: 0 },
  iron_ore: { name: '铁矿石', rarity: 1 },
  redstone_ore: { name: '红石矿石', rarity: 2 },
  emerald_block: { name: '绿宝石块', rarity: 3 },
  tnt: { name: 'TNT 方块', rarity: 2 },
  sea_lantern: { name: '海晶灯', rarity: 3, glow: true },
  magma: { name: '岩浆块', rarity: 2, glow: true },
  end_stone: { name: '末地石', rarity: 1 },
  nether_bricks: { name: '下界砖', rarity: 1 },
  beacon: { name: '信标方块', rarity: 4, glow: true, clear: true },

  grass:   { name: '草方块', rarity: 0 },
  dirt:    { name: '泥土', rarity: 0 },
  stone:   { name: '石头', rarity: 0 },
  cobble:  { name: '圆石', rarity: 0 },
  sand:    { name: '沙子', rarity: 0 },
  gravel:  { name: '沙砾', rarity: 0 },
  log:     { name: '原木', rarity: 0 },
  planks:  { name: '木板', rarity: 0 },
  leaves:  { name: '树叶', rarity: 0 },
  glass:   { name: '玻璃', rarity: 0, clear: true },
  snow:    { name: '雪块', rarity: 0 },
  clay:    { name: '黏土', rarity: 0 },

  brick:         { name: '红砖', rarity: 1 },
  sandstone:     { name: '砂岩', rarity: 1 },
  birch_planks:  { name: '白桦木板', rarity: 1 },
  spruce_planks: { name: '云杉木板', rarity: 1 },
  wool_white:    { name: '白羊毛', rarity: 1 },
  wool_red:      { name: '红羊毛', rarity: 1 },
  wool_blue:     { name: '蓝羊毛', rarity: 1 },
  wool_yellow:   { name: '黄羊毛', rarity: 1 },
  wool_pink:     { name: '粉羊毛', rarity: 1 },
  hay:           { name: '干草块', rarity: 1 },
  pumpkin:       { name: '南瓜', rarity: 1 },
  melon:         { name: '西瓜', rarity: 1 },
  bookshelf:     { name: '书架', rarity: 1 },
  ice:           { name: '冰', rarity: 1, clear: true },
  terracotta:    { name: '陶瓦', rarity: 1 },

  toy_red:       { name: '红积木', rarity: 2 },
  toy_blue:      { name: '蓝积木', rarity: 2 },
  toy_yellow:    { name: '黄积木', rarity: 2 },
  toy_green:     { name: '绿积木', rarity: 2 },
  lamp:          { name: '萤石灯', rarity: 2, glow: true },
  iron_block:    { name: '铁块', rarity: 2 },
  copper_block:  { name: '铜块', rarity: 2 },
  mossy_cobble:  { name: '苔石', rarity: 2 },
  cherry_planks: { name: '樱花木板', rarity: 2 },
  lapis_block:   { name: '青金石块', rarity: 2 },
  quartz:        { name: '石英块', rarity: 2 },

  gold:           { name: '金块', rarity: 3 },
  emerald:        { name: '绿宝石矿', rarity: 3 },
  diamond:        { name: '钻石矿', rarity: 3 },
  amethyst:       { name: '紫水晶', rarity: 3 },
  obsidian:       { name: '黑曜石', rarity: 3 },
  slime:          { name: '史莱姆块', rarity: 3, clear: true },
  redstone_block: { name: '红石块', rarity: 3 },
  prismarine:     { name: '海晶石', rarity: 3 },

  diamond_block: { name: '钻石块', rarity: 4 },
  rainbow:       { name: '彩虹方块', rarity: 4 },
  star_block:    { name: '星空方块', rarity: 4, glow: true },
  crystal_core:  { name: '能量水晶', rarity: 4, glow: true, clear: true },

  // 第二大关 · 数学
  crafting_table: { name: '工作台', rarity: 1, set: 'math' },
  furnace:        { name: '熔炉', rarity: 1, set: 'math' },
  bee_nest:       { name: '蜂巢', rarity: 2, set: 'math' },
  honey_block:    { name: '蜂蜜块', rarity: 2, set: 'math', clear: true },
  ...Object.fromEntries([...'0123456789'].map(d => [`num_${d}`, { name: `数字${d}`, rarity: 2, set: 'math' }])),
  golden_apple_block: { name: '金苹果块', rarity: 4, set: 'math', glow: true },

  // 第三大关 · 拼音秘境
  drum_block:     { name: '鼓面方块', rarity: 1, set: 'jqx' },
  letter_j:       { name: '字母 j 方块', rarity: 2, set: 'jqx' },
  letter_q:       { name: '字母 q 方块', rarity: 2, set: 'jqx' },
  letter_x:       { name: '字母 x 方块', rarity: 2, set: 'jqx' },
  chess_board:    { name: '棋盘方块', rarity: 3, set: 'jqx' },
  pinyin_crystal: { name: '拼音水晶', rarity: 4, set: 'jqx', glow: true },

  // 第五大关 · 村庄图书馆（语文 + 英语）
  moss_block:    { name: '苔藓块', rarity: 1, set: 'ch5' },
  cherry_leaves: { name: '樱花树叶', rarity: 1, set: 'ch5' },
  loom:          { name: '织布机', rarity: 2, set: 'ch5' },
  note_block:    { name: '音符盒', rarity: 2, set: 'ch5' },
  // `obtain`: never drops from questions or chests — only crafting or an achievement gives one.
  jade_terracotta:    { name: '碧玉带釉陶瓦', rarity: 3, obtain: 'achieve' },
  sky_terracotta:     { name: '苍天带釉陶瓦', rarity: 3, obtain: 'achieve' },
  jukebox:            { name: '唱片机', rarity: 3, obtain: 'achieve' },
  chiseled_bookshelf: { name: '雕纹书架', rarity: 3, obtain: 'craft' },
  enchanting_table:   { name: '附魔台', rarity: 4, obtain: 'craft', glow: true },

  // 第六大关 · 海底神殿（数学）
  sponge:          { name: '海绵', rarity: 1, set: 'ocean' },
  dried_kelp:      { name: '干海带块', rarity: 1, set: 'ocean' },
  tube_coral:      { name: '管珊瑚块', rarity: 2, set: 'ocean' },
  dark_prismarine: { name: '暗海晶石', rarity: 2, set: 'ocean' },
  conduit:         { name: '潮涌核心', rarity: 4, obtain: 'achieve', glow: true, clear: true },

  // 第七大关 · 冰雪拼音堡（语文第一二单元）
  packed_ice:     { name: '浮冰', rarity: 1, set: 'snow', clear: true },
  powder_snow:    { name: '细雪', rarity: 1, set: 'snow' },
  calcite:        { name: '方解石', rarity: 2, set: 'snow' },
  blue_ice:       { name: '蓝冰', rarity: 2, set: 'snow', clear: true },
  lodestone:      { name: '磁石', rarity: 3, obtain: 'achieve' },
  respawn_anchor: { name: '重生锚', rarity: 4, obtain: 'achieve', glow: true },
  // 工作台进阶：只能用钻石镐合成
  netherite_block: { name: '下界合金块', rarity: 4, obtain: 'craft' },
  gold_block_craft: { name: '金砖墙', rarity: 3, obtain: 'craft' },

  // 第八大关 · 丛林算术营（数学）
  jungle_log:      { name: '丛林原木', rarity: 1, set: 'jungle' },
  jungle_leaves:   { name: '丛林树叶', rarity: 1, set: 'jungle' },
  mangrove_planks: { name: '红树林木板', rarity: 2, set: 'jungle' },
  melon_block2:    { name: '可可豆块', rarity: 2, set: 'jungle' },
  froglight:       { name: '赭黄蛙明灯', rarity: 4, obtain: 'achieve', glow: true },
  // 第九大关 · 风吹竹林（语文）
  bamboo_block:    { name: '竹块', rarity: 1, set: 'bamboo' },
  azalea_leaves:   { name: '盛开的杜鹃树叶', rarity: 1, set: 'bamboo' },
  bamboo_mosaic:   { name: '竹马赛克', rarity: 2, set: 'bamboo' },
  wind_block:      { name: '旋风方块', rarity: 3, obtain: 'achieve' },
  sunflower_block: { name: '向日葵方块', rarity: 3, obtain: 'achieve', glow: true },
  // English unit 5 (国王的动物园)
  mud_bricks:       { name: '泥砖', rarity: 1, set: 'zoo' },
  dark_oak_planks:  { name: '深色橡木板', rarity: 1, set: 'zoo' },
  honeycomb_block:  { name: '蜜脾块', rarity: 2, set: 'zoo' },
  turtle_egg_block: { name: '海龟蛋块', rarity: 2, set: 'zoo' },
  crown_block:      { name: '王冠方块', rarity: 4, obtain: 'achieve', glow: true },
  // 雪地小画家 (语文: 雪地里的小画家, 秋天, ai ei ui)
  maple_leaves:     { name: '枫树叶', rarity: 1, set: 'snowpaint' },
  pawprint_snow:    { name: '脚印雪块', rarity: 1, set: 'snowpaint' },
  plum_blossom:     { name: '梅花方块', rarity: 2, set: 'snowpaint' },
  paint_block:      { name: '颜料方块', rarity: 2, set: 'snowpaint' },
  easel_block:      { name: '画架方块', rarity: 3, obtain: 'achieve' },
  autumn_block:     { name: '金秋方块', rarity: 3, obtain: 'achieve', glow: true },
  // 巨人来了 (英语: P41 letters, The Hungry Giant, 3A "When did you start ...?")
  bread_block:      { name: '面包块', rarity: 1, set: 'giant' },
  butter_block:     { name: '黄油块', rarity: 1, set: 'giant' },
  polka_wool:       { name: '红点布块', rarity: 2, set: 'giant' },
  birthday_cake:    { name: '生日蛋糕块', rarity: 2, set: 'giant' },
  honey_jar_block:  { name: '蜂蜜罐方块', rarity: 3, obtain: 'achieve', glow: true },
  growth_chart:     { name: '身高尺方块', rarity: 3, obtain: 'achieve' },
  // 森林运动会 (数学: 第4单元 10以内数加与减)
  track_block:      { name: '跑道块', rarity: 1, set: 'sports' },
  rope_block:       { name: '拔河绳块', rarity: 1, set: 'sports' },
  bunting_block:    { name: '彩旗方块', rarity: 2, set: 'sports' },
  scoreboard_block: { name: '记分牌方块', rarity: 2, set: 'sports' },
  gold_medal:       { name: '金牌方块', rarity: 4, obtain: 'achieve', glow: true },
  // 方块之夜 (英语: 长句子磨耳朵, 农场之夜 / 我的镐子 stories)
  stable_planks:    { name: '马厩木板', rarity: 1, set: 'night' },
  saddle_block:     { name: '马鞍方块', rarity: 1, set: 'night' },
  night_sky_block:  { name: '夜空方块', rarity: 2, set: 'night' },
  moon_lamp:        { name: '月光灯', rarity: 2, set: 'night', glow: true },
  horseshoe_block:  { name: '马蹄铁方块', rarity: 3, obtain: 'achieve' },
  // 钟楼修理师 (数学: 认识钟表 整时和半时)
  gear_block:       { name: '齿轮方块', rarity: 1, set: 'clock' },
  bell_block:       { name: '铜钟方块', rarity: 1, set: 'clock' },
  hourglass_block:  { name: '沙漏方块', rarity: 2, set: 'clock' },
  sundial_block:    { name: '日晷方块', rarity: 2, set: 'clock' },
  tower_clock:      { name: '钟楼大钟', rarity: 3, obtain: 'achieve', glow: true },
  // 汉字工坊 (yuwen-u6): drop set and achievements
  scroll_block:     { name: '卷轴方块', rarity: 1, set: 'workshop' },
  inkstone_block:   { name: '砚台方块', rarity: 1, set: 'workshop' },
  lectern_block:    { name: '讲台方块', rarity: 2, set: 'workshop' },
  cartography_block: { name: '制图台', rarity: 2, set: 'workshop' },
  couplet_block:    { name: '对联方块', rarity: 3, obtain: 'achieve' },
  red_star_block:   { name: '红星方块', rarity: 3, obtain: 'achieve', glow: true },
  jade_plate_block: { name: '白玉盘', rarity: 3, obtain: 'achieve', glow: true },
  hanzi_table:      { name: '汉字合成台', rarity: 3, obtain: 'achieve', glow: true },
  // 告示牌小镇 (听写)
  signboard_block:  { name: '告示牌方块', rarity: 1, set: 'sign' },
  pencil_block:     { name: '铅笔方块', rarity: 1, set: 'sign' },
  tianzige_block:   { name: '田字格方块', rarity: 2, set: 'sign' },
  mailbox_block:    { name: '信箱方块', rarity: 2, set: 'sign' },
  gold_pen_block:   { name: '金笔方块', rarity: 3, obtain: 'achieve', glow: true },
  town_gate_block:  { name: '小镇牌坊', rarity: 3, obtain: 'achieve' },
  // 月亮船 (第七单元复习)
  paper_boat_block: { name: '纸船方块', rarity: 1, set: 'moonboat' },
  night_cloud_block: { name: '夜云方块', rarity: 1, set: 'moonboat' },
  star_glass:       { name: '星星玻璃', rarity: 2, set: 'moonboat', glow: true },
  telescope_block:  { name: '望远镜方块', rarity: 2, set: 'moonboat' },
  moon_boat_block:  { name: '月亮船方块', rarity: 3, obtain: 'achieve', glow: true },
  two_treasures_block: { name: '两件宝方块', rarity: 3, obtain: 'achieve' },
  compass_rose_block: { name: '罗盘方块', rarity: 3, obtain: 'achieve' },
  galaxy_block:     { name: '银河方块', rarity: 4, obtain: 'achieve', glow: true },
  // daily dungeon check-in streaks (js/battle.js)
  campfire_block:   { name: '篝火方块', rarity: 2, obtain: 'achieve', glow: true },
  lantern_block:    { name: '灯笼方块', rarity: 3, obtain: 'achieve', glow: true },
  meteor_block:     { name: '流星方块', rarity: 3, obtain: 'achieve', glow: true },
  aurora_block:     { name: '极光方块', rarity: 4, obtain: 'achieve', glow: true },
  // 每日磨耳朵 check-in streaks (js/listen.js)
  music_box_block:  { name: '音乐盒方块', rarity: 2, obtain: 'achieve' },
  echo_shell_block: { name: '海螺方块', rarity: 3, obtain: 'achieve' },
  gramophone_block: { name: '留声机方块', rarity: 3, obtain: 'achieve' },
  golden_horn_block:{ name: '金喇叭方块', rarity: 4, obtain: 'achieve', glow: true },
  // adventure boss trophies (js/battle.js buildBoss): a banner per adventure, given the first time its boss is beaten
  trophy_jqx:       { name: '秘境旗帜', rarity: 3, obtain: 'achieve' },
  trophy_mine:      { name: '矿洞旗帜', rarity: 3, obtain: 'achieve' },
  trophy_library:   { name: '图书馆旗帜', rarity: 3, obtain: 'achieve' },
  trophy_ocean:     { name: '神殿旗帜', rarity: 3, obtain: 'achieve' },
  trophy_ice:       { name: '冰堡旗帜', rarity: 3, obtain: 'achieve' },
  trophy_jungle:    { name: '丛林旗帜', rarity: 3, obtain: 'achieve' },
  trophy_bamboo:    { name: '竹林旗帜', rarity: 3, obtain: 'achieve' },
  trophy_zoo:       { name: '动物园旗帜', rarity: 3, obtain: 'achieve' },
  trophy_paint:     { name: '画家旗帜', rarity: 3, obtain: 'achieve' },
  trophy_giant:     { name: '巨人旗帜', rarity: 3, obtain: 'achieve' },
  trophy_sports:    { name: '运动会旗帜', rarity: 3, obtain: 'achieve' },
  trophy_night:     { name: '夜晚旗帜', rarity: 3, obtain: 'achieve' },
  trophy_clock:     { name: '钟楼旗帜', rarity: 3, obtain: 'achieve' },
  trophy_hanzi:     { name: '工坊旗帜', rarity: 3, obtain: 'achieve' },
  trophy_sign:      { name: '小镇旗帜', rarity: 3, obtain: 'achieve' },
  trophy_moonboat:  { name: '月亮船旗帜', rarity: 3, obtain: 'achieve' },
};

// blocks of a rarity that can drop in an adventure using `set` (base blocks always can)
export const blocksOfRarity = (r, set) => Object.keys(BLOCKS).filter(k => BLOCKS[k].rarity === r && !BLOCKS[k].obtain && (!BLOCKS[k].set || BLOCKS[k].set === set));

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const hash = str => [...str].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function shade([r, g, b], k) {
  const f = v => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

const each = fn => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) fn(x, y); };

// a banner: dark frame, cloth hanging from a rod with a notched bottom, an emblem in the middle
function bannerOf(px, bg, fg, emblem) {
  const E = {
    diamond: (x, y) => Math.abs(x - 7.5) + Math.abs(y - 7) < 3.5,
    cross: (x, y) => (Math.abs(x - 7.5) < 1 && Math.abs(y - 7) < 4) || (Math.abs(y - 7) < 1 && Math.abs(x - 7.5) < 4),
    stripes: (x, y) => y % 3 === 0 && y > 2 && y < 12,
    wave: (x, y) => Math.abs(y - 7 - Math.round(Math.sin(x * 0.9) * 1.5)) < 1,
    star: (x, y) => (Math.abs(x - 7.5) < 1 || Math.abs(y - 7) < 1 || Math.abs(Math.abs(x - 7.5) - Math.abs(y - 7)) < 0.8) && Math.hypot(x - 7.5, y - 7) < 4.5,
    circle: (x, y) => Math.abs(Math.hypot(x - 7.5, y - 7) - 2.8) < 0.9,
    bars: (x, y) => (x === 5 || x === 10) && y > 2 && y < 12,
    crown: (x, y) => (y >= 8 && y <= 9 && x >= 4 && x <= 11) || (y >= 5 && y < 8 && [4, 7, 8, 11].includes(x)) || (y === 4 && (x === 7 || x === 8)),
    dots: (x, y) => [[5, 5], [10, 6], [6, 10], [10, 10]].some(([cx, cy]) => Math.hypot(x - cx, y - cy) < 1.5),
    hive: (x, y) => y >= 3 && y <= 11 && Math.abs(x - 7.5) < 4.5 - Math.abs(y - 8) * 0.45 && y % 2 === 1,
    clock: (x, y) => Math.abs(Math.hypot(x - 7.5, y - 7) - 3.6) < 0.7 || (x === 7 && y >= 4 && y <= 7) || (y === 7 && x >= 7 && x <= 9),
    tian: (x, y) => x >= 4 && x <= 10 && y >= 3 && y <= 9 && (x === 4 || x === 10 || y === 3 || y === 9 || x === 7 || y === 6),
    crescent: (x, y) => Math.hypot(x - 7.5, y - 6.5) < 4.3 && Math.hypot(x - 7.5, y - 3.8) > 4,
    pen: (x, y) => (Math.abs(x + y - 14) <= 1 && x >= 5 && x <= 11 && y >= 3) || (x === 4 && y === 10),
  }[emblem];
  const rgb = [1, 3, 5].map(i => parseInt(bg.slice(i, i + 2), 16));
  each((x, y) => {
    const rod = y === 1 && x > 1 && x < 14;
    const cloth = x >= 2 && x <= 13 && y >= 2 && (y <= 12 || (y <= 14 && Math.abs(x - 7.5) > 2));
    const frame = x === 0 || y === 0 || x === 15 || y === 15;
    px(x, y, rod ? '#ffd23a' : cloth ? (x === 2 || x === 13 ? shade(rgb, 0.8) : E(x, y) ? fg : bg) : frame ? '#5a3a1e' : '#8a6038');
  });
}
// a five-pointed star (point up) for 16x16 textures
function inStar(x, y, cx, cy, R, r0 = R * 0.42) {
  const pts = Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r0 : R; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; });
  let inside = false;
  for (let i = 0, j = 9; i < 10; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const edgeK = (x, y) => (x === 0 || y === 0 ? 1.18 : x === 15 || y === 15 ? 0.75 : 1);

function noise(px, rand, base, spread = 0.18) {
  each((x, y) => px(x, y, shade(base, 1 - spread + rand() * spread * 2)));
}
function ore(px, rand, color, host = [125, 125, 125]) {
  noise(px, rand, host, 0.12);
  for (let i = 0; i < 6; i++) {
    const cx = 2 + Math.floor(rand() * 12), cy = 2 + Math.floor(rand() * 12);
    px(cx, cy, shade(color, 1.2)); px(cx + 1, cy, shade(color, 0.95));
    px(cx, cy + 1, shade(color, 0.8)); px(cx + 1, cy + 1, shade(color, 1));
  }
}
function metal(px, rand, color, lines = false) {
  each((x, y) => {
    const line = lines && (y === 5 || y === 10);
    px(x, y, shade(color, edgeK(x, y) * (line ? 0.85 : 0.94 + rand() * 0.1)));
  });
}
function planksOf(px, rand, color) {
  each((x, y) => {
    const seam = y % 4 === 3 || x === ((y >> 2) % 2 ? 4 : 11);
    px(x, y, shade(color, seam ? 0.7 : 0.92 + rand() * 0.14));
  });
}
function wool(px, rand, color) {
  each((x, y) => px(x, y, shade(color, ((x + y * 3) % 5 === 0 ? 0.88 : 1) * (0.94 + rand() * 0.1))));
}
function toy(px, color) {
  each((x, y) => px(x, y, shade(color, edgeK(x, y))));
  for (const [sx, sy] of [[4, 4], [11, 4], [4, 11], [11, 11]]) {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (dx * dx + dy * dy <= 5) px(sx + dx, sy + dy, shade(color, dy < 0 || dx < 0 ? 1.25 : 0.85));
    }
  }
}
function clearPane(px, edge, fill, glint = 'rgba(255,255,255,0.9)') {
  each((x, y) => {
    const border = x === 0 || y === 0 || x === 15 || y === 15;
    const shine = (x + y === 6 || x + y === 7) && x < 8;
    px(x, y, border ? edge : shine ? glint : fill);
  });
}
function rings(px, rand, bark, wood) {
  each((x, y) => {
    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    px(x, y, d > 6.5 ? shade(bark, 0.9 + rand() * 0.2) : shade(wood, Math.floor(d) % 2 ? 0.88 : 1));
  });
}

// side textures (also used for flat icons, backgrounds, the 2D map)
const PAINT = {
  dirt: (px, r) => noise(px, r, [134, 96, 67], 0.22),
  grass: (px, r) => {
    noise(px, r, [134, 96, 67], 0.22);
    for (let x = 0; x < 16; x++) {
      const h = 3 + Math.floor(r() * 3);
      for (let y = 0; y < h; y++) px(x, y, shade([95, 159, 53], 0.85 + r() * 0.3));
    }
  },
  stone: (px, r) => noise(px, r, [125, 125, 125], 0.12),
  cobble: (px, r) => {
    noise(px, r, [120, 120, 120], 0.25);
    for (let i = 0; i < 16; i++) px(Math.floor(r() * 16), Math.floor(r() * 16), 'rgb(70,70,70)');
  },
  sand: (px, r) => noise(px, r, [219, 207, 163], 0.06),
  gravel: (px, r) => each((x, y) => px(x, y, shade([[130, 124, 120], [110, 102, 98], [150, 140, 132]][Math.floor(r() * 3)], 0.9 + r() * 0.2))),
  log: (px, r) => each((x, y) => px(x, y, shade([102, 81, 50], (x % 4 === 0 ? 0.75 : 1) * (0.9 + r() * 0.2)))),
  planks: (px, r) => planksOf(px, r, [162, 130, 78]),
  leaves: (px, r) => each((x, y) => px(x, y, r() < 0.15 ? 'rgb(40,80,25)' : shade([72, 140, 45], 0.75 + r() * 0.45))),
  glass: px => clearPane(px, 'rgb(200,230,240)', 'rgba(190,225,240,0.3)'),
  snow: (px, r) => noise(px, r, [242, 248, 252], 0.04),
  clay: (px, r) => noise(px, r, [160, 166, 179], 0.05),

  brick: (px, r) => each((x, y) => {
    const row = y >> 2, mortar = y % 4 === 3 || (x + (row % 2 ? 4 : 0)) % 8 === 7;
    px(x, y, mortar ? 'rgb(180,170,160)' : shade([150, 74, 58], 0.9 + r() * 0.2));
  }),
  sandstone: (px, r) => each((x, y) => px(x, y, shade([216, 200, 150], (y < 3 ? 1.06 : y > 12 ? 0.86 : y % 4 === 1 ? 0.93 : 1) * (0.97 + r() * 0.06)))),
  birch_planks: (px, r) => planksOf(px, r, [196, 178, 123]),
  spruce_planks: (px, r) => planksOf(px, r, [115, 85, 50]),
  wool_white: (px, r) => wool(px, r, [234, 236, 236]),
  wool_red: (px, r) => wool(px, r, [176, 46, 38]),
  wool_blue: (px, r) => wool(px, r, [53, 57, 157]),
  wool_yellow: (px, r) => wool(px, r, [248, 198, 39]),
  wool_pink: (px, r) => wool(px, r, [237, 141, 172]),
  hay: (px, r) => each((x, y) => px(x, y, (y === 3 || y === 12) ? 'rgb(120,40,30)' : shade([196, 160, 40], (x % 3 === 0 ? 0.85 : 1) * (0.92 + r() * 0.16)))),
  pumpkin: (px, r) => each((x, y) => px(x, y, shade([214, 120, 24], (x % 5 === 0 ? 0.8 : 1) * (0.93 + r() * 0.1)))),
  melon: (px, r) => each((x, y) => px(x, y, shade((x + (y >> 2)) % 4 < 2 ? [100, 160, 40] : [70, 125, 30], 0.93 + r() * 0.12))),
  bookshelf: (px, r) => {
    planksOf(px, r, [162, 130, 78]);
    const colors = [[160, 40, 40], [40, 80, 160], [50, 130, 60], [190, 150, 50], [120, 60, 140]];
    for (const y0 of [1, 9]) {
      for (let x = 1; x < 15; x++) {
        const c = colors[Math.floor(r() * colors.length)];
        const h = 5 + (r() < 0.3 ? 0 : 1);
        for (let y = y0 + (6 - h); y < y0 + 6; y++) px(x, y, shade(c, x % 2 ? 1 : 0.85));
      }
    }
  },
  ice: px => clearPane(px, 'rgb(160,200,255)', 'rgba(150,190,255,0.55)'),
  terracotta: (px, r) => noise(px, r, [161, 83, 37], 0.05),

  toy_red: px => toy(px, [214, 40, 40]),
  toy_blue: px => toy(px, [30, 110, 220]),
  toy_yellow: px => toy(px, [245, 200, 30]),
  toy_green: px => toy(px, [40, 170, 70]),
  lamp: (px, r) => each((x, y) => px(x, y, r() < 0.3 ? 'rgb(255,240,170)' : shade([200, 150, 70], 0.8 + r() * 0.5))),
  iron_block: (px, r) => metal(px, r, [220, 220, 220], true),
  copper_block: (px, r) => {
    metal(px, r, [196, 110, 80]);
    for (let i = 0; i < 10; i++) px(Math.floor(r() * 16), Math.floor(r() * 16), 'rgb(90,170,140)');
  },
  mossy_cobble: (px, r) => {
    PAINT.cobble(px, r);
    for (let i = 0; i < 40; i++) px(Math.floor(r() * 16), Math.floor(r() * 16), shade([80, 120, 50], 0.8 + r() * 0.4));
  },
  cherry_planks: (px, r) => planksOf(px, r, [226, 168, 160]),
  lapis_block: (px, r) => {
    metal(px, r, [38, 72, 160]);
    for (let i = 0; i < 8; i++) px(1 + Math.floor(r() * 14), 1 + Math.floor(r() * 14), 'rgb(230,190,60)');
  },
  quartz: (px, r) => each((x, y) => px(x, y, shade([236, 230, 222], edgeK(x, y) * (0.98 + r() * 0.04)))),

  gold: (px, r) => metal(px, r, [245, 205, 60]),
  emerald: (px, r) => ore(px, r, [40, 200, 90]),
  diamond: (px, r) => ore(px, r, [90, 225, 225]),
  amethyst: (px, r) => each((x, y) => {
    const facet = ((x * 3 + y * 5) % 7) / 7;
    px(x, y, shade([150, 90, 210], 0.75 + facet * 0.5 + r() * 0.08));
  }),
  obsidian: (px, r) => each((x, y) => px(x, y, r() < 0.08 ? 'rgb(90,50,130)' : shade([24, 16, 38], 0.8 + r() * 0.5))),
  slime: px => each((x, y) => {
    const inner = x > 3 && x < 12 && y > 3 && y < 12;
    const border = x === 0 || y === 0 || x === 15 || y === 15;
    px(x, y, border ? 'rgb(90,170,70)' : inner ? 'rgba(100,190,80,0.85)' : 'rgba(130,210,110,0.5)');
  }),
  redstone_block: (px, r) => {
    metal(px, r, [175, 25, 15]);
    for (let i = 0; i < 12; i++) px(Math.floor(r() * 16), Math.floor(r() * 16), 'rgb(110,10,5)');
  },
  prismarine: (px, r) => each((x, y) => px(x, y, shade(r() < 0.5 ? [90, 170, 150] : [70, 140, 150], 0.85 + r() * 0.3))),

  diamond_block: (px, r) => each((x, y) => {
    const glint = (x + y) % 6 === 0 && x < 12;
    px(x, y, glint ? 'rgb(230,255,255)' : shade([100, 230, 225], edgeK(x, y) * (0.93 + r() * 0.1)));
  }),
  rainbow: px => {
    const bands = [[230, 60, 60], [240, 150, 40], [245, 215, 50], [70, 190, 80], [60, 140, 230], [140, 80, 210]];
    each((x, y) => px(x, y, shade(bands[Math.floor(((y + x * 0.25) % 16) / 16 * 6)], edgeK(x, y))));
    for (const [x, y] of [[3, 3], [12, 5], [6, 11]]) { px(x, y, '#fff'); px(x + 1, y, 'rgba(255,255,255,.6)'); px(x, y + 1, 'rgba(255,255,255,.6)'); }
  },
  star_block: (px, r) => {
    each((x, y) => px(x, y, shade([20, 24, 70], edgeK(x, y) * (0.85 + r() * 0.3))));
    for (let i = 0; i < 7; i++) {
      const x = 1 + Math.floor(r() * 14), y = 1 + Math.floor(r() * 14);
      px(x, y, '#fff7b0'); if (i < 3) { px(x - 1, y, '#e8d060'); px(x + 1, y, '#e8d060'); px(x, y - 1, '#e8d060'); px(x, y + 1, '#e8d060'); }
    }
  },
  crystal_core: px => {
    clearPane(px, 'rgb(170,230,240)', 'rgba(170,230,240,0.3)');
    each((x, y) => {
      const d = Math.abs(x - 7.5) + Math.abs(y - 7.5);
      if (d < 5) px(x, y, d < 2.5 ? '#e8ffff' : '#4fe0f0');
    });
  },
};

// 3x5 digit glyphs for the number blocks
const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
const DIGIT_COLORS = [[90, 90, 100], [214, 60, 50], [235, 140, 40], [235, 200, 40], [70, 170, 70],
  [50, 160, 200], [60, 100, 210], [130, 80, 200], [210, 90, 160], [120, 80, 50]];
function numberBlock(px, d) {
  const c = DIGIT_COLORS[d];
  each((x, y) => px(x, y, shade(c, edgeK(x, y))));
  const glyph = DIGITS[d];
  for (let gy = 0; gy < 5; gy++) for (let gx = 0; gx < 3; gx++) {
    if (glyph[gy * 3 + gx] !== '1') continue;
    for (let k = 0; k < 4; k++) {
      const x = 5 + gx * 2 + (k & 1), y = 3 + gy * 2 + (k >> 1);
      px(x + 1, y + 1, shade(c, 0.55));
      px(x, y, '#ffffff');
    }
  }
}
for (let d = 0; d < 10; d++) PAINT[`num_${d}`] = px => numberBlock(px, d);

const LETTER_GLYPHS = {
  j: ['00010', '00000', '00010', '00010', '00010', '10010', '01100'],
  q: ['00000', '01110', '10010', '10010', '01110', '00010', '00011'],
  x: ['00000', '10001', '01010', '00100', '01010', '10001', '00000'],
};
for (const [i, letter] of ['j', 'q', 'x'].entries()) {
  PAINT[`letter_${letter}`] = px => {
    const color = [[45, 117, 204], [185, 85, 157], [36, 151, 119]][i];
    each((x, y) => px(x, y, shade(color, edgeK(x, y))));
    LETTER_GLYPHS[letter].forEach((row, y) => [...row].forEach((bit, x) => {
      if (bit === '1') for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) px(3 + x * 2 + dx, 1 + y * 2 + dy, '#fff7d5');
    }));
  };
}

Object.assign(PAINT, {
  drum_block: (px, r) => {
    metal(px, r, [174, 46, 45]);
    each((x, y) => {
      if (y < 2 || y > 13) px(x, y, '#edc66c');
      else if ((x + y) % 8 === 0 || (x - y + 16) % 8 === 0) px(x, y, '#e8cb9a');
    });
  },
  chess_board: px => each((x, y) => {
    const border = x < 2 || y < 2 || x > 13 || y > 13;
    px(x, y, border ? '#795537' : (Math.floor((x - 2) / 3) + Math.floor((y - 2) / 3)) % 2 ? '#3a352f' : '#f1dfab');
  }),
  pinyin_crystal: px => {
    each((x, y) => px(x, y, shade([61, 46, 123], edgeK(x, y))));
    const glyph = ['10001', '00000', '10001', '10001', '10001', '10001', '01110'];
    glyph.forEach((row, y) => [...row].forEach((bit, x) => {
      if (bit === '1') for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) px(3 + x * 2 + dx, 1 + y * 2 + dy, y < 2 ? '#ffe59a' : '#8ef4ed');
    }));
    px(1, 8, '#fff6b8'); px(14, 5, '#fff6b8');
  },
  crafting_table: (px, r) => {
    planksOf(px, r, [162, 120, 70]);
    for (let y = 5; y < 13; y++) px(4, y, 'rgb(80,55,30)');                       // saw handle
    for (let x = 3; x < 7; x++) px(x, 5, 'rgb(170,170,170)');
    for (let y = 4; y < 12; y++) px(11, y, 'rgb(90,60,30)');                       // hammer
    for (let x = 9; x < 14; x++) { px(x, 4, 'rgb(150,150,150)'); px(x, 5, 'rgb(120,120,120)'); }
  },
  furnace: (px, r) => {
    PAINT.cobble(px, r);
    for (let y = 8; y < 14; y++) for (let x = 4; x < 12; x++) px(x, y, y > 11 ? (r() < 0.5 ? 'rgb(255,150,40)' : 'rgb(255,210,80)') : 'rgb(30,30,30)');
  },
  bee_nest: (px, r) => each((x, y) => {
    const hole = (y % 4 === 2) && ((x + (y >> 2) * 2) % 4 === 1);
    px(x, y, hole ? 'rgb(90,60,20)' : shade([205, 160, 70], edgeK(x, y) * (0.92 + r() * 0.1)));
  }),
  honey_block: px => each((x, y) => {
    const border = x === 0 || y === 0 || x === 15 || y === 15;
    const inner = x > 3 && x < 12 && y > 3 && y < 12;
    px(x, y, border ? 'rgb(220,140,20)' : inner ? 'rgba(250,190,50,0.95)' : 'rgba(245,170,40,0.75)');
  }),
  golden_apple_block: (px, r) => {
    metal(px, r, [245, 205, 60]);
    const apple = ['..0110..', '.111111.', '11111111', '11111111', '11111111', '.111111.', '..1111..'];
    apple.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === '1') px(4 + x, 5 + y, x < 3 && y < 3 ? 'rgb(255,250,200)' : 'rgb(255,225,90)');
      if (c === '0') px(4 + x, 5 + y, 'rgb(90,140,40)');
    }));
  },
});

Object.assign(PAINT, {
 coal_ore: (px,r)=>ore(px,r,[38,39,43]),
 iron_ore: (px,r)=>ore(px,r,[208,160,124]),
 redstone_ore: (px,r)=>ore(px,r,[224,38,36],[82,83,89]),
 emerald_block: (px,r)=>{metal(px,r,[36,181,105]);each((x,y)=>{if(x===2||y===2||x===13||y===13)px(x,y,'#087d4e');if(Math.abs(x-7.5)+Math.abs(y-7.5)<4)px(x,y,shade([105,244,157],1+(7-y)*.025));});},
 tnt: (px,r)=>{each((x,y)=>px(x,y,y>=5&&y<=10?'#efdfbc':shade([197,45,35],x%4===0?.65:1)));const glyphs={T:['111','010','010','010','010'],N:['101','111','111','111','101']};[...'TNT'].forEach((c,i)=>glyphs[c].forEach((row,y)=>[...row].forEach((bit,x)=>{if(bit==='1')px(2+i*4+x,y+5,'#292c30');})));},
 sea_lantern: (px,r)=>{each((x,y)=>{const edge=x<2||y<2||x>13||y>13;px(x,y,edge?'#518e8b':(x+y)%5===0?'#c4efda':'#e8ffe8');});},
 magma: (px,r)=>{noise(px,r,[246,106,27],.2);each((x,y)=>{if((x+2*y)%7>1&&(2*x-y+32)%9>1)px(x,y,shade([75,39,34],.8+r()*.4));});},
 end_stone: (px,r)=>{noise(px,r,[220,219,157],.1);for(let i=0;i<16;i++){let x=Math.floor(r()*15),y=Math.floor(r()*15);px(x,y,'#a6a777');px(x+1,y,'#eeedbd');}},
 nether_bricks: (px,r)=>each((x,y)=>px(x,y,y%4===3||(x+((y>>2)%2)*4)%8===7?'#27151e':shade([72,34,44],.8+r()*.4))),
 beacon: px=>{clearPane(px,'#86dae4','rgba(145,227,237,.55)');each((x,y)=>{if(x>3&&x<12&&y>3&&y<12)px(x,y,Math.abs(x-7.5)+Math.abs(y-7.5)<5?'#f7ffd5':'#54c5c5');if(y>12)px(x,y,'#3c4d60');});},
});

// 第五大关
function glazed(px, base, ink, light) {
  // a quarter motif rotated four times, like glazed terracotta
  each((x, y) => {
    const qx = x < 8 ? x : 15 - x, qy = y < 8 ? y : 15 - y;
    const swirl = (qx + qy) % 5 === 0 || (qx === 2 && qy > 1) || (qy === 2 && qx > 1);
    const dot = qx > 4 && qy > 4;
    px(x, y, dot ? light : swirl ? ink : shade(base, edgeK(x, y)));
  });
}
Object.assign(PAINT, {
  moss_block: (px, r) => each((x, y) => px(x, y, r() < 0.12 ? 'rgb(140,170,70)' : shade([89, 117, 44], 0.82 + r() * 0.3))),
  cherry_leaves: (px, r) => each((x, y) => px(x, y, r() < 0.14 ? 'rgb(150,70,100)' : r() < 0.08 ? '#fff0f6' : shade([236, 160, 190], 0.8 + r() * 0.35))),
  loom: (px, r) => {
    planksOf(px, r, [150, 110, 70]);
    for (let x = 2; x < 14; x++) for (let y = 3; y < 11; y++) if (x % 2 === 0) px(x, y, y % 3 === 0 ? '#c33' : '#f2eadb');
    for (let x = 1; x < 15; x++) { px(x, 2, 'rgb(90,60,35)'); px(x, 11, 'rgb(90,60,35)'); }
  },
  note_block: (px, r) => {
    each((x, y) => px(x, y, shade([110, 70, 50], edgeK(x, y) * (0.9 + r() * 0.15))));
    const note = ['....111', '....1.1', '....1..', '....1..', '.111...', '1111...', '.11....'];
    note.forEach((row, y) => [...row].forEach((c, x) => { if (c === '1') { px(4 + x, 4 + y, '#2a1a10'); } }));
  },
  jade_terracotta: (px, r) => glazed(px, [70, 170, 120], '#e9f7c8', '#2e7d5b'),
  sky_terracotta: (px, r) => glazed(px, [90, 160, 220], '#f4fbff', '#e6c45a'),
  jukebox: (px, r) => {
    each((x, y) => {
      const edge = x < 2 || y < 2 || x > 13 || y > 13;
      px(x, y, edge ? shade([70, 45, 30], 0.9 + r() * 0.15) : shade([120, 80, 55], 0.9 + r() * 0.15));
    });
    for (let x = 4; x < 12; x++) { px(x, 7, '#3a2618'); px(x, 8, '#3a2618'); }
  },
  chiseled_bookshelf: (px, r) => {
    planksOf(px, r, [162, 130, 78]);
    const colors = ['#a33', '#36a', '#3a5', '#c93', '#83a', '#2a8'];
    for (const y0 of [2, 9]) for (const x0 of [1, 6, 11]) {
      for (let y = y0; y < y0 + 5; y++) for (let x = x0; x < x0 + 4; x++) px(x, y, '#3b2a18');
      if (r() < 0.75) for (let y = y0 + 1; y < y0 + 5; y++) for (let x = x0; x < x0 + 4; x++) px(x, y, x % 2 ? colors[(x0 + y0) % 6] : colors[(x0 + y0 + 2) % 6]);
    }
  },
  enchanting_table: (px, r) => {
    each((x, y) => px(x, y, y < 4 ? shade([170, 30, 40], 0.9 + r() * 0.15) : r() < 0.08 ? 'rgb(110,60,160)' : shade([24, 16, 38], 0.8 + r() * 0.5)));
    for (let x = 0; x < 16; x++) px(x, 4, '#e6c45a');
  },
});

Object.assign(PAINT, {
  sponge: (px, r) => each((x, y) => px(x, y, (x * 7 + y * 5) % 9 === 0 || r() < 0.06 ? 'rgb(150,140,40)' : shade([206, 196, 72], 0.88 + r() * 0.2))),
  dried_kelp: (px, r) => each((x, y) => px(x, y, (y === 2 || y === 13) ? '#2b2a1a' : shade([60, 70, 40], (x % 4 === 1 ? 0.75 : 1) * (0.88 + r() * 0.2)))),
  tube_coral: (px, r) => each((x, y) => {
    const ring = ((x % 5 - 2) ** 2 + (y % 5 - 2) ** 2) <= 1;
    px(x, y, ring ? '#a8d0ff' : shade([50, 90, 220], 0.85 + r() * 0.25));
  }),
  dark_prismarine: (px, r) => each((x, y) => {
    const seam = x === 0 || y === 0 || x === 15 || y === 15 || x === 8 || y === 8;
    px(x, y, seam ? '#1b3b33' : shade([52, 92, 76], 0.85 + r() * 0.25));
  }),
  conduit: px => {
    clearPane(px, '#9fe6e6', 'rgba(140,220,230,0.25)');
    each((x, y) => {
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      if (d < 5.5 && d > 3.5) px(x, y, (x + y) % 3 ? '#b88a4a' : '#7a5530');
      if (d < 2.5) px(x, y, d < 1.5 ? '#ffffff' : '#5fe0f0');
    });
  },
});

Object.assign(PAINT, {
  packed_ice: (px, r) => each((x, y) => px(x, y, (x * 3 + y * 7) % 11 === 0 ? 'rgba(235,245,255,0.95)' : shade([140, 180, 240], 0.9 + r() * 0.15))),
  powder_snow: (px, r) => each((x, y) => px(x, y, r() < 0.1 ? '#d8e6f2' : shade([246, 250, 255], 0.95 + r() * 0.05))),
  calcite: (px, r) => each((x, y) => px(x, y, r() < 0.12 ? '#c8c8c0' : shade([224, 226, 220], 0.92 + r() * 0.1))),
  blue_ice: (px, r) => each((x, y) => {
    const crack = (x + 2 * y) % 9 === 0 || (2 * x - y + 20) % 13 === 0;
    px(x, y, crack ? '#c8ecff' : shade([90, 160, 240], 0.88 + r() * 0.18));
  }),
  lodestone: (px, r) => {
    noise(px, r, [120, 122, 128], 0.1);
    each((x, y) => { if (x === 0 || y === 0 || x === 15 || y === 15) px(x, y, '#555a60'); });
    for (let x = 4; x < 12; x++) { px(x, 6, '#3a3d44'); px(x, 9, '#3a3d44'); }
    for (const x of [4, 11]) for (let y = 6; y < 10; y++) px(x, y, '#3a3d44');
  },
  respawn_anchor: (px, r) => {
    each((x, y) => px(x, y, r() < 0.1 ? 'rgb(110,60,160)' : shade([30, 20, 45], 0.8 + r() * 0.5)));
    each((x, y) => { if (Math.abs(x - 7.5) + Math.abs(y - 7.5) < 3.5) px(x, y, (x + y) % 2 ? '#ff7ad9' : '#c84dff'); });
  },
  netherite_block: (px, r) => each((x, y) => {
    const seam = x === 0 || y === 0 || x === 15 || y === 15 || (y % 5 === 0 && x % 7 !== 3);
    px(x, y, seam ? '#2a2526' : shade([70, 62, 64], 0.85 + r() * 0.3));
  }),
  gold_block_craft: (px, r) => each((x, y) => {
    const row = y >> 2, mortar = y % 4 === 3 || (x + (row % 2 ? 4 : 0)) % 8 === 7;
    px(x, y, mortar ? '#a8781a' : shade([246, 206, 70], 0.92 + r() * 0.12));
  }),
});

Object.assign(PAINT, {
  jungle_log: (px, r) => each((x, y) => px(x, y, shade(x % 3 === 0 ? [90, 70, 35] : [120, 95, 45], (y % 5 === 0 ? 0.85 : 1) * (0.9 + r() * 0.2)))),
  jungle_leaves: (px, r) => each((x, y) => px(x, y, r() < 0.12 ? 'rgb(30,70,20)' : r() < 0.05 ? '#b8e060' : shade([48, 130, 30], 0.75 + r() * 0.45))),
  mangrove_planks: (px, r) => planksOf(px, r, [120, 50, 45]),
  melon_block2: (px, r) => each((x, y) => {
    const pod = ((x - 4) ** 2) / 9 + ((y - 7) ** 2) / 25 < 1 || ((x - 11) ** 2) / 9 + ((y - 9) ** 2) / 25 < 1;
    px(x, y, pod ? shade([170, 90, 40], 0.85 + r() * 0.2) : shade([100, 70, 40], 0.85 + r() * 0.2));
  }),
  froglight: px => each((x, y) => {
    const edge = x < 2 || y < 2 || x > 13 || y > 13;
    px(x, y, edge ? '#c9a64a' : (x * 3 + y * 5) % 7 === 0 ? '#fff6c8' : '#f6e08a');
  }),
  bamboo_block: (px, r) => each((x, y) => {
    const node = y % 6 === 0, stripe = x % 4 === 0;
    px(x, y, shade(node ? [150, 160, 50] : [110, 160, 50], (stripe ? 0.8 : 1) * (0.92 + r() * 0.12)));
  }),
  azalea_leaves: (px, r) => each((x, y) => px(x, y, r() < 0.12 ? '#e070c0' : r() < 0.1 ? 'rgb(40,80,25)' : shade([90, 140, 50], 0.75 + r() * 0.4))),
  bamboo_mosaic: (px, r) => each((x, y) => {
    const cell = ((x >> 2) + (y >> 2)) % 2, seam = x % 4 === 0 || y % 4 === 0;
    px(x, y, seam ? '#8a7a30' : shade(cell ? [220, 200, 100] : [200, 180, 80], 0.95 + r() * 0.08));
  }),
  wind_block: px => each((x, y) => {
    const d = Math.hypot(x - 7.5, y - 7.5), a = Math.atan2(y - 7.5, x - 7.5);
    const swirl = Math.sin(a * 2 + d * 0.9) > 0.55;
    px(x, y, x === 0 || y === 0 || x === 15 || y === 15 ? '#6aa8c8' : swirl ? '#ffffff' : '#bfe6f4');
  }),
  sunflower_block: px => each((x, y) => {
    const d = Math.hypot(x - 7.5, y - 7.5);
    px(x, y, d < 3.2 ? ((x + y) % 2 ? '#6a4020' : '#4a2a10') : d < 7 ? '#ffcc20' : '#5aa030');
  }),
  mud_bricks: (px, r) => each((x, y) => {
    const row = y >> 2, mortar = y % 4 === 3 || (x + (row % 2) * 4) % 8 === 7;
    px(x, y, mortar ? '#8a7560' : shade([150, 112, 82], 0.9 + r() * 0.15));
  }),
  dark_oak_planks: (px, r) => planksOf(px, r, [70, 46, 24]),
  honeycomb_block: (px, r) => each((x, y) => {
    const cx = (x + ((y >> 2) % 2) * 2) % 4, wall = cx === 0 || y % 4 === 0;
    px(x, y, wall ? '#c98a18' : shade([250, 190, 50], 0.92 + r() * 0.12));
  }),
  turtle_egg_block: (px, r) => each((x, y) => {
    const egg = [[4, 5], [11, 4], [5, 11], [11, 11]].some(([cx, cy]) => ((x - cx) ** 2) / 7 + ((y - cy) ** 2) / 10 < 1);
    px(x, y, egg ? (r() < 0.15 ? '#7ab060' : '#f2eedc') : shade([214, 196, 140], 0.9 + r() * 0.15));
  }),
  maple_leaves: (px, r) => each((x, y) => px(x, y, r() < 0.1 ? 'rgb(120,30,20)' : r() < 0.08 ? '#ffb030' : shade([214, 74, 36], 0.75 + r() * 0.4))),
  pawprint_snow: (px, r) => each((x, y) => {
    const paw = [[4, 5, 1.6], [11, 10, 1.6]].some(([cx, cy, rr]) => Math.hypot(x - cx, y - cy) < rr) ||
      [[2, 2], [4, 1.5], [6, 2], [9, 7], [11, 6.5], [13, 7]].some(([cx, cy]) => Math.hypot(x - cx, y - cy) < 0.9);
    px(x, y, paw ? '#a8bcd0' : shade([240, 246, 252], 0.95 + r() * 0.06));
  }),
  plum_blossom: (px, r) => each((x, y) => {
    const fx = x % 8 - 3.5, fy = y % 8 - 3.5, d = Math.hypot(fx, fy);
    px(x, y, d < 1 ? '#ffd23a' : d < 3.2 ? (r() < 0.2 ? '#ffb0c8' : '#ff6f9a') : shade([90, 60, 50], 0.85 + r() * 0.2));
  }),
  paint_block: px => each((x, y) => {
    const cols = ['#e0303a', '#ff8a20', '#ffd23a', '#5aaa3a', '#3f8fd8', '#9a3cb0'];
    const edge = x === 0 || y === 0 || x === 15 || y === 15;
    px(x, y, edge ? '#5a4030' : cols[Math.floor((x + y * 0.6) / 3.6) % 6]);
  }),
  easel_block: (px, r) => each((x, y) => {
    const frame = x < 2 || x > 13 || y < 2 || y > 13;
    const dots = [[5, 5, '#e0303a'], [10, 6, '#3f8fd8'], [6, 10, '#ffd23a'], [10, 10, '#5aaa3a']].find(([cx, cy]) => Math.hypot(x - cx, y - cy) < 1.8);
    px(x, y, frame ? shade([150, 100, 55], 0.9 + r() * 0.15) : dots ? dots[2] : '#fbf7ee');
  }),
  autumn_block: (px, r) => each((x, y) => {
    const edge = x === 0 || y === 0 || x === 15 || y === 15;
    px(x, y, edge ? '#a05a18' : r() < 0.25 ? '#ffd23a' : r() < 0.3 ? '#e8502a' : '#f2a030');
  }),
  bread_block: (px, r) => each((x, y) => {
    const crust = x === 0 || y === 0 || x === 15 || y === 15 || ((x + 2 * y) % 9 === 0 && y > 2 && y < 13);
    px(x, y, crust ? shade([176, 108, 40], 0.85 + r() * 0.2) : shade([240, 206, 140], 0.92 + r() * 0.12));
  }),
  butter_block: (px, r) => each((x, y) => {
    const top = y < 5;
    px(x, y, shade(top ? [255, 240, 150] : [250, 214, 70], edgeK(x, y) * (0.96 + r() * 0.06)));
  }),
  polka_wool: (px, r) => each((x, y) => {
    const dot = Math.hypot((x + (y >> 3) * 4) % 8 - 3.5, y % 8 - 3.5) < 2;
    px(x, y, dot ? '#d6343a' : shade([248, 244, 236], (x + y * 3) % 5 === 0 ? 0.9 : 0.97 + r() * 0.04));
  }),
  birthday_cake: (px, r) => each((x, y) => {
    const candle = y < 5 && (x === 4 || x === 8 || x === 12);
    const flame = y < 2 && (x === 4 || x === 8 || x === 12);
    const icing = y >= 5 && y <= 7, drip = y === 8 && x % 3 === 0;
    px(x, y, flame ? '#ffd23a' : candle ? '#5ab0e8' : y < 5 ? '#fde4ee' : icing || drip ? '#fbf7ee' : y === 11 ? '#ff6f9a' : shade([200, 140, 90], 0.92 + r() * 0.12));
  }),
  honey_jar_block: (px, r) => each((x, y) => {
    const lid = y < 3 && x > 2 && x < 13, glass = x === 0 || x === 15 || y === 15;
    const label = y >= 7 && y <= 11 && x >= 4 && x <= 11;
    px(x, y, lid ? '#d6343a' : y < 3 ? '#fbf3d0' : glass ? '#c98a18' : label ? (Math.hypot(x - 7.5, y - 9) < 1.6 ? '#ffd23a' : '#fff6d8') : shade([240, 160, 24], 0.9 + r() * 0.15));
  }),
  growth_chart: (px, r) => each((x, y) => {
    const tick = x < (y % 4 === 0 ? 9 : 5) && y % 2 === 0;
    px(x, y, x === 15 || x === 0 ? '#8a5a2e' : tick ? '#2a1d18' : shade(y < 5 ? [120, 200, 120] : y < 10 ? [255, 210, 80] : [255, 150, 120], 0.95 + r() * 0.08));
  }),
  track_block: (px, r) => each((x, y) => {
    const lane = y === 4 || y === 11;
    px(x, y, lane ? '#f4f4f4' : shade([196, 84, 60], 0.88 + r() * 0.18));
  }),
  rope_block: (px, r) => each((x, y) => {
    const twist = (x + y) % 4 < 2;
    px(x, y, shade(twist ? [214, 180, 120] : [176, 140, 84], 0.9 + r() * 0.15));
  }),
  bunting_block: px => each((x, y) => {
    const cols = ['#e0303a', '#ffd23a', '#3f8fd8', '#5aaa3a'];
    const k = Math.floor(x / 4), flag = y >= 3 && y < 3 + (4 - Math.abs((x % 4) - 1.5) * 2) * 1.6;
    px(x, y, y === 2 ? '#5a3a1e' : flag ? cols[k] : '#bfe6ff');
  }),
  scoreboard_block: px => each((x, y) => {
    const edge = x === 0 || y === 0 || x === 15 || y === 15;
    const digit = (y >= 4 && y <= 11) && ((x >= 3 && x <= 6 && (y === 4 || y === 11 || x === 3 || x === 6)) || (x >= 9 && x <= 12 && x === 11));
    px(x, y, edge ? '#5a5a62' : digit ? '#ffd23a' : '#1f2a24');
  }),
  gold_medal: (px, r) => each((x, y) => {
    const d = Math.hypot(x - 7.5, y - 9.5), ribbon = y < 6 && (Math.abs(x - 5 - y * 0.3) < 1.5 || Math.abs(x - 10 + y * 0.3) < 1.5);
    px(x, y, ribbon ? (x < 8 ? '#e0303a' : '#3f8fd8') : d < 5.5 ? (d < 3.5 && r() < 0.4 ? '#fff4a0' : d > 4.6 ? '#c98a18' : '#ffcf30') : '#2a3a4a');
  }),
  campfire_block: (px, r) => each((x, y) => {
    const log = y > 11 && (Math.abs(x - y + 5) < 2 || Math.abs(x + y - 26) < 2);
    const fl = y <= 11 && Math.abs(x - 7.5) < (12 - y) * 0.45 + 1;
    px(x, y, log ? '#7a4a22' : fl ? (Math.abs(x - 7.5) < (12 - y) * 0.2 ? '#ffe066' : '#ff8a20') : shade([40, 36, 44], 0.9 + r() * 0.2));
  }),
  lantern_block: px => each((x, y) => {
    const edge = x < 2 || x > 13 || y < 2 || y > 13, rib = x % 4 === 1;
    px(x, y, y < 1 || y > 14 ? '#ffd23a' : edge ? '#b8202a' : rib ? '#e0303a' : '#ff6a3a');
  }),
  meteor_block: (px, r) => each((x, y) => {
    const head = Math.hypot(x - 11, y - 4) < 2.2, tail = Math.abs((x - 11) + (y - 4)) < 1.4 && x < 11;
    px(x, y, head ? '#fff6c8' : tail ? (x > 6 ? '#ffd23a' : '#ff8a20') : r() < 0.04 ? '#ffffff' : '#1a1a3a');
  }),
  aurora_block: px => each((x, y) => {
    const band = Math.sin(x * 0.7) * 2 + y;
    px(x, y, band < 5 ? '#2a1a5a' : band < 8 ? '#5ad8a0' : band < 10 ? '#5ab0e8' : band < 12 ? '#b06ae0' : '#1a1a3a');
  }),
  stable_planks: (px, r) => each((x, y) => {
    const seam = x % 4 === 0, nail = (x % 4 === 2) && (y === 2 || y === 13);
    px(x, y, nail ? '#c8c8d0' : seam ? '#4a2a14' : shade([122, 74, 40], 0.86 + ((x >> 2) * 7 % 5) * 0.04 + r() * 0.08));
  }),
  saddle_block: (px, r) => each((x, y) => {
    const stitch = (x === 2 || x === 13 || y === 2 || y === 13) && (x + y) % 2 === 0 && x > 1 && x < 14 && y > 1 && y < 14;
    const buckle = x >= 6 && x <= 9 && y >= 6 && y <= 9 && !(x >= 7 && x <= 8 && y >= 7 && y <= 8);
    px(x, y, buckle ? '#ffcf30' : stitch ? '#f2d8a8' : shade([150, 70, 40], edgeK(x, y) * (0.9 + r() * 0.12)));
  }),
  night_sky_block: (px, r) => each((x, y) => {
    const star = r() < 0.06, big = (x === 4 && y === 4) || (x === 11 && y === 9);
    px(x, y, big ? '#fff6c8' : star ? '#c8d8ff' : shade([24, 30, 70], 0.85 + y * 0.02 + r() * 0.08));
  }),
  moon_lamp: px => each((x, y) => {
    const frame = x < 2 || x > 13 || y < 2 || y > 13;
    const moon = Math.hypot(x - 7.5, y - 7.5) < 4.5 && Math.hypot(x - 9.5, y - 6) > 3.6;
    px(x, y, frame ? (x + y) % 3 === 0 ? '#3a3a52' : '#2a2a40' : moon ? '#fff2a0' : '#3a4a8a');
  }),
  horseshoe_block: (px, r) => each((x, y) => {
    const d = Math.hypot(x - 7.5, y - 6.5);
    const shoe = (d < 6 && d > 3.2 && y < 9) || (y >= 9 && y <= 13 && ((x >= 2 && x <= 4) || (x >= 11 && x <= 13)));
    const hole = shoe && ((x === 3 && (y === 10 || y === 12)) || (x === 12 && (y === 10 || y === 12)));
    px(x, y, hole ? '#2a2a30' : shoe ? shade([190, 196, 210], 0.9 + r() * 0.15) : shade([110, 160, 90], 0.9 + r() * 0.12));
  }),
  music_box_block: (px, r) => each((x, y) => {
    const lid = y < 4, comb = y >= 7 && y <= 11 && x >= 3 && x <= 12 && x % 2 === 1;
    const note = (x === 11 && y >= 1 && y <= 2) || (x === 10 && y === 2);
    px(x, y, note ? '#ffd23a' : lid ? shade([170, 100, 50], 0.95 + r() * 0.1) : comb ? '#ffe680' : y === 4 ? '#5a3a1e' : shade([140, 80, 40], edgeK(x, y) * (0.9 + r() * 0.1)));
  }),
  echo_shell_block: px => each((x, y) => {
    const a = Math.atan2(y - 8, x - 8), d = Math.hypot(x - 8, y - 8);
    const spiral = Math.abs(((d - a * 1.1) % 3.2 + 3.2) % 3.2 - 1.6) < 0.6 && d < 7;
    px(x, y, d >= 7 ? '#2a6a9a' : spiral ? '#e88a8a' : '#ffd8c8');
  }),
  gramophone_block: px => each((x, y) => {
    const bell = Math.hypot(x - 10, y - 5) < 5, inner = Math.hypot(x - 10, y - 5) < 2.5;
    const box = y >= 11, arm = x >= 4 && x <= 5 && y >= 6 && y < 11;
    px(x, y, inner ? '#7a5a10' : bell ? '#ffcf30' : arm ? '#c98a18' : box ? (y === 11 ? '#5a3a1e' : '#8a5a2e') : '#2a2a40');
  }),
  golden_horn_block: px => each((x, y) => {
    const horn = y >= 5 && y <= 11 && x >= 2 && Math.abs(y - 8) <= 1 + (x - 2) * 0.35;
    const mouth = x >= 12 && Math.abs(y - 8) <= 5;
    px(x, y, horn || mouth ? (x + y) % 5 === 0 ? '#fff4a0' : '#ffcf30' : '#5a2a8a');
  }),
  // boss trophy banners: a cloth banner on a dark frame with the adventure's colours and emblem
  trophy_jqx: px => bannerOf(px, '#3a9a4a', '#ffd23a', 'diamond'),
  trophy_mine: px => bannerOf(px, '#5a5f68', '#ff8a20', 'cross'),
  trophy_library: px => bannerOf(px, '#8a5a2e', '#f2e6c8', 'stripes'),
  trophy_ocean: px => bannerOf(px, '#2a8a8a', '#bff4ec', 'wave'),
  trophy_ice: px => bannerOf(px, '#6ab0e0', '#ffffff', 'star'),
  trophy_jungle: px => bannerOf(px, '#3a6a2a', '#e8c060', 'circle'),
  trophy_bamboo: px => bannerOf(px, '#5aa030', '#d8f0a0', 'bars'),
  trophy_zoo: px => bannerOf(px, '#7a3aa8', '#ffcf30', 'crown'),
  trophy_paint: px => bannerOf(px, '#f4f0e8', '#e0303a', 'dots'),
  trophy_giant: px => bannerOf(px, '#2f62b0', '#ffc030', 'hive'),
  trophy_sports: px => bannerOf(px, '#d6343a', '#ffffff', 'star'),
  trophy_night: px => bannerOf(px, '#1f2a5a', '#ffe680', 'circle'),
  trophy_clock: px => bannerOf(px, '#2a5aa0', '#ffd23a', 'clock'),
  trophy_hanzi: px => bannerOf(px, '#c8282a', '#ffd23a', 'tian'),
  trophy_sign: px => bannerOf(px, '#2f7a4a', '#ffe9a8', 'pen'),
  trophy_moonboat: px => bannerOf(px, '#28327a', '#ffd84a', 'crescent'),
  paper_boat_block: (px, r) => each((x, y) => {
    // a folded paper boat on blue water
    const c = Math.abs(x - 7.5), hull = y >= 8 && y <= 11 && c <= 6.5 - (y - 8), sail = y >= 3 && y < 8 && c <= (y - 2.5) * 0.75;
    const fold = (hull && y === 8) || (sail && Math.abs(x - 7.5) < 0.6);
    const wave = y > 11 && (x + y * 2) % 5 < 2;
    px(x, y, fold ? '#c9d2dc' : hull ? (x > 7 ? '#e6ebf2' : '#ffffff') : sail ? (x > 7 ? '#dfe6ee' : '#f8fafc') : wave ? '#9ad8f4' : y > 10 ? '#3a90d0' : shade([92, 176, 226], edgeK(x, y) * (0.95 + r() * 0.08)));
  }),
  night_cloud_block: (px, r) => each((x, y) => {
    const puff = [[4, 9, 3], [8, 7, 3.6], [11.5, 9.5, 2.8]].some(([a, b, d]) => Math.hypot(x - a, y - b) < d) || (y >= 9 && y <= 11 && x >= 3 && x <= 12);
    const under = puff && y >= 11;
    px(x, y, under ? '#7a86b8' : puff ? shade([196, 206, 236], 1.08 - (y - 4) * 0.025 + r() * 0.03) : r() > 0.95 ? '#fff2b0' : shade([44, 54, 112], edgeK(x, y) * (0.92 + r() * 0.1)));
  }),
  star_glass: (px, r) => each((x, y) => {
    const frame = x === 0 || y === 0 || x === 15 || y === 15, star = inStar(x + 0.5, y + 0.5, 8, 8.4, 5.6);
    px(x, y, frame ? '#dfe8ff' : star ? (x + y < 14 ? '#fff6b8' : '#ffd84a') : (x - y + 16) % 7 === 0 ? '#8fa8f0' : shade([88, 112, 206], 0.95 + r() * 0.08));
  }),
  telescope_block: (px, r) => each((x, y) => {
    // a brass telescope pointing up at a star
    const d = x + y - 15, along = x - y, tube = Math.abs(d) <= (along > 2 ? 2 : 1) && x >= 3 && x <= 12 && y >= 3 && y <= 12;
    const ring = tube && (along === 2 || along === 3 || along === -5), glass = tube && along >= 8;
    const leg = y > 10 && ((x === 7 && y > 9) || x === 6 - (y - 11) || x === 8 + (y - 11));
    const star = (x === 13 && y >= 1 && y <= 3) || (y === 2 && x >= 12 && x <= 14);
    px(x, y, star ? '#fff2a0' : glass ? '#bfe8ff' : ring ? '#8a5a18' : tube ? shade([222, 166, 62], d < 0 ? 1.15 : d > 0 ? 0.8 : 1) : leg ? '#7a5230' : shade([38, 46, 98], edgeK(x, y) * (0.9 + r() * 0.14)));
  }),
  moon_boat_block: (px, r) => each((x, y) => {
    // the crescent moon as a boat on a starry sky
    const moon = Math.hypot(x - 7.5, y - 7) < 6.2 && Math.hypot(x - 7.5, y - 3.6) > 5.8;
    const star = [[3, 2], [12, 3], [8, 4]].some(([a, b]) => Math.abs(x - a) + Math.abs(y - b) <= (a === 8 ? 1 : 0));
    px(x, y, moon ? (y > 11 ? '#e8b020' : x < 7 ? '#fff0a0' : '#ffd84a') : star ? '#ffffff' : y > 13 ? '#3a4a9a' : shade([30, 36, 92], edgeK(x, y) * (0.95 + r() * 0.1)));
  }),
  two_treasures_block: (px, r) => each((x, y) => {
    // 双手和大脑: a brain above two hands
    const brain = Math.hypot((x - 7.5) / 1.35, y - 4.5) < 3.2, groove = brain && (x === 7 || (y === 4 && (x === 4 || x === 11)) || (y === 6 && (x === 5 || x === 10)));
    const hand = y >= 9 && y <= 13 && ((x >= 2 && x <= 6) || (x >= 9 && x <= 13)), gap = hand && y <= 10 && (x === 3 || x === 5 || x === 10 || x === 12);
    const rim = x === 0 || y === 0 || x === 15 || y === 15;
    px(x, y, rim ? '#c8901c' : groove ? '#c25f7c' : brain ? '#f7a6ba' : hand && !gap ? (y === 13 ? '#3f8fd8' : x === 6 || x === 13 ? '#d08c58' : '#eeb082') : shade([255, 226, 130], 0.96 + r() * 0.06));
  }),
  compass_rose_block: (px, r) => each((x, y) => {
    // 东南西北: a compass rose, the point to the east (the sunrise) in red
    const dx = x - 7.5, dy = y - 7.5, d = Math.hypot(dx, dy), ax = Math.abs(dx), ay = Math.abs(dy);
    const long = Math.min(ax, ay) < 1.9 - Math.max(ax, ay) * 0.27 && d < 6.6, mid = Math.abs(ax - ay) < 0.7 && d < 3.8;
    const ring = d >= 6.4 && d < 7.4;
    px(x, y, long ? (ax > ay && dx > 0 ? '#e0403a' : (dx > 0) === (dy > 0) ? '#2a5aa0' : '#4a86d8') : mid ? '#c8a050' : ring ? '#a8803a' : d < 6.4 ? shade([248, 238, 212], 0.97 + r() * 0.05) : shade([122, 82, 44], edgeK(x, y) * (0.9 + r() * 0.12)));
  }),
  galaxy_block: (px, r) => each((x, y) => {
    // a spiral of stars
    const dx = x - 7.5, dy = y - 7.5, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const arm = Math.abs((((a * 2 + d * 0.95) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) < 1.05 && d < 7.6;
    const k = r();
    px(x, y, d < 1.6 ? '#fffbe0' : d < 2.6 ? '#ffe28a' : arm ? (k > 0.82 ? '#ffffff' : d < 5 ? '#c89aff' : '#7aa8ff') : k > 0.95 ? '#ffffff' : shade([34, 20, 74], 0.85 + k * 0.4));
  }),
  signboard_block: (px, r) => each((x, y) => {
    const board = x >= 1 && x <= 14 && y >= 2 && y <= 10, rim = board && (x === 1 || x === 14 || y === 2 || y === 10), post = y > 10 && (x === 7 || x === 8);
    const ink = board && !rim && ((y === 5 && x >= 4 && x <= 11) || (y === 7 && x >= 4 && x <= 8));
    px(x, y, ink ? '#3a2410' : rim ? '#6b4524' : board ? shade([198, 150, 88], 0.92 + r() * 0.14) : post ? '#7a5230' : shade([104, 160, 72], edgeK(x, y) * (0.85 + r() * 0.2)));
  }),
  pencil_block: (px, r) => each((x, y) => {
    const lane = Math.floor(x / 4), i = x % 4, c = [[230, 74, 60], [255, 200, 60], [70, 150, 220], [90, 180, 90]][lane];
    if (y < 2) px(x, y, i === 1 || i === 2 ? '#2a2a32' : '#5a3d22');
    else if (y < 5) px(x, y, (i === 0 || i === 3) && y === 2 ? '#5a3d22' : '#edc994');
    else if (y > 12) px(x, y, y === 13 ? '#c8ccd4' : '#f08aa0');
    else px(x, y, shade(c, (i === 0 ? 1.15 : i === 3 ? 0.75 : 0.98) * (0.96 + r() * 0.06)));
  }),
  tianzige_block: (px, r) => each((x, y) => {
    const rim = x === 0 || y === 0 || x === 15 || y === 15, frame = x === 1 || y === 1 || x === 14 || y === 14;
    const cross = ((x === 7 || x === 8) && y % 3 !== 0) || ((y === 7 || y === 8) && x % 3 !== 0);
    px(x, y, rim ? '#8a5a2e' : frame ? '#d8403a' : cross ? '#f0b4ae' : shade([252, 247, 232], 0.97 + r() * 0.04));
  }),
  mailbox_block: (px, r) => each((x, y) => {
    const slot = y >= 4 && y <= 5 && x >= 4 && x <= 11, letter = y >= 2 && y <= 4 && x >= 5 && x <= 10;
    const plate = y >= 8 && y <= 12 && x >= 5 && x <= 10, flap = plate && (y - 8 === Math.min(x - 5, 10 - x));
    px(x, y, letter ? '#fbf6e6' : slot ? '#2a1214' : flap ? '#b08a50' : plate ? '#f6ecd0' : shade([206, 52, 46], edgeK(x, y) * (0.94 + r() * 0.1)));
  }),
  gold_pen_block: (px, r) => each((x, y) => {
    const d = x + y - 15, body = Math.abs(d) <= 2 && x >= 5 && x <= 13 && y >= 2, tip = Math.abs(d) <= 1 && x >= 3 && x < 5, point = (x === 2 && y === 13);
    const line = y === 14 && x >= 2 && x <= 11;
    px(x, y, point || line ? '#2a2a50' : tip ? '#f4efe0' : body ? shade([255, 206, 58], (d < 0 ? 1.12 : d > 1 ? 0.78 : 0.96)) : shade([58, 70, 130], edgeK(x, y) * (0.92 + r() * 0.12)));
  }),
  town_gate_block: (px, r) => each((x, y) => {
    const roof = y <= 3 && x >= 1 - (y > 1) && x <= 14 + (y > 1), tile = roof && (x + y) % 3 === 0;
    const beam = y >= 5 && y <= 8, name = y >= 6 && y <= 7 && x >= 5 && x <= 10 && x % 2 === 1, post = y > 8 && ((x >= 2 && x <= 4) || (x >= 11 && x <= 13));
    px(x, y, tile ? '#2f5f56' : roof ? '#3f8a7c' : name ? '#fff2b0' : beam ? '#c8322c' : post ? shade([190, 46, 40], x % 3 === 2 ? 1.12 : 0.9) : y > 13 ? '#8a8f98' : shade([150, 200, 236], 0.95 + r() * 0.08));
  }),
  scroll_block: (px, r) => each((x, y) => {
    const roll = (y === 2 || y === 13) && x >= 2 && x <= 13;
    const paper = y > 2 && y < 13 && x >= 3 && x <= 12;
    const ink = paper && (x === 6 || x === 9) && y >= 4 && y <= 11 && y % 3 !== 0;
    px(x, y, roll ? '#8a5a2e' : ink ? '#2a2a32' : paper ? shade([242, 230, 200], 0.95 + r() * 0.08) : shade([110, 72, 40], edgeK(x, y) * (0.9 + r() * 0.12)));
  }),
  inkstone_block: (px, r) => each((x, y) => {
    const d = Math.hypot((x - 7.5) / 5.5, (y - 8.5) / 4);
    px(x, y, d < 0.85 ? (y < 7 ? '#3a3a50' : '#14141c') : d < 1.2 ? shade([86, 90, 100], 0.9 + r() * 0.15) : shade([46, 48, 56], edgeK(x, y) * (0.9 + r() * 0.15)));
  }),
  lectern_block: (px, r) => each((x, y) => {
    const book = y >= 2 && y <= 7 && x >= 2 && x <= 13, spine = book && (x === 7 || x === 8);
    const line = book && !spine && (y === 4 || y === 6) && x % 5 !== 2;
    px(x, y, spine ? '#8a3a2a' : line ? '#9a9aa2' : book ? '#f4efe0' : y % 4 === 3 ? '#6b4a2a' : shade([168, 118, 64], edgeK(x, y) * (0.9 + r() * 0.12)));
  }),
  cartography_block: (px, r) => each((x, y) => {
    const paper = x >= 2 && x <= 13 && y >= 2 && y <= 13, rim = paper && (x === 2 || x === 13 || y === 2 || y === 13);
    const land = paper && Math.sin(x * 0.9) + Math.cos(y * 0.7) > 0.4;
    px(x, y, rim ? '#c8a870' : land ? '#6aaa4a' : paper ? '#5aa0e0' : shade([110, 72, 40], edgeK(x, y) * (0.9 + r() * 0.12)));
  }),
  couplet_block: (px, r) => each((x, y) => {
    const edge = x === 0 || y === 0 || x === 15 || y === 15;
    const strip = (x >= 2 && x <= 5) || (x >= 10 && x <= 13);
    const glyph = strip && y >= 2 && y <= 13 && (y % 4 === 1 ? x !== 2 && x !== 13 && x !== 5 && x !== 10 : y % 4 === 2 && (x === 3 || x === 12));
    px(x, y, edge ? '#8a1a1a' : glyph ? '#ffd23a' : strip ? '#e0302e' : shade([150, 22, 28], 0.9 + r() * 0.1));
  }),
  red_star_block: (px, r) => each((x, y) => {
    px(x, y, inStar(x + 0.5, y + 0.5, 8, 8.6, 6.8) ? ((x + y) % 7 === 0 ? '#fff2a0' : '#ffd23a') : shade([206, 32, 30], edgeK(x, y) * (0.92 + r() * 0.1)));
  }),
  jade_plate_block: (px, r) => each((x, y) => {
    const d = Math.hypot(x - 7.5, y - 7.5);
    px(x, y, d < 5.8 ? shade([236, 244, 236], (d < 4 ? 1 : 0.9) * (0.96 + r() * 0.06) * (x + y < 13 ? 1.04 : 0.95)) : d < 6.6 ? '#a8c8b4' : r() > 0.94 ? '#fff6c0' : shade([30, 40, 90], 0.85 + r() * 0.2));
  }),
  hanzi_table: (px, r) => each((x, y) => {
    const frame = x <= 1 || y <= 1 || x >= 14 || y >= 14;
    const box = x === 2 || x === 13 || y === 2 || y === 13;
    const mid = (x === 7 && y % 2 === 0) || (y === 7 && x % 2 === 0);
    const ink = (x === 5 || x === 10) && y >= 4 && y <= 11 || (y === 4 || y === 11) && x >= 5 && x <= 10 || y === 7 && x >= 5 && x <= 10;
    px(x, y, frame ? ((x + y) % 5 === 0 ? '#ffd23a' : shade([138, 90, 46], 0.9 + r() * 0.15)) : box ? '#d8403a' : ink ? '#26262e' : mid ? '#e8a0a0' : '#f8f0dc');
  }),
  gear_block: (px, r) => each((x, y) => {
    const d = Math.hypot(x - 7.5, y - 7.5), a = Math.atan2(y - 7.5, x - 7.5);
    const gear = d < 7.2 && (d < 5.4 || Math.cos(a * 8) > 0.2), hole = d < 2;
    px(x, y, hole ? '#2a2218' : gear ? shade([201, 140, 58], (d < 4 ? 1.08 : 0.92) * (0.92 + r() * 0.12)) : shade([74, 79, 88], 0.9 + r() * 0.15));
  }),
  bell_block: (px, r) => each((x, y) => {
    const w = y >= 3 && y <= 11 ? 2 + (y - 3) * 0.55 : 0;
    const bell = Math.abs(x - 7.5) < w, lip = y === 12 && x >= 2 && x <= 13, clapper = y === 13 && x >= 7 && x <= 8, hook = y <= 2 && x >= 7 && x <= 8;
    px(x, y, clapper ? '#5a3a1e' : bell || lip ? shade([214, 150, 60], (x < 7 ? 1.15 : 0.92) * (0.95 + r() * 0.08)) : hook ? '#5a5f68' : shade([58, 72, 96], 0.9 + r() * 0.12));
  }),
  hourglass_block: (px, r) => each((x, y) => {
    const wood = y <= 1 || y >= 14, post = x <= 1 || x >= 14;
    const half = Math.abs(y - 7.5), glass = !wood && !post && Math.abs(x - 7.5) <= 0.8 + half * 0.8;
    const sand = glass && ((y < 7 && y >= 4) || (y > 10) || (y >= 7 && x >= 7 && x <= 8));
    px(x, y, wood ? shade([138, 90, 46], 0.9 + r() * 0.15) : post ? '#5a3a1e' : sand ? '#f2c45a' : glass ? '#d8f0f8' : '#2a3448');
  }),
  sundial_block: (px, r) => each((x, y) => {
    // a stone dial seen from above: hour lines round the top half, a brass pointer and its shadow
    const d = Math.hypot(x - 7.5, y - 8.5), a = Math.atan2(x - 7.5, -(y - 8.5)) * 180 / Math.PI;
    const ring = d >= 5.8 && d < 6.8, face = d < 5.8;
    const line = face && d > 2.5 && Math.abs(a) <= 95 && Math.abs(((a + 300) % 30) - 15) > 12.5;
    const pointer = x >= 7 && x <= 8 && y >= 3 && y <= 8, shadow = face && Math.abs(x - y + 1) < 0.8 && x > 8;
    px(x, y, pointer ? '#d8a030' : shadow ? '#6a6a62' : line ? '#3a3a42' : ring ? '#8a8a84' : face ? shade([226, 220, 200], 0.95 + r() * 0.08) : shade([150, 146, 138], edgeK(x, y) * (0.9 + r() * 0.12)));
  }),
  tower_clock: (px, r) => each((x, y) => {
    const d = Math.hypot(x - 7.5, y - 7.5);
    const hand = (x === 7 && y >= 4 && y <= 7) || (y === 8 && x >= 8 && x <= 10);
    const mark = d > 4.2 && d < 5.2 && ((x === 7 || x === 8) || (y === 7 || y === 8));
    const brick = (y % 4 === 0) || ((x + (y >> 2) * 4) % 8 === 0);
    px(x, y, d < 5.8 ? (hand ? '#26303a' : mark ? '#5a5a62' : d > 5 ? '#c98a18' : '#fff6d0') : brick ? '#6a6a72' : shade([150, 150, 158], 0.9 + r() * 0.15));
  }),
  crown_block: px => each((x, y) => {
    const edge = x === 0 || y === 0 || x === 15 || y === 15;
    const band = y >= 9 && y <= 12 && x >= 2 && x <= 13;
    const spike = y >= 3 && y < 9 && x >= 2 && x <= 13 && Math.abs(((x - 2) % 4) - 1.5) <= (y - 3) * 0.35;
    const gem = (y === 10 || y === 11) && (x === 4 || x === 7 || x === 8 || x === 11);
    px(x, y, edge ? '#8a3aa8' : gem ? (x === 7 || x === 8 ? '#e0303a' : '#3f8fd8') : band || spike ? (x + y) % 5 === 0 ? '#fff2a0' : '#ffcf30' : '#b05ad0');
  }),
});

const TOP = {
  loom: (px, r) => { planksOf(px, r, [176, 132, 80]); for (let x = 2; x < 14; x++) px(x, 7, '#f2eadb'); },
  note_block: (px, r) => each((x, y) => px(x, y, shade([110, 70, 50], edgeK(x, y) * (0.9 + r() * 0.15)))),
  jukebox: (px, r) => {
    each((x, y) => px(x, y, shade([95, 62, 42], edgeK(x, y) * (0.9 + r() * 0.15))));
    for (let x = 3; x < 13; x++) { px(x, 7, '#1d140d'); px(x, 8, '#1d140d'); }
  },
  chiseled_bookshelf: (px, r) => planksOf(px, r, [162, 130, 78]),
  enchanting_table: (px, r) => {
    each((x, y) => px(x, y, shade([170, 30, 40], edgeK(x, y) * (0.9 + r() * 0.15))));
    for (const [x, y] of [[1, 1], [14, 1], [1, 14], [14, 14]]) { px(x, y, '#7ff0f0'); }
    for (let y = 5; y < 11; y++) for (let x = 4; x < 12; x++) px(x, y, x === 7 || x === 8 ? '#6b3b1d' : '#f1e6c8');
    for (let x = 5; x < 11; x++) if (x !== 7 && x !== 8) { px(x, 7, '#9a8a70'); px(x, 9, '#9a8a70'); }
  },
  tnt: (px,r)=>{noise(px,r,[184,43,35],.06);each((x,y)=>{if(x%4===0)px(x,y,'#7a2623');if(y===7||y===8)px(x,y,'#c8aa75');});},
  drum_block: px => each((x, y) => {
    const rim = x < 2 || y < 2 || x > 13 || y > 13;
    px(x, y, rim ? '#c69544' : (x + y) % 7 === 0 ? '#e8cf9b' : '#f4e2bb');
  }),
  grass: (px, r) => noise(px, r, [95, 159, 53], 0.18),
  log: (px, r) => rings(px, r, [102, 81, 50], [176, 140, 86]),
  hay: (px, r) => each((x, y) => px(x, y, shade([206, 170, 50], ((x + y) % 3 === 0 ? 0.85 : 1) * (0.92 + r() * 0.16)))),
  pumpkin: (px, r) => {
    each((x, y) => px(x, y, shade([214, 120, 24], 0.93 + r() * 0.1)));
    for (const [x, y] of [[7, 6], [8, 6], [7, 7], [8, 7], [7, 8], [8, 8]]) px(x, y, 'rgb(90,70,30)');
  },
  melon: (px, r) => each((x, y) => px(x, y, shade([110, 160, 40], (Math.abs(x - 7.5) + Math.abs(y - 7.5)) % 4 < 2 ? 1 : 0.8))),
  bookshelf: (px, r) => planksOf(px, r, [162, 130, 78]),
  sandstone: (px, r) => noise(px, r, [222, 208, 160], 0.04),
  crafting_table: (px, r) => {
    planksOf(px, r, [176, 132, 80]);
    for (let i = 0; i < 16; i++) { px(5, i, 'rgb(110,75,40)'); px(10, i, 'rgb(110,75,40)'); px(i, 5, 'rgb(110,75,40)'); px(i, 10, 'rgb(110,75,40)'); }
  },
  furnace: (px, r) => noise(px, r, [125, 125, 125], 0.12),
  bee_nest: (px, r) => planksOf(px, r, [196, 150, 80]),
};
const BOTTOM = { enchanting_table: PAINT.obsidian, jukebox: TOP.note_block, grass: PAINT.dirt, bookshelf: TOP.bookshelf, log: TOP.log, hay: TOP.hay };

const canvases = {};
// face: 'side' | 'top' | 'bottom'
export function faceCanvas(type, face = 'side') {
  const key = `${type}:${face}`;
  if (canvases[key]) return canvases[key];
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d');
  const px = (x, y, col) => { if (x >= 0 && y >= 0 && x < 16 && y < 16) { g.fillStyle = col; g.fillRect(x, y, 1, 1); } };
  const paint = (face === 'top' && TOP[type]) || (face === 'bottom' && (BOTTOM[type] || TOP[type])) || PAINT[type] || PAINT.stone;
  paint(px, rng(hash(key)));
  return (canvases[key] = c);
}

const urls = {};
export function blockURL(type, face = 'side') {
  const key = `${type}:${face}`;
  return urls[key] || (urls[key] = faceCanvas(type, face).toDataURL());
}

// Isometric cube icon, like inventory items in Minecraft.
const icons = {};
export function iconURL(type) {
  if (icons[type]) return icons[type];
  const S = 4;                         // texture pixel -> icon pixels
  const c = document.createElement('canvas');
  c.width = c.height = 32 * S;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const w = 13 * S, hgt = 6.5 * S, side_h = 15 * S;   // half-width, half the top's height, side height
  const cx = c.width / 2, top = 2 * S;
  const face = (img, a, b, cc, d, e, f, dark) => {
    g.save();
    g.setTransform(a, b, cc, d, e, f);
    g.drawImage(img, 0, 0);
    if (dark) { g.fillStyle = `rgba(0,0,0,${dark})`; g.fillRect(0, 0, 16, 16); }
    g.restore();
  };
  const side = faceCanvas(type, 'side'), topImg = faceCanvas(type, 'top');
  // top rhombus
  face(topImg, w / 16, hgt / 16, -w / 16, hgt / 16, cx, top);
  // left face
  face(side, w / 16, hgt / 16, 0, side_h / 16, cx - w, top + hgt, 0.18);
  // right face
  face(side, w / 16, -hgt / 16, 0, side_h / 16, cx, top + 2 * hgt, 0.38);
  return (icons[type] = c.toDataURL());
}

// flat square tile (map nodes, small UI)
export function blockEl(type, cls = '') {
  const el = document.createElement('div');
  el.className = `block ${cls}`;
  el.style.backgroundImage = `url(${blockURL(type)})`;
  el.title = BLOCKS[type]?.name || type;
  return el;
}

// isometric icon (inventory, rewards, collection)
export function iconEl(type, cls = '') {
  const el = document.createElement('div');
  el.className = `icon ${cls}`;
  el.style.backgroundImage = `url(${iconURL(type)})`;
  el.title = BLOCKS[type]?.name || type;
  return el;
}
