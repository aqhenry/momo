// Layout audit: opens every question of every adventure in the real play screen and reports anything that
// does not fit (cut off at a side, hidden behind a scrollbar, text spilling out of its box).
// Local test aid, not part of the app. In the browser at the iPad's size (1194×834), on localhost:
//   const a = await import('/test/layout_audit.js'); const r = await a.audit();          // every adventure
//   await a.audit({ levels: ['math-u4'] })                                                  // one adventure
// r.problems lists {key, type, what, px}; r.text is a readable summary.

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function waitFor(fn, ms = 6000) {
  const end = performance.now() + ms;
  while (performance.now() < end) { const v = fn(); if (v) return v; await sleep(50); }
  return null;
}

const name = el => {
  const c = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
  return el.tagName.toLowerCase() + (c ? '.' + c : '');
};

// the box an element is drawn inside: the nearest ancestor that clips (overflow not visible), up to the panel
function clipBox(el, stop) {
  for (let p = el.parentElement; p && p !== stop.parentElement; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') return p;
  }
  return stop;
}

// one question on screen → its layout problems
export function measure(panel = document.querySelector('.play-panel')) {
  const out = [];
  if (!panel) return out;
  const body = panel.querySelector('.item-body');
  const vert = Math.max(body.scrollHeight - body.clientHeight, panel.scrollHeight - panel.clientHeight);
  if (vert > 2) out.push({ what: 'needs scrolling (bottom hidden)', px: vert });
  let worst = null;
  for (const el of body.querySelectorAll('*')) {
    if (el.ownerSVGElement?.dataset.crop) continue;      // a close-up picture shows only part of its drawing on purpose
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || getComputedStyle(el).visibility === 'hidden') continue;
    const box = clipBox(el, panel);
    const c = box.getBoundingClientRect();
    const over = Math.max(c.left - r.left, r.right - c.right,
      box === panel || box === body ? 0 : Math.max(c.top - r.top, r.bottom - c.bottom));
    // the whole viewport too (the panel itself may be wider than the screen)
    const off = Math.max(-r.left, r.right - innerWidth);
    const px = Math.max(over, off);
    if (px > 2 && (!worst || px > worst.px)) worst = { what: `cut off: ${name(el)} in ${name(box)}`, px };
  }
  if (worst) out.push(worst);
  // text wider than its own fixed box
  for (const el of body.querySelectorAll('*')) {
    // (SVG text is checked by "cut off" above: an svg clips what leaves it)
    if (el instanceof HTMLElement && !el.childElementCount && el.textContent.trim() && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) {
      const cs = getComputedStyle(el);
      if (cs.overflowX === 'hidden' || cs.textOverflow === 'ellipsis' || cs.whiteSpace === 'nowrap') {
        out.push({ what: `text spills: ${name(el)} "${el.textContent.trim().slice(0, 12)}"`, px: el.scrollWidth - el.clientWidth });
        break;
      }
    }
  }
  // a stray "null" / "undefined" shown as text (Element.append(null) writes the word "null")
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (/^\s*(null|undefined|NaN)\s*$/.test(t.data)) { out.push({ what: `stray text "${t.data.trim()}" in ${name(t.parentElement)}`, px: 0 }); break; }
  }
  return out.map(p => ({ ...p, px: Math.round(p.px) }));
}

// how much the auto-fit (js/ui.js fitItem) shrank this question, 1 = not at all
export function zoomOf(panel = document.querySelector('.play-panel')) {
  const el = panel?.querySelector('[data-fit]');
  return el ? Number(el.dataset.fit) : 1;
}

export async function audit({ levels, settle = 700, progress } = {}) {
  const index = await fetch('levels/index.json').then(r => r.json());
  const ids = levels || index.map(l => l.id);
  const problems = [];
  const zoomed = [];
  let count = 0;
  for (const id of ids) {
    const meta = index.find(l => l.id === id);
    const level = await fetch(meta?.path || `levels/${id}/level.json`).then(r => r.json());
    for (const st of level.stages) {
      if (progress) progress(`${id}/${st.id}`);
      window.__play = null;
      location.hash = `#/play/${id}/${st.id}/${Math.random().toString(36).slice(2, 6)}`;
      const play = await waitFor(() => window.__play);
      if (!play) { problems.push({ key: `${id}/${st.id}`, type: '-', what: 'stage did not open', px: 0 }); continue; }
      // play.items may be shuffled; each keeps its stable _key (level/stage/index)
      for (let k = 0; k < play.items.length; k++) {
        const it = play.items[k];
        play.show(k);
        await sleep(settle);
        play.stopSpeaking();
        count++;
        const type = it.type + (it.mode ? ':' + it.mode : '');
        for (const p of measure()) problems.push({ key: it._key, type, ...p });
        const z = zoomOf();
        if (z < 1) zoomed.push({ key: it._key, type, z });
      }
    }
  }
  window.__play?.stopSpeaking();
  zoomed.sort((a, b) => a.z - b.z);
  const text = `${count} questions at ${innerWidth}×${innerHeight}, ${problems.length} problems, ${zoomed.length} shrunk to fit\n` +
    problems.map(p => `${p.key} [${p.type}] ${p.what} (${p.px}px)`).join('\n') +
    (zoomed.length ? '\nshrunk: ' + zoomed.map(z => `${z.key} ${z.z}`).join(', ') : '');
  return { count, problems, zoomed, text };
}
