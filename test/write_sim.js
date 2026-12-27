// Local test aid (browser, http://localhost:8770): writes characters into the 听写 boxes with synthetic pointer events.
//   const w = await import('/test/write_sim.js');
//   await w.put(0, '中');                      a slightly wobbly 中 in the first box
//   await w.put(1, '心', { drop: 2 });         without its second stroke;  { add: true } one too many;  { as: '必' } another one
//   w.ok(); w.state();
const table = await fetch('/js/hanzi-strokes.json').then(r => r.json());
const sleep = ms => new Promise(r => setTimeout(r, ms));
const cells = () => [...document.querySelectorAll('.ww-cell')];

export function strokesOf(ch, { drop, add, as, wobble = 1.2, scale = 0.72, dx = 14, dy = 14 } = {}) {
  let s = table[as || ch].map(v => { const p = []; for (let i = 0; i < v.length; i += 2) p.push([v[i], v[i + 1]]); return p; });
  if (drop) s = s.filter((_, i) => i !== drop - 1);
  if (add) s.push([[30, 58], [70, 57]]);
  return s.map(p => {
    const ox = (Math.random() - 0.5) * wobble * 3, oy = (Math.random() - 0.5) * wobble * 3, out = [];
    for (let i = 1; i < p.length; i++) for (let k = 0; k <= 8; k++) out.push([
      (p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k / 8 + ox) * scale + dx + (Math.random() - 0.5) * wobble * 0.4,
      (p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k / 8 + oy) * scale + dy + (Math.random() - 0.5) * wobble * 0.4]);
    return out;
  });
}
export function draw(k, strokes) {
  const canvas = cells()[k].querySelector('.ww-ink'), r = canvas.getBoundingClientRect();
  for (const s of strokes) {
    const fire = (type, [x, y]) => canvas.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, width: 30, height: 30, clientX: r.left + x * r.width / 100, clientY: r.top + y * r.height / 100 }));
    fire('pointerdown', s[0]);
    s.slice(1).forEach(p => fire('pointermove', p));
    fire('pointerup', s.at(-1));
  }
}
export async function put(k, ch, options) { draw(k, strokesOf(ch, options)); await sleep(30); }
export const scribble = k => draw(k, [Array.from({ length: 60 }, (_, q) => [50 + 30 * Math.sin(q * 0.9), 50 + 30 * Math.cos(q * 1.3)])]);
export const ok = () => document.querySelector('.ww-ok').click();
export const tool = (k, label) => cells()[k].querySelector(`[aria-label="${label}"]`).click();
export const state = () => cells().map(c => c.className.replace('ww-cell', '').trim() || '-').join(' | ');
// plays the open stage by itself: writes every remaining word; stops at a word that is not read as right
export async function run(n = 99, options) {
  for (let q = 0; q < n; q++) {
    const el = document.querySelector('.ww');
    if (!el) return 'end';
    const it = window.__play.items[[...document.querySelectorAll('.hb-slot')].findIndex(s => s.classList.contains('now'))];
    for (let k = 0; k < it.word.length; k++) if (!cells()[k].classList.contains('good')) await put(k, it.word[k], options);
    ok();
    await sleep(300);
    if (/bad|compare/.test(state())) return `${it.word}: ${state()}`;
    for (let t = 0; t < 80 && el.isConnected; t++) await sleep(150);
    await sleep(550);
  }
  return 'ok';
}
export { sleep };
