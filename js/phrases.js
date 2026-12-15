// Every sentence the game code speaks (level-specific lines live in levels/*.json).
// tools/tts_build.py pre-records each quoted string here; templates may use only ${n}, recorded for every
// number word in CN (TTS reads digits awkwardly, e.g. 2个 as 二个).
export const PRAISE = ['太棒了！', '答对啦！', '真厉害！', '就是它！', '你是拼音小矿工！', '漂亮！', '完全正确！'];
export const RETRY = ['再想想哦。', '差一点点，再试一次。', '没关系，换一个试试。'];
// growth mode: said when he puts a question right himself after a mistake (its cracked block turns gold)
// 跟读 feedback by how complete it sounded (tier 1..3); the check is lenient, every tier is praise
export const SHADOW = [null,
  ['开口说了，真勇敢！', '你敢大声说英语，真棒！'],
  ['说得不错，越来越像了！', '很好，再练几次就更流利了！'],
  ['说得真完整！', '节奏和老师一模一样！', '太棒了，一个词都没落下！']];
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
  // 认识钟表 (js/items/clock.js)
  clockSetGuide: '按住一根针，拖着它转。拨好了，点绿色的勾。',
  clockTurnGuide: '按住长长的分针，顺着绿色箭头转。',
  clockSwap: '粗粗短短的是时针，细细长长的是分针。看看是不是拨反了？',
  clockSetWhole: '整时，长长的分针要指着十二。',
  clockSetHalf: '半时，长长的分针要指着六。',
  clockHourWhole: '整时，短短的时针要正好指着那个数。',
  clockHourHalf: '半时，时针不指着数，要停在两个数的中间。',
  clockTurnWay: '要顺着箭头转，按一、二、三的方向拨。',
  clockTurnBack: '拨过头了，往回拨一点点。',
  clockWriteWhole: '整时，两个小圆点后面写两个零。',
  clockWriteHalf: '半时，两个小圆点后面写三十。',
  clockSeeWhole: '分针指着十二，是整时。',
  clockSeeHalf: '分针指着六，是半时。',
  clockReadWhole: '时针指着几，就是几时。',
  clockReadHalf: '时针过了几，就是几时半。',
  teacherRight: '这一题它做对了哦，再找找别的。',
  teacherFix: '找到错误啦！它应该是什么？选一选，帮它改正。',
  teacherFixWrong: '再想一想，正确的应该是哪一个？',
  createGood: '出得好！这道题是对的。',
  createSame: '这个已经出过了，换一个不一样的。',
  createFalse: '算一算，这个算式对吗？改一改。',
  createNotWord: '这个词不太对，换一个字试试。',
  wordGood: '组得好！',
  mineWrong: '这块不是哦，再看看。',
  // 跟读 (shadow): listen, then say it; encouragement only (js/items/listen.js, js/mic.js)
  shadowTurn: '轮到你了，跟着说！',
  shadowNone: '我没听到你的声音，再大声跟着说一遍吧！',
  shadowGoOn: '没关系，我们接着练。',
  shadowSelf: '听听你自己的声音！',
  shadowShort: '后面的词也要说出来哦！',
  shadowQuiet: '声音再大一点点就更好了！',
  shadowNoMic: '跟着老师说一遍，说完点绿色的勾。',
  shadowWhole: '最后，整句话连起来说！',
  micAsk: '要用麦克风了，请爸爸妈妈帮忙点允许。',
  // 听句子选图 / 怪物读错了
  lpHint: '再听一遍：',
  oddRight: '找到了！它读错了这个词。应该这样读：',
  oddHint: '再听一遍，哪个词和书上不一样？',
  // 每日磨耳朵 (js/listen.js)
  listenIntro: '每日磨耳朵！今天听十分钟英语，听到的句子要选出对的图哦。',
  listenResume: '接着磨耳朵！',
  listenStory: '先听故事。',
  listenCheck: '再听一遍，这次顺序打乱了，听完整句再选图！',
  listenNew: '今天有新故事！',
  listenShadow: '跟读时间到！',
  listenMore: '我们再听一个故事。',
  listenIdle: '还在听吗？点一下继续。',
  listenDone: '今天的十分钟完成了！你的耳朵越来越厉害了！',
  listenFree: '还想听吗？多听的时间也会记下来哦。',
  listenCheckin: k => (n => `磨耳朵连续打卡${n}天！`)(cn(k)),   // 1..12 recorded; longer streaks use checkinMore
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
