// Every sentence the game code speaks (level-specific lines live in levels/*.json).
// tools/tts_build.py pre-records each quoted string here; templates may use only ${n}, recorded for every
// number word in CN (TTS reads digits awkwardly, e.g. 2个 as 二个).
export const PRAISE = ['太棒了！', '答对啦！', '真厉害！', '就是它！', '你是拼音小矿工！', '漂亮！', '完全正确！'];
export const RETRY = ['再想想哦。', '差一点点，再试一次。', '没关系，换一个试试。'];
// growth mode: said when he puts a question right himself after a mistake (its cracked block turns gold)
export const FIXED = ['修好啦！裂缝变成金色的了！', '你自己改对了，真了不起！', '改对啦！这块砖变成金砖了！'];

export const S = {
  pickBlock: '先在下面选一个方块。',
  blendTone: '听听声调，再找一找。',
  blendInitial: '看看拼出来的音节，它开头是哪个声母？',
  blendRule: '声母和韵母拼在一起，声调跟着韵母走哦。',
  spellIniFirst: '先放声母哦。',
  spellFinNow: '这里该放韵母啦。',
  spellBadIni: '声母不对，再听听开头的声音。',
  spellBadTone: '韵母对了，声调再听一听。',
  spellBadOther: '红色的格子不对，再试一次。',
  tapWrong: '红色的不对哦，再看看它的拼音。',
  orderWrong: '不是这一句，想想下一句是什么？',
  orderAgain: '再想想。',
  huntWrong: '看清字母的形状，再找找。',
  labFirst: '从左边的空格开始，依次放入拼音积木。',
  labReady: '拼好啦！读一读，再点记住了。',
  dictationEdit: '点字母拼写，再点声调键标调。写完以后，点检查。',
  dictationNoVowel: '先写出音节，再给韵母标声调。',
  dictationCheck: '再听一次，检查字母、两点和声调。',
  paperIntro: '拿出纸和笔。点喇叭听题，在纸上写拼音。写完再看答案，和家长一起核对。',
  newFind: '新发现！',
  combo: '三连击！经验加倍！',
  levelUp: '经验满啦，升级！送你一个方块！',
  achieve: '成就达成！你得到了一个专属方块！',
  challengeIntro: '注意啦，这一关有五颗心。答错一次少一颗心，想清楚再点哦！',
  reveal: '没关系，看看正确答案。等一下这道题还会再来。',
  revealLast: '看看正确答案，记住它哦。',
  redo: '刚才错的题，再来一次！',
  outOfHearts: '生命值用完了。没关系，休息一下，再挑战一次吧！',
  writeConfirm: '是这个数吗？对就点它，不对就擦掉重写。',
  pointNext: '从左往右，一个词一个词地点。',
  fourSame: '这个算式已经写过了，换一个不一样的。',
  fourReuse: '这个数已经用过了，每个数只能用一次，换一个没用过的数。',
  growIntro: '这一关不扣心。答错了，砖块会裂开；你自己改对，它就会变成金砖！',
  growShow: '看，正确答案在这里。记住它哦。',
  growTry: '现在你自己来做一次！',
  growLater: '这块砖我们先放一放，下次再来修。',
  growSaved: '进度已经保存好了，下次回来接着玩。',
  growResume: '接着上次的地方，继续玩！',
  teacherRight: '这一题它做对了哦，再找找别的。',
  teacherFix: '找到错误啦！它应该是什么？选一选，帮它改正。',
  teacherFixWrong: '再想一想，正确的应该是哪一个？',
  createGood: '出得好！这道题是对的。',
  createSame: '这个已经出过了，换一个不一样的。',
  createFalse: '算一算，这个算式对吗？改一改。',
  createNotWord: '这个词不太对，换一个字试试。',
  wordGood: '组得好！',
  mineWrong: '这块不是哦，再看看。',
  battleStart: '怪物来了！答对题目就能打败它们。',
  bossCome: '大怪物来了！连续答对，打败它！',
  bossRage: '大怪物生气了！再加把劲！',
  bossWin: '胜利！你打败了这一关的大怪物！',
  bossTrophy: '你得到了这一关的专属旗帜！',
  bossLocked: '先闯完前面的关卡，才能挑战大怪物哦。',
  battleWin: '胜利！今天的副本打完啦！',
  battleAgain: '今天的奖励已经领过了。这次是练习，也能拿到一点材料。',
  mistakeMob: '这是一只错题怪，上次你在这里出过错，这次打败它！',
  checkinMore: '又打卡成功啦，继续保持！',
  checkin: k => (n => `连续打卡${n}天！`)(cn(k)),   // 1..12 recorded; longer streaks use checkinMore
  epicFind: '哇，开到了紫色的宝贝方块！',
  legendFind: '太厉害了，传说方块！',
  replayChest: '这一关玩过啦，奖励少一点哦。做新任务能拿到更好的宝箱！',
  placeMode: '建造模式，点一下就能放方块。',
  digMode: '挖掘模式，点方块就能挖下来。',
  bookIntro: '这是方块图鉴。问号是还没找到的方块，继续答题去发现它们吧！',
};

export const CN = ['零', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const cn = k => CN[k] ?? String(k);
export const tapMissing = k => (n => `还少了${n}个，再找找。`)(cn(k));
export const tapTotal = k => (n => `一共有${n}个！`)(cn(k));
export const fixedSummary = k => (n => `这一关你修好了${n}块金砖，这些是你改正的地方，真棒！`)(cn(k));
export const stageDone = k => (n => `过关啦！你得到了${n}颗星，还有一个宝箱！`)(cn(k));
