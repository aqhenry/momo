// An analogue teaching clock drawn in SVG (认识钟表): 12 numbers, 12 big and 60 small marks, a short thick
// hour hand (时针) and a long thin minute hand (分针). Used as a picture (`clock:4:30` in js/pics.js) and by the
// clock questions in js/items/clock.js, which move the hands.
//
// Positions: the hour hand in hours (4.5 = halfway between 4 and 5), the minute hand in minutes (30 = at the 6).
const NS = 'http://www.w3.org/2000/svg';
export const R = 110;                 // viewBox is -R..R
const HOUR_LEN = 46, MIN_LEN = 76;

const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.append(e);
  return e;
};
const polar = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r];
const fmt = n => Math.round(n * 100) / 100;

// "4:30" -> {h: 4, m: 30}; the hour hand of a real clock sits h + m/60 along
export function parseTime(t) {
  const [h, m] = String(t).split(':').map(Number);
  return { h, m: m || 0 };
}
export const hourAt = ({ h, m }) => (h % 12) + m / 60;

// A wedge from number a (0 = 12) over `span` big grids, as an SVG path
function wedge(a, span, r) {
  const [x0, y0] = polar(a * 30, r), [x1, y1] = polar((a + span) * 30, r);
  return `M0 0 L${fmt(x0)} ${fmt(y0)} A${r} ${r} 0 ${span > 6 ? 1 : 0} 1 ${fmt(x1)} ${fmt(y1)} Z`;
}

// opts: { hour, minute (positions), hands: false, sector: n (highlight the big grid from n to n+1),
//         ticks: true (stress the small marks), arrow: 'cw' | 'ccw', glow: 'hour' | 'minute',
//         zoom: n (show only the big grid from n to n+1, magnified) }
export function clockSVG(opts = {}) {
  const svg = el('svg', { viewBox: `${-R} ${-R} ${2 * R} ${2 * R}`, class: 'clock-svg' });
  el('circle', { r: 107, fill: '#7a4a22' }, svg);
  el('circle', { r: 101, fill: '#e0a92a', stroke: '#5a3a1e', 'stroke-width': 3 }, svg);
  el('circle', { r: 93, fill: '#fffbea', stroke: '#5a3a1e', 'stroke-width': 2.5 }, svg);
  const sector = opts.sector ?? null;
  if (sector !== null) el('path', { d: wedge(sector % 12, 1, 92), fill: '#ffd23a', opacity: 0.55 }, svg);
  const marks = el('g', { class: 'clk-marks' }, svg);
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0;
    const inSector = sector !== null && i >= (sector % 12) * 5 && i <= (sector % 12) * 5 + 5;
    const stress = opts.ticks || inSector;
    const [x0, y0] = polar(i * 6, big ? 77 : stress ? 81 : 84), [x1, y1] = polar(i * 6, 90);
    el('line', { x1: fmt(x0), y1: fmt(y0), x2: fmt(x1), y2: fmt(y1), stroke: big ? '#26303a' : inSector ? '#c0392b' : stress ? '#3a4a5a' : '#7d8790',
      'stroke-width': big ? 3.6 : stress ? 2.4 : 1.6, 'stroke-linecap': 'round' }, marks);
  }
  for (let n = 1; n <= 12; n++) {
    const [x, y] = polar(n * 30, 64);
    const t = el('text', { x: fmt(x), y: fmt(y + 1), class: 'clk-num', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, svg);
    t.textContent = String(n);
  }
  if (opts.arrow) {
    // a curved arrow inside the numbers showing the way the hands turn
    const cw = opts.arrow === 'cw', r = 40;
    const [ax, ay] = polar(-70, r), [bx, by] = polar(70, r);
    const d = cw ? `M${fmt(ax)} ${fmt(ay)} A${r} ${r} 0 0 1 ${fmt(bx)} ${fmt(by)}` : `M${fmt(bx)} ${fmt(by)} A${r} ${r} 0 0 0 ${fmt(ax)} ${fmt(ay)}`;
    el('path', { d, fill: 'none', stroke: '#2f9a44', 'stroke-width': 7, 'stroke-linecap': 'round' }, svg);
    // arrowhead at the end, pointing along the turn
    const endDeg = cw ? 70 : -70, [ex, ey] = polar(endDeg, r);
    const dir = cw ? endDeg + 90 : endDeg - 90;
    const tip = polar(dir, 14), side1 = polar(dir + 140, 11), side2 = polar(dir - 140, 11);
    el('path', { d: `M${fmt(ex + tip[0])} ${fmt(ey + tip[1])} L${fmt(ex + side1[0])} ${fmt(ey + side1[1])} L${fmt(ex + side2[0])} ${fmt(ey + side2[1])} Z`, fill: '#2f9a44' }, svg);
  }
  const trail = el('path', { class: 'clk-trail', fill: '#e05a4a', opacity: 0 }, svg);   // the way the hour hand went (turn mode)
  const hands = el('g', { class: 'clk-hands' }, svg);
  if (opts.hands === false) hands.style.display = 'none';
  const hourG = el('g', { class: `clk-hour${opts.glow === 'hour' ? ' glow' : ''}` }, hands);
  el('line', { x1: 0, y1: 10, x2: 0, y2: -HOUR_LEN, class: 'clk-halo', 'stroke-width': 18, 'stroke-linecap': 'round' }, hourG);
  el('line', { x1: 0, y1: 10, x2: 0, y2: -HOUR_LEN, stroke: '#b8322a', 'stroke-width': 10, 'stroke-linecap': 'round' }, hourG);
  const minG = el('g', { class: `clk-minute${opts.glow === 'minute' ? ' glow' : ''}` }, hands);
  el('line', { x1: 0, y1: 14, x2: 0, y2: -MIN_LEN, class: 'clk-halo', 'stroke-width': 13, 'stroke-linecap': 'round' }, minG);
  el('line', { x1: 0, y1: 14, x2: 0, y2: -MIN_LEN, stroke: '#1f5fae', 'stroke-width': 4.5, 'stroke-linecap': 'round' }, minG);
  el('circle', { r: 7.5, fill: '#26303a' }, hands);
  el('circle', { r: 3, fill: '#ffd23a' }, hands);

  const c = { svg, hourG, minG, hour: 0, minute: 0 };
  c.set = (hour, minute) => {
    c.hour = ((hour % 12) + 12) % 12; c.minute = ((minute % 60) + 60) % 60;
    hourG.setAttribute('transform', `rotate(${fmt(c.hour * 30)})`);
    minG.setAttribute('transform', `rotate(${fmt(c.minute * 6)})`);
  };
  // the red wedge the hour hand swept from `from` (hours) on, `span` hours long
  c.trail = (from, span) => {
    if (Math.abs(span) < 0.01) { trail.setAttribute('opacity', 0); return; }
    const a = span > 0 ? from : from + span;
    trail.setAttribute('d', wedge(a, Math.min(Math.abs(span), 11.99), HOUR_LEN + 6));
    trail.setAttribute('opacity', 0.35);
  };
  // move both hands smoothly to a position (hands turn the short way round)
  c.animate = (hour, minute, ms = 450) => new Promise(done => {
    const h0 = c.hour, m0 = c.minute;
    const dh = ((hour - h0 + 18) % 12) - 6, dm = ((minute - m0 + 90) % 60) - 30;
    const t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      c.set(h0 + dh * e, m0 + dm * e);
      if (k < 1) requestAnimationFrame(step); else { c.set(hour, minute); done(); }
    };
    requestAnimationFrame(step);
  });
  c.set(opts.hour ?? 0, opts.minute ?? 0);
  if (opts.zoom !== undefined && opts.zoom !== null) {
    // a close-up of one big grid (from number `zoom` to the next), so its five small grids can be counted
    const pts = [];
    for (let a = opts.zoom * 30 - 9; a <= opts.zoom * 30 + 39; a += 6) pts.push(polar(a, 50), polar(a, 104));
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const side = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + 10;
    svg.setAttribute('viewBox', `${fmt(cx - side / 2)} ${fmt(cy - side / 2)} ${fmt(side)} ${fmt(side)}`);
    svg.dataset.crop = '1';
  }
  return c;
}

