// 前后左右 (around): he stands in the middle of a meadow, seen from behind, so his left is the left of the screen.
//   mode 'place'  (default) — tiles [{text | pic, at, say?}]: put every sign / animal on its side of him. Tap a tile and
//                 then a spot, or drag it there. `sun: true`: the sun rises in front of him (早晨起来，面向太阳).
//   mode 'shadow' — steps [{want, text?, say, after?}]: drag the sun round him; the shadow falls on the other side.
//                 When it lies where the sentence says, tap ✓.
// at / want: 'front' | 'back' | 'left' | 'right'. card: lines to read next to the scene. Hints name the side (S.ar…).
import { h, shake, shuffle, wait } from '../ui.js';
import { sfx } from '../audio.js';
import { picEl, artEl } from '../pics.js';
import { spriteEl } from '../sprites.js';
import { blockURL } from '../blocks.js';
import { S } from '../phrases.js';

const SIDES = ['front', 'right', 'back', 'left'];               // clockwise, 90° apart, starting at the top
const NAME = { front: '前面', back: '后面', left: '左面', right: '右面' };
const HINT = { front: 'arFront', back: 'arBack', left: 'arLeft', right: 'arRight' };
const opposite = side => SIDES[(SIDES.indexOf(side) + 2) % 4];

export function render(root, item, ctx) {
  root.classList.add('around-body');
  const scene = h('div.ar-scene', { style: { backgroundImage: `url(${blockURL('grass', 'top')})` } });
  const kid = h('div.ar-kid', artEl('kid_back', 'ar-kid-art'));
  const side = h('div.ar-side');
  if (item.card) side.append(h('div.card.ar-card', item.card.map(l => h('div', l))));
  root.append(h('div.ar', scene, side));
  if (item.mode === 'shadow') shadow(); else place();

  // ---------- put things around him ----------
  function place() {
    let sel = null, done = false, left = item.tiles.length;
    if (item.sun) scene.append(h('div.ar-sky'), h('div.ar-sun.rise', artEl('sun', 'ar-sun-art')));
    scene.classList.toggle('sky', !!item.sun);
    const spots = Object.fromEntries(SIDES.map(at => {
      const el = h(`button.ar-spot.${at}`, { 'aria-label': NAME[at], onclick: () => put(sel, at) }, h('span', '?'));
      scene.append(el);
      return [at, el];
    }));
    scene.append(kid);
    const tray = h('div.ar-tray');
    side.append(tray);
    const face = t => (t.pic ? picEl(t.pic) : h('span.t-kai', t.text));
    const tiles = shuffle(item.tiles).map(t => {
      const el = h('button.ar-tile', { 'aria-label': t.text || t.name || '' }, face(t));
      const tile = { ...t, el };
      tray.append(el);
      drag(tile);
      return tile;
    });
    const choose = t => { sel = t; tiles.forEach(x => x.el.classList.toggle('sel', x === t)); };

    function put(t, at) {
      if (done || spots[at].classList.contains('full')) return;
      if (!t) { shake(tray); ctx.nudge(S.arPlaceGuide); return; }
      choose(null);
      if (t.at !== at) {
        shake(t.el);
        ctx.wrong(`${t.text || t.name}：放到${NAME[at]}`, [S[HINT[t.at]], item.hint].filter(Boolean));
        return;
      }
      fill(t);
      sfx.place();
      if (!--left) { done = true; finish(t); return; }
      if (t.say) ctx.say(t.say);
    }
    async function finish(t) {
      if (t.say) await Promise.race([ctx.say(t.say), wait(3500)]);
      ctx.right(item.after);
    }
    function fill(t) {
      t.el.classList.add('used');
      t.el.disabled = true;
      spots[t.at].classList.add('full');
      spots[t.at].replaceChildren(face(t));
    }
    // a finger picks a tile up: a short touch selects it, a drag carries a copy that is dropped on the nearest spot
    function drag(t) {
      let from = null, ghost = null;
      t.el.addEventListener('pointerdown', e => {
        if (done || t.el.disabled || from) return;
        e.preventDefault();
        from = { id: e.pointerId, x: e.clientX, y: e.clientY };
        try { t.el.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
        choose(t);
        sfx.tap();
      });
      t.el.addEventListener('pointermove', e => {
        if (!from || e.pointerId !== from.id) return;
        if (!ghost && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 10) {
          const r = t.el.getBoundingClientRect();
          ghost = h('div.ar-tile.ar-ghost', { style: { width: `${r.width}px`, height: `${r.height}px` } }, face(t));
          document.body.append(ghost);
          t.el.classList.add('lifted');
        }
        if (ghost) { ghost.style.left = `${e.clientX}px`; ghost.style.top = `${e.clientY}px`; }
      });
      const up = e => {
        if (!from || e.pointerId !== from.id) return;
        from = null;
        if (!ghost) return;
        ghost.remove();
        ghost = null;
        t.el.classList.remove('lifted');
        if (e.type === 'pointercancel') return;
        const near = SIDES.map(at => { const r = spots[at].getBoundingClientRect(); return { at, d: Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2), r: r.width }; })
          .sort((a, b) => a.d - b.d)[0];
        if (near.d < near.r * 0.95) put(t, near.at);
      };
      t.el.addEventListener('pointerup', up);
      t.el.addEventListener('pointercancel', up);
    }
    ctx.reveal = () => { done = true; tiles.forEach(t => { if (!t.el.disabled) fill(t); }); };
  }

  // ---------- the sun and his shadow ----------
  function shadow() {
    const steps = item.steps;
    let k = 0, angle = 0, busy = false, moved = false, held = null;     // angle: where the sun is, clockwise from the top
    const shade = artEl('kid_back', 'ar-shadow');
    const sun = h('div.ar-sun.orbit', artEl('sun', 'ar-sun-art'));
    scene.append(h('div.ar-orbit'), shade, kid, sun);
    const line = h('div.paper.ar-line.t-kai');
    const dots = h('div.ar-dots', steps.map(() => h('span.ar-dot')));
    const ok = h('button.mc-btn.go.ar-ok', { 'aria-label': '就是这里', onclick: check }, spriteEl('check'), '就是这里');
    side.append(line, dots, ok);

    function paint(ease = false) {
      const a = angle * Math.PI / 180;
      sun.style.transition = shade.style.transition = ease ? 'all .25s' : 'none';
      sun.style.left = `${50 + 40 * Math.sin(a)}%`;
      sun.style.top = `${52 - 39 * Math.cos(a)}%`;
      shade.style.transform = `rotate(${angle + 180}deg) scaleY(1.75)`;
    }
    const sunSide = () => SIDES[((Math.round(angle / 90) % 4) + 4) % 4];
    function step() {
      const s = steps[k];
      dots.querySelectorAll('.ar-dot').forEach((d, j) => { d.className = `ar-dot${j < k ? ' ok' : j === k ? ' now' : ''}`; });
      line.textContent = s.text || '';
      item._ask = k ? [s.say] : [item.say, s.say];
      moved = false;
    }
    async function check() {
      if (busy) return;
      const s = steps[k];
      if (!moved) { shake(sun); ctx.nudge(S.arSunGuide); return; }
      if (opposite(sunSide()) !== s.want) {
        shake(line);
        ctx.wrong(`影子在${NAME[opposite(sunSide())]}（应在${NAME[s.want]}）`, [S.arShadow, S[HINT[s.want]]]);
        return;
      }
      busy = true;
      sfx.place();
      line.classList.add('ok');
      if (s.after) await Promise.race([ctx.say(s.after), wait(3500)]); else await wait(600);
      if (!root.isConnected) return;
      line.classList.remove('ok');
      if (++k === steps.length) {
        dots.querySelectorAll('.ar-dot').forEach(d => { d.className = 'ar-dot ok'; });
        ctx.right(item.after);
        return;
      }
      busy = false;
      step();
      ctx.say(steps[k].say);
    }
    const at = e => {
      const r = scene.getBoundingClientRect();
      return Math.atan2((e.clientX - r.left) / r.width - 0.5, 0.52 - (e.clientY - r.top) / r.height) * 180 / Math.PI;
    };
    // turn to `a` the short way round, so the sun never jumps across
    const turn = a => { angle += ((a - angle) % 360 + 540) % 360 - 180; };
    scene.addEventListener('pointerdown', e => {
      if (busy || held !== null) return;
      e.preventDefault();
      held = e.pointerId;
      try { scene.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
      moved = true;
      turn(at(e));
      paint(true);
    });
    scene.addEventListener('pointermove', e => { if (e.pointerId === held) { turn(at(e)); paint(); } });
    const up = e => {
      if (e.pointerId !== held) return;
      held = null;
      angle = Math.round(angle / 90) * 90;              // it settles in front of, behind, left or right of him
      paint(true);
      sfx.tap();
    };
    scene.addEventListener('pointerup', up);
    scene.addEventListener('pointercancel', up);
    ctx.reveal = () => { busy = true; turn(SIDES.indexOf(opposite(steps[k].want)) * 90); paint(true); };

    // the sun starts between two sides, never where the first answer is
    angle = SIDES.indexOf(steps[0].want) * 90 + 45;
    paint();
    step();
  }
}
