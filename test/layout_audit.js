// Layout audit: opens every question of every adventure in the real play screen and reports anything that
// does not fit (cut off at a side, hidden behind a scrollbar, text spilling out of its box).
// Local test aid, not part of the app. In the browser at the iPad's size (1194×834), on localhost:
//   const a = await import('/test/layout_audit.js'); const r = await a.audit();          // every adventure
//   await a.audit({ levels: ['math-u4'] })                                                  // one adventure
//   await a.audit({ battle: true })          // in the lower panel of a boss fight, only the types that battles use
// Dictation questions are also measured after the first key (the second set of keys) and at the tones.
// All adventures take about 15 minutes in one tab: split the levels over a few tabs.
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
  // two things to tap lying on top of each other
  const taps = [...body.querySelectorAll('button')].filter(b => { const cs = getComputedStyle(b); return cs.visibility !== 'hidden' && cs.pointerEvents !== 'none' && b.getBoundingClientRect().width > 2; });
  overlap: for (let i = 0; i < taps.length; i++) for (let j = i + 1; j < taps.length; j++) {
    if (taps[i].contains(taps[j]) || taps[j].contains(taps[i])) continue;
    const a = taps[i].getBoundingClientRect(), b = taps[j].getBoundingClientRect();
    const px = Math.min(Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    if (px > 4) { out.push({ what: `overlap: ${name(taps[i])} and ${name(taps[j])}`, px }); break overlap; }
  }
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

// the later screens of a question that changes while he answers
async function* phases(it) {
  yield '';
  if (it.type !== 'dictation') return;
  const press = async el => { el?.click(); await sleep(300); };
  await press(document.querySelector('.letter-key'));
  yield ' (second keys)';
  await press([...document.querySelectorAll('.letter-key')].find(k => k.textContent === 'a'));
  await press(document.querySelector('.step-go'));
  yield ' (tones)';
}

export async function audit({ levels, settle = 700, progress, battle = false } = {}) {
  const types = battle ? (await import('/js/battle.js')).QUIZ : null;
  document.getElementById('audit-panel')?.remove();
  if (battle) document.head.append(Object.assign(document.createElement('style'), { id: 'audit-panel', textContent: '.play-panel { max-height: 508px; }' }));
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
        if (types && !types.has(it.type)) continue;
        play.show(k);
        await sleep(settle);
        play.stopSpeaking();
        count++;
        const type = it.type + (it.mode ? ':' + it.mode : '');
        for await (const at of phases(it)) {
          let found = measure();
          if (found.length) {          // a background tab draws hardly any frames, and scenes fit their pictures on a frame: wait for two
            await Promise.race([new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), sleep(6000)]);
            await sleep(300);
            found = measure();
          }
          for (const p of found) problems.push({ key: it._key + at, type, ...p });
        }
        const z = zoomOf();
        if (z < 1) zoomed.push({ key: it._key, type, z });
      }
    }
  }
  window.__play?.stopSpeaking();
  document.getElementById('audit-panel')?.remove();
  zoomed.sort((a, b) => a.z - b.z);
  const text = `${count} questions at ${innerWidth}×${innerHeight}, ${problems.length} problems, ${zoomed.length} shrunk to fit\n` +
    problems.map(p => `${p.key} [${p.type}] ${p.what} (${p.px}px)`).join('\n') +
    (zoomed.length ? '\nshrunk: ' + zoomed.map(z => `${z.key} ${z.z}`).join(', ') : '');
  return { count, problems, zoomed, text };
}