// The touch point in clock units: {x, y} from the centre, the angle in degrees from 12 o'clock and the radius
export function clockPoint(svg, e) {
  const r = svg.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * 2 * R - R, y = ((e.clientY - r.top) / r.height) * 2 * R - R;
  return { x, y, deg: ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360, r: Math.hypot(x, y) };
}

// Which hand a touch at point p is meant for: the nearest hand body; far from both, the outer ring is the minute
// hand's (only it reaches there) and the middle is the hour hand's.
// With `near`, a touch away from both hands picks nothing.
export function pickHand(c, p, { near = false } = {}) {
  const dist = (deg, len) => {
    const [hx, hy] = polar(deg, 1), t = Math.max(0, Math.min(len, p.x * hx + p.y * hy));
    return Math.hypot(p.x - hx * t, p.y - hy * t);
  };
  const dh = dist(c.hour * 30, HOUR_LEN + 8), dm = dist(c.minute * 6, MIN_LEN + 8);
  if (Math.min(dh, dm) < 26) {
    // on both (they overlap): the inner part is the hour hand's
    if (Math.abs(dh - dm) < 8) return p.r < HOUR_LEN + 4 ? 'hour' : 'minute';
    return dh < dm ? 'hour' : 'minute';
  }
  if (near) return null;
  return p.r > HOUR_LEN + 12 ? 'minute' : 'hour';
}

// Parse a picture spec "4:30" or "4:30;h=4;sector=12;arrow=cw;hands=0;ticks;glow=hour" (see js/pics.js)
export function clockFromSpec(spec) {
  const [time, ...rest] = spec.split(';');
  const o = {};
  for (const kv of rest) { const [k, v = '1'] = kv.split('='); o[k] = v; }
  const t = parseTime(time || '12:00');
  return clockSVG({
    hour: o.h !== undefined ? Number(o.h) : hourAt(t), minute: o.m !== undefined ? Number(o.m) : t.m,
    hands: o.hands !== '0', sector: o.sector !== undefined ? Number(o.sector) : null, ticks: 'ticks' in o,
    arrow: o.arrow, glow: o.glow, zoom: o.zoom !== undefined ? Number(o.zoom) : null,
  });
}
