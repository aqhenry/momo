// jqx practice: find letters, assemble spoken components, and write from sound.
import { h, shuffle, shake, promptEl } from '../ui.js';
import { gridSVG, joinSounds, pinyinSlip, stripTone, toneOf, withTone, INITIALS as ALL_INITIALS } from '../pinyin.js';
import { spriteEl } from '../sprites.js';
import { sfx, speak, stopSpeaking } from '../audio.js';
import { S } from '../phrases.js';

export function renderHunt(root, item, ctx) {
  let found = 0, locked = false;
  const total = item.letters.filter(x => x === item.target).length;
  const counter = h('div.counter', `找到 ${found} / ${total}`);
  const grid = h('div.letter-hunt');
  for (const letter of shuffle(item.letters)) {
    const button = h('button.hunt-cell', { 'aria-label': letter, onclick: () => {
      if (locked || button.disabled) return;
      if (letter !== item.target) {
        shake(button);
        ctx.wrong(letter, item.hint || S.huntWrong);
        return;
      }
      button.disabled = true;
      button.classList.add('found');
      sfx.place();
      counter.textContent = `找到 ${++found} / ${total}`;
      if (found === total) { locked = true; ctx.right(item.after); }
    } }, gridSVG(letter, 24, { minWidth: 64 }));
    grid.append(button);
  }
  root.append(h('div.challenge-title', item.title || '听声音，挖出藏好的声母'), counter, grid);
  ctx.reveal = () => {
    locked = true;
    grid.querySelectorAll('.hunt-cell').forEach(b => { if (b.getAttribute('aria-label') === item.target) b.classList.add('found'); b.disabled = true; });
  };
}

const labels = { ini: '声母', med: '介母', fin: '韵母' };

export function renderLab(root, item, ctx) {
  root.classList.add('lab-body');
  const slots = item.parts.map((want, i) => ({
    want, got: null, kind: i === 0 ? 'ini' : i === item.parts.length - 1 ? 'fin' : 'med',
    options: shuffle(item.choices?.[i] || [want]),
  }));
  let active = 0, locked = false, settling = false;
  const row = h('div.lab-recipe');
  const pool = h('div.lab-pool');
  const result = h('div.lab-result', { hidden: true });
  slots.forEach((slot, i) => {
    if (i) row.append(h('span.lab-plus', '+'));
    slot.el = h(`div.lab-slot.${slot.kind}`, { 'aria-label': labels[slot.kind] });
    row.append(h('div.lab-column', h(`span.tag.${slot.kind}`, labels[slot.kind]), slot.el));
  });
  root.append(h('div.challenge-title', '拼一拼'), row, pool, result);
  ctx.reveal = () => {
    locked = true;
    slots.forEach(s => { s.got = s.want; });
    paint();
    pool.hidden = true;
    result.replaceChildren(h('span.lab-arrow', '→'), h('div.paper', gridSVG(item.word || joinSounds(item.parts), 32, { minWidth: 180 })));
    result.hidden = false;
  };
  paint();

  function paint() {
    slots.forEach((s, i) => {
      s.el.replaceChildren(s.got ? gridSVG(s.got, 30, { minWidth: 70 }) : h('span.qmark', '?'));
      s.el.classList.toggle('now', i === active && !locked);
      s.el.classList.toggle('right', !!s.got);
    });
    pool.replaceChildren();
    if (locked) return;
    const slot = slots[active];
    for (const value of slot.options) {
      const button = h(`button.tile.${slot.kind}`, { 'aria-label': value, onclick: () => {
        if (locked || settling || button.disabled) return;
        if (value !== slot.want) {
          button.disabled = true;
          button.classList.add('try-again');
          ctx.wrong(value, item.hint);
          return;
        }
        settling = true;
        slot.got = value;
        sfx.place();
        slot.el.replaceChildren(gridSVG(value, 30, { minWidth: 70 }));
        slot.el.classList.add('right');
        setTimeout(() => {
          if (!root.isConnected) return;
          active++;
          settling = false;
          locked = active === slots.length;
          paint();
          if (!locked) return;
          pool.hidden = true;
          const joined = joinSounds(slots.map(s => s.got));
          result.append(h('span.lab-arrow', '→'), h('div.paper', gridSVG(joined, 32, { minWidth: 180 })));
          if (/[üǖǘǚǜ]/.test(item.parts.at(-1))) {
            result.append(h('div.umlaut-note', /^[jqx]$/.test(item.parts[0]) ? '省去两点，声调保留' : '遇到 n、l，两点保留'));
          }
          result.hidden = false;
          ctx.right(item.after);
        }, 360);
      } }, gridSVG(value, 30, { minWidth: 84 }));
      pool.append(button);
    }
  }
}

