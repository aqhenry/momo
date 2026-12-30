// Picture specs used in level data:
//   "🐓"            emoji (any text)
//   "block:dirt"    a pixel block texture
//   "sprite:book"   a pixel icon from js/sprites.js
//   "art:apple"     a picture from the pixel-art library (art/*.png, see tools/art_build.py)
//   "text:8"        big pixel-font text (numbers, signs)
//   "stroke:了:1"    a character in 楷体 strokes with stroke 1 (counted from 0) in red (vendor/hanzi/<char>.json)
//   "clock:4:30"    an analogue clock (js/clock.js); options after ";": h=4 (hour hand at 4, e.g. a wrong clock),
//                   m=20, sector=12 (big grid 12→1 lit), zoom=12 (close-up of that big grid), ticks, arrow=cw|ccw,
//                   hands=0, glow=hour|minute
import { blockEl } from './blocks.js';
import { spriteEl } from './sprites.js';
import { clockFromSpec } from './clock.js';

export function picEl(spec, cls = '') {
  if (!spec) return document.createElement('span');
  if (spec.startsWith('clock:')) {
    const el = document.createElement('div');
    el.className = `pic pic-clock ${cls}`;
    el.append(clockFromSpec(spec.slice(6)).svg);
    return el;
  }
  if (spec.startsWith('stroke:')) {
    const [, ch, k] = spec.split(':');
    const el = document.createElement('div');
    el.className = `pic pic-stroke ${cls}`;
    el.innerHTML = '<svg viewBox="0 0 1024 1024" aria-hidden="true"><g transform="translate(0 900) scale(1 -1)"></g></svg>';
    fetch(`vendor/hanzi/${encodeURIComponent(ch)}.json`).then(r => r.json()).then(({ strokes }) => {
      el.querySelector('g').innerHTML = strokes.map((d, i) => `<path d="${d}"${i === Number(k) ? ' class="hot"' : ''}/>`).join('');
    }).catch(() => { el.textContent = ch; });
    return el;
  }
  if (spec.startsWith('block:')) {
    const el = blockEl(spec.slice(6), `pic ${cls}`);
    return el;
  }
  if (spec.startsWith('art:')) return artEl(spec.slice(4), `pic pic-art ${cls}`);
  if (spec.startsWith('text:')) {
    const el = document.createElement('div');
    el.className = `pic pic-text ${cls}`;
    el.textContent = spec.slice(5);
    return el;
  }
  if (spec.startsWith('sprite:')) {
    const el = document.createElement('div');
    el.className = `pic pic-sprite ${cls}`;
    el.append(spriteEl(spec.slice(7)));
    return el;
  }
  const el = document.createElement('div');
  el.className = `pic pic-emoji ${cls}`;
  el.textContent = spec;
  return el;
}

export function artEl(name, cls = 'art') {
  const img = document.createElement('img');
  img.className = cls;
  img.src = `art/${name}.png`;
  img.alt = '';
  img.draggable = false;
  return img;
}
