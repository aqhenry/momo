// 汉字合成台 (zicraft): characters are crafted like blocks on a workbench, 日 + 月 → 明 (统编一上《日月明》).
//   ask: 'parts' (default) — the new character is shown in the output slot; he taps tiles to put its parts in the
//                            input slots (any order; they snap to reading order when right)
//   ask: 'result'          — the parts are already in the slots; he picks the new character from `options`
// fields: parts[] (in reading order, repeats allowed: 木 木 木 → 森), result, py (pinyin of the result, shown once
//         it is made), tiles[] (parts + distractors, 'parts' mode), options[] (characters, 'result' mode),
//         names {char: spoken line} (tapping a tile says it; collected by the voice builders), pics {char: picSpec}
// Like every item type it calls ctx.right / ctx.wrong and implements ctx.reveal.
import { h, shake, promptEl, wait, shuffle } from '../ui.js';
import { sfx } from '../audio.js';
import { picEl } from '../pics.js';

export function renderZiCraft(root, item, ctx) {
  const ask = item.ask || 'parts';
  const parts = item.parts;
  const names = item.names || {};
  const glyph = (ch, py) => h('div.zc-glyph',
    item.pics?.[ch] ? picEl(item.pics[ch], 'zc-pic') : null,
    h('span.zc-char.t-kai', ch),
    py ? h('span.zc-py', py) : null);

  const slots = parts.map(() => h('div.m-slot.zc-slot'));
  const out = h('div.m-slot.out.zc-slot');
  const ins = [];
  slots.forEach((s, k) => { if (k) ins.push(h('div.m-plus', '+')); ins.push(s); });
  const table = h('div.m-craft.zc-craft', h('div.m-craft-in', ins), h('div.m-arrow', '➜'), out);
  const panel = h('div.mc-panel.m-table.zc-table', h('div.panel-title', '汉字合成台'), table);
  const shelf = h('div.zc-tiles');
  root.classList.add('zc-body');
  root.append(...[item.prompt ? promptEl(item.prompt, ctx) : null, panel, shelf].filter(Boolean));

  let busy = false, done = false;
  const finish = () => {
    done = true;
    slots.forEach((s, k) => { s.replaceChildren(glyph(parts[k])); s.classList.remove('missing', 'wrong'); s.classList.add('right'); });
    out.replaceChildren(glyph(item.result, item.py));
    out.classList.remove('goal', 'missing', 'wrong');
    out.classList.add('right');
    table.classList.add('crafted');
    shelf.querySelectorAll('button').forEach(b => { b.disabled = true; });
  };
  ctx.reveal = () => { busy = true; finish(); };

  if (ask === 'result') {
    slots.forEach((s, k) => s.append(glyph(parts[k])));
    out.classList.add('missing');
    out.append(h('span.zc-q', '?'));
    for (const ch of item.options) {
      const b = h('button.mc-btn.zc-tile', { onclick: async () => {
        if (busy || done || b.disabled) return;
        sfx.tap();
        if (ch === item.result) {
          busy = true;
          b.classList.add('used');
          finish();
          sfx.place();
          ctx.right(item.after);
          return;
        }
        busy = true;
        b.disabled = true;
        b.classList.add('off');
        out.replaceChildren(glyph(ch));
        out.classList.add('wrong');
        shake(out);
        ctx.wrong(ch, item.hint);
        await wait(900);
        if (done) return;
        out.classList.remove('wrong');
        out.replaceChildren(h('span.zc-q', '?'));
        busy = false;
      } }, h('span.t-kai', ch));
      shelf.append(b);
    }
    return;
  }

  // ---- parts mode ----
  out.classList.add('goal');
  out.append(glyph(item.result, item.py));
  const filled = slots.map(() => null);    // tile buttons in the slots
  const paint = () => {
    const next = filled.indexOf(null);
    slots.forEach((s, k) => {
      s.classList.toggle('missing', k === next);
      s.replaceChildren(...(filled[k] ? [glyph(filled[k].dataset.ch)] : []));
    });
  };
  const tiles = shuffle(item.tiles).map(ch => {
    const b = h('button.mc-btn.zc-tile', { 'data-ch': ch, onclick: () => put(b) },
      item.pics?.[ch] ? picEl(item.pics[ch], 'zc-pic') : null, h('span.t-kai', ch));
    return b;
  });
  shelf.append(...tiles);
  slots.forEach((s, k) => s.addEventListener('click', () => {
    if (busy || done || !filled[k]) return;
    sfx.tap();
    filled[k].classList.remove('used');
    filled[k] = null;
    paint();
  }));
  paint();

  async function put(b) {
    if (busy || done || b.classList.contains('used')) return;
    const k = filled.indexOf(null);
    if (k < 0) return;
    sfx.tap();
    if (names[b.dataset.ch]) ctx.say(names[b.dataset.ch]);
    b.classList.add('used');
    filled[k] = b;
    paint();
    if (filled.includes(null)) return;
    // all slots filled: the parts in any order
    const need = [...parts];
    const wrong = filled.map(t => {
      const i = need.indexOf(t.dataset.ch);
      if (i < 0) return true;
      need.splice(i, 1);
      return false;
    });
    if (!wrong.some(Boolean)) {
      busy = true;
      await wait(250);
      finish();
      sfx.place();
      ctx.right(item.after);
      return;
    }
    busy = true;
    slots.forEach((s, j) => s.classList.toggle('wrong', wrong[j]));
    shake(table);
    ctx.wrong(filled.map(t => t.dataset.ch).join('+'), item.hint);
    await wait(900);
    if (done) return;
    filled.forEach((t, j) => { if (wrong[j]) { t.classList.remove('used'); filled[j] = null; } });
    slots.forEach(s => s.classList.remove('wrong'));
    paint();
    busy = false;
  }
}