// A fixed bank for the lesson, split by task rather than by the answer. Both u
// and ü are always offered; no letters or tones are supplied automatically.
const INITIALS = ['j', 'q', 'x', 'd', 'g', 'm', 'n', 'l'];
const VOWELS = ['a', 'i', 'u', 'ü'];
// `bank: {full: true}` (看汉字写拼音): the whole keyboard, always the same keys in textbook order, so it gives nothing away:
// 23 声母 (and a key for syllables without one), then 24 韵母 as whole keys. A syllable with a 介母 takes two: j + i + an.
const FULL_INITIALS = ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', '', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y', 'w'];
const FULL_FINALS = ['a', 'o', 'e', 'i', 'u', 'ü', 'ai', 'ei', 'ui', 'ao', 'ou', 'iu', 'ie', 'üe', 'er', 'an', 'en', 'in', 'un', 'ün', 'ang', 'eng', 'ing', 'ong'];

export function renderDictation(root, item, ctx) {
  root.classList.add('dictation-body');
  // a level can bring its own letter bank (`dictation: {initials, vowels, bare}`); `bare` allows syllables
  // without an initial (single finals like ǎ), so both rows are offered before anything is written
  const bank = { ...ctx.dictation, ...item.bank };
  const full = !!bank.full;
  const initials = full ? FULL_INITIALS : bank.initials || INITIALS, vowels = full ? FULL_FINALS : bank.vowels || VOWELS, bare = !!bank.bare;
  const want = item.word.normalize('NFC').trim().split(/\s+/);
  const got = want.map(() => '');
  const done = want.map(() => false);
  const keys = want.map(() => []);            // the keys pressed for each syllable ('' = 没有声母), so 退回 takes back a whole key
  let active = 0, locked = false, phase = 'letters', selectedTone = null, lastChecked = '';
  const word = h('div.dictation-word');
  const heading = h('div.challenge-title', '拼一拼');
  const pool = h('div.dictation-pool');
  const progress = h('div.input-progress', { 'aria-hidden': true },
    h('span.input-dot.letters', '1'), h('span.input-path', '→'), h('span.input-dot.tones', '2'));
  const slots = want.map((_, i) => {
    const slot = h('button.dictation-slot', { 'aria-label': `第 ${i + 1} 个音节`, onclick: () => {
      if (locked || i === active || !done[i]) return;
      active = i;
      phase = 'letters';
      selectedTone = null;
      got[i] = stripTone(got[i]);
      done[i] = false;
      paint();
    } });
    word.append(h('div.dictation-syllable', h('span.dictation-number', String(i + 1)), slot));
    return slot;
  });
  const back = h('button.mc-btn.step-back', { 'aria-label': '退回上一步', onclick: () => {
    if (locked) return;
    if (phase === 'tones') phase = 'letters';
    else { keys[active].pop(); got[active] = keys[active].join(''); }
    got[active] = stripTone(got[active]);
    selectedTone = null;
    paint();
  } }, spriteEl('back'));
  const submit = h('button.mc-btn.go.step-go', { onclick: () => {
    if (locked) return;
    if (phase === 'letters') {
      if (!hasLetters()) return;
      phase = 'tones'; selectedTone = null;
      paint();
      ctx.say(ctx.speech?.chooseTone || S.dictationNoVowel);
      return;
    }
    if (selectedTone === null) return;
    check();
  } });
  root.append(h('div.dictation-heading', promptEl(item.prompt, ctx), item.prompt ? null : heading), word, progress, pool,
    h('div.dictation-actions', back, submit));
  ctx.reveal = () => {
    locked = true;
    want.forEach((w, k) => { got[k] = w; done[k] = true; });
    paint();
    root.querySelectorAll('button').forEach(b => { b.disabled = true; });
  };
  paint();

  // initial (any of pinyin.js INITIALS, so two-letter zh / ch / sh count too) + only vowels; the initial is optional when `bare`
  function hasLetters() {
    const s = stripTone(got[active]);
    if (full) return keys[active].length > 1;          // an initial (or 没有声母) and at least one final
    const ini = ALL_INITIALS.find(i => s.startsWith(i) && s.length > i.length) || '';
    return (ini || bare) && /^[aoeiuü]+$/.test(s.slice(ini.length));
  }

  function paint() {
    root.classList.toggle('dictation-tones', phase === 'tones');
    heading.textContent = phase === 'letters' ? '拼一拼' : '选声调';
    progress.querySelector('.letters').classList.toggle('now', phase === 'letters');
    progress.querySelector('.tones').classList.toggle('now', phase === 'tones');
    slots.forEach((slot, i) => {
      slot.replaceChildren(gridSVG(got[i], 26, { minWidth: want.length > 2 ? 124 : 154 }));
      slot.classList.toggle('now', i === active && !locked);
      slot.classList.toggle('right', done[i]);
      slot.disabled = locked || (i !== active && !done[i]);
    });
    back.disabled = locked || !keys[active].length;
    submit.disabled = locked || (phase === 'letters' ? !hasLetters() : selectedTone === null);
    // Reserve their positions, but show only the action the child can use now.
    back.style.visibility = back.disabled ? 'hidden' : 'visible';
    submit.style.visibility = submit.disabled ? 'hidden' : 'visible';
    back.replaceChildren(spriteEl(phase === 'tones' ? 'back' : 'erase'));
    submit.setAttribute('aria-label', phase === 'letters' ? '选声调' : '检查');
    submit.replaceChildren(spriteEl(phase === 'letters' ? 'forward' : 'confirm'));
    pool.replaceChildren();
    if (locked) return;
    if (phase === 'letters') {
      const rows = keys[active].length ? [vowels] : bare ? [initials, vowels] : [initials];
      for (const letters of rows) {
      const row = h(`div.dictation-keys.steps${full ? '.full' : ''}${letters === vowels && (full || rows.length > 1) ? '.vowels' : ''}`);
      for (const letter of letters) row.append(h(`button.letter-key.py${letter ? '' : '.none'}`, {
        'aria-label': letter || '没有声母', onclick: () => {
          if (locked || got[active].length + letter.length > 6 || keys[active].length > 3) return;   // zhuang / chuang are six letters
          keys[active].push(letter);
          got[active] = keys[active].join('');
          selectedTone = null;
          slots[active].classList.remove('try-again');
          sfx.place(); paint();
        },
      }, letter || '没有'));
      pool.append(row);
      }
    } else {
      const tones = [1, 2, 3, 4, 0];   // 轻声 is always offered, so its key never gives away a neutral-tone word
      pool.append(h('div.tone-keys.steps', tones.map(tone => h(`button.tone-key${selectedTone === tone ? '.selected' : ''}`, {
        'aria-label': ['轻声', '一声', '二声', '三声', '四声'][tone], onclick: () => {
          if (locked) return;
          selectedTone = tone;
          got[active] = withTone(got[active], tone);
          slots[active].classList.remove('try-again');
          sfx.tap(); paint();
        },
      }, h('span.py', withTone(got[active], tone)), h('small', String(tone))))));
    }
  }

  function check() {
    if (got[active].normalize('NFC') !== want[active]) {
      const signature = `${active}:${got[active]}`;
      if (signature !== lastChecked) {
        ctx.wrong(got.map(s => s || '空').join(' '), full ? [S[pinyinSlip(got[active], want[active])], item.hint].filter(Boolean) : item.hint || S.dictationCheck);
        lastChecked = signature;
      }
      if (stripTone(got[active]) !== stripTone(want[active])) {
        phase = 'letters'; selectedTone = null; got[active] = stripTone(got[active]);
      }
      paint();
      slots[active].classList.add('try-again');
      return;
    }
    done[active] = true;
    const next = done.indexOf(false);
    if (next >= 0) {
      active = next; phase = 'letters'; selectedTone = null;
      sfx.right(); paint();
      ctx.say(ctx.speech?.nextSyllable || S.dictationEdit);
      return;
    }
    locked = true;
    paint();
    root.querySelectorAll('button').forEach(button => { button.disabled = true; });
    ctx.right(item.after);
  }
}

// 纸上练习: he writes on paper, then the answer is shown and checked with a parent. What he sees depends on the item:
// a word to hear, a word in pinyin (看拼音写词语), or a character whose pinyin he writes (看汉字写拼音).
export function mountPaper(root, items, { profile } = {}) {
  const say = text => speak(text, { profile });
  const kinds = [
    { title: '写词语', icon: 'quill', items: items.filter(it => it.type === 'writeWord') },
    { title: '看汉字写拼音', icon: 'painting', items: items.filter(it => it.type !== 'writeWord' && it.prompt?.text) },
    { title: '听写拼音', icon: 'speaker', items: items.filter(it => it.type !== 'writeWord' && !it.prompt?.text) },
  ].filter(k => k.items.length);
  if (kinds.length === 1) { paperRound(root, kinds[0].items, say); return; }
  root.replaceChildren(h('div.challenge-title', '拿出本子和铅笔，今天练哪一种？'),
    h('div.row-btns', kinds.map(k => h('button.mc-btn.big', { onclick: () => paperRound(root, k.items, say) }, spriteEl(k.icon), k.title))));
  say(S.paperPick);
}

function paperRound(root, items, say) {
  const words = items[0].type === 'writeWord', hanzi = !words && !!items[0].prompt?.text;
  const order = shuffle(items);
  let i = 0;
  const heading = h('div.challenge-title', '');
  const note = h('div.challenge-help', '写完再揭晓，和家长一起核对。纸上练习不计星星。');
  const progress = h('div.counter');
  const ask = h('div.paper.paper-ask');
  const answer = h('div.paper.paper-answer', { hidden: true });
  const listen = h('button.mc-btn.big', { onclick: () => say(order[i].say) }, spriteEl('speaker'), '听题目');
  const reveal = h('button.mc-btn.go', { onclick: () => {
    answer.replaceChildren(words ? h('div.paper-word.t-kai', order[i].word) : gridSVG(order[i].word, 32, { minWidth: 220 }));
    answer.hidden = false;
    reveal.disabled = true;
    next.hidden = false;
    if (hanzi) say(order[i].after);
  } }, '写好了，看答案');
  const next = h('button.mc-btn', { hidden: true, onclick: () => {
    stopSpeaking();
    i++;
    if (i === order.length) {
      root.replaceChildren(h('div.challenge-title', '纸上练习完成啦！'),
        h('div.challenge-help', words ? '和家长一起看看：有没有少一笔、多一笔？写错的字，订正一遍。' : hanzi ? '和家长一起看看：平舌翘舌、鼻音边音、前后鼻音，都写对了吗？' : '和家长一起看看：小 i、两点、声调，都写对了吗？'),
        h('button.mc-btn.go', { onclick: () => paperRound(root, items, say) }, '再练一轮'));
      return;
    }
    show();
  } }, '下一题');
  root.replaceChildren(heading, note, progress, ask, listen, answer, h('div.row-btns', reveal, next));
  show();
  say(hanzi ? S.paperHanzi : words ? (items.some(it => it.py) ? S.paperMixed : S.paperWords) : S.paperIntro);

  function show() {
    const it = order[i];
    heading.textContent = hanzi ? '看汉字，写拼音' : it.py ? '看拼音，写词语' : '拿出纸和笔，先听再写';
    progress.textContent = `第 ${i + 1} / ${order.length} 题`;
    ask.replaceChildren(it.py ? h('div.paper-py.py', it.py.join('  ')) : hanzi ? h('div.paper-word.t-kai', it.prompt.text) : '');
    ask.hidden = !(it.py || hanzi);
    listen.hidden = !ask.hidden;                     // nothing to listen to: the question is on the screen
    answer.replaceChildren();
    answer.hidden = next.hidden = true;
    reveal.disabled = false;
  }
}
