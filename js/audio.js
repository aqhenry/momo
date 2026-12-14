// Speech: pre-recorded clips (audio/manifest.json, made by tools/tts_build.py) played through Web Audio,
// falling back to the iPad's built-in voice for any line that has no clip. Plus small synthesized sound effects.
import { PRAISE, RETRY } from './phrases.js';

let voice = null;

function pickVoice() {
  const voices = speechSynthesis.getVoices().filter(v => /zh[-_]CN/i.test(v.lang));
  voice = voices.find(v => /Tingting|婷婷/.test(v.name))
    || voices.find(v => v.localService)
    || voices[0] || null;
}
if ('speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

let manifest = {};
// "♪è" lines: clear, textbook-shaped single syllables (tools/tone_build.py), for levels with toneSounds
let tones = {};
export const audioReady = Promise.all([
  fetch('audio/manifest.json').then(r => (r.ok ? r.json() : {})).then(m => { manifest = m; }),
  fetch('audio/tones.json').then(r => (r.ok ? r.json() : {})).then(m => { tones = m; }),
]).catch(() => {});

const buffers = new Map();   // clip id -> Promise<AudioBuffer|null>
const profiles = new Map();
async function voiceProfile(profile) {
  if (!profile) return null;
  if (!profiles.has(profile)) {
    profiles.set(profile, fetch(`audio/profiles/${encodeURIComponent(profile)}.json`)
      .then(r => { if (!r.ok) throw new Error('Missing voice profile'); return r.json(); })
      .catch(() => { profiles.delete(profile); return null; }));
  }
  return profiles.get(profile);
}

function clip(text, overrides) {
  const id = text.startsWith('♪') ? tones[text] : overrides?.[text] || manifest[text];
  if (!id) return null;
  if (!buffers.has(id)) {
    buffers.set(id, fetch(`audio/${id}.m4a`)
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then(data => new Promise((ok, fail) => ac().decodeAudioData(data, ok, fail)))
      .catch(() => { buffers.delete(id); return null; }));   // retry next time
  }
  return buffers.get(id);
}

// line -> clip id map of a voice profile ({} if none)
export async function voiceMap(profile) { return (await voiceProfile(profile)) || {}; }

// Clip ids for these lines (to download ahead of time, see warmCache).
export async function clipIds(texts, profile) {
  await audioReady;
  const overrides = await voiceProfile(profile);
  return texts.flat(4).filter(Boolean).map(t => (t.startsWith('♪') ? tones[t] : overrides?.[t] || manifest[t])).filter(Boolean);
}

// Quietly download clips that are not on the device yet, `first` ones (the newest adventures) before the rest,
// so they play without waiting and work offline. Clips already in the service worker's permanent cache are
// skipped without touching the network. One at a time, so it never competes with play for long.
let warming = null;
export function warmCache(first = []) {
  warming = (warming || Promise.resolve()).then(async () => {
    if (!('caches' in self)) return;
    await audioReady;
    const cache = await caches.open('momo-audio');
    const catalog = await fetch('levels/index.json').then(r => r.json()).catch(() => []);
    const maps = await Promise.all([...new Set(catalog.map(m => m.audioProfile).filter(Boolean))].map(voiceProfile));
    const all = [...first, ...maps.filter(Boolean).flatMap(m => Object.values(m)), ...Object.values(manifest), ...Object.values(tones)];
    for (const id of new Set(all)) {
      const href = new URL(`audio/${id}.m4a`, location.href).href;
      if (await cache.match(href)) continue;
      try { await fetch(href); } catch (e) { return; }     // offline: try again next time
    }
  }).catch(() => {});
  return warming;
}

// Start fetching/decoding clips ahead of time (e.g. everything an item may say).
export async function preload(texts, { profile } = {}) {
  await audioReady;
  const overrides = await voiceProfile(profile);
  for (const t of texts.flat(4)) if (t) clip(t, overrides);
}

let current = null;   // { stop() } for whatever is speaking now
let token = 0;

// Longest a clip may play for its text: a voice model once appended an invented story to a short hint.
// The builders reject such clips; this keeps a bad one from ever playing on.
function maxSeconds(text) {
  const units = (text.match(/[\u4e00-\u9fff]/g) || []).length + (text.match(/[A-Za-zāáǎàōóǒòēéěèīíǐìūúǔùǖǘǚǜü']+/g) || []).length;
  return 3 + 0.7 * units;
}

async function playBuffer(buf, limit = Infinity) {
  const c = ac();
  if (!c) return;
  // after an interruption the context only comes back on a tap; until then skip the clip
  // instead of waiting for an 'ended' event that would never fire
  if (c.state !== 'running') {
    c.resume().catch(() => {});
    await new Promise(r => setTimeout(r, 300));
    if (c.state !== 'running') return;
  }
  return new Promise(resolve => {
    const src = c.createBufferSource();
    src.buffer = buf;
    src.connect(c.destination);
    // safety net: the clock freezes if the audio gets interrupted mid-clip
    const timer = setTimeout(resolve, Math.min(buf.duration, limit) * 1000 + 1500);
    const cut = buf.duration > limit ? setTimeout(() => { try { src.stop(); } catch (e) {} }, limit * 1000) : null;
    const done = () => { clearTimeout(timer); clearTimeout(cut); resolve(); };
    src.onended = done;
    current = { stop: () => { try { src.stop(); } catch (e) {} done(); } };
    src.start();
    // iOS can leave a context 'running' after the app was in the background while its clock stands still and
    // nothing is heard: notice it, end this clip, and have the next tap build a fresh context
    const t0 = c.currentTime;
    setTimeout(() => { if (c === ctx && c.currentTime === t0) { needFresh = true; done(); } }, 500);
  });
}

function sayBuiltIn(text, rate = 0.85) {
  if (!('speechSynthesis' in window)) return Promise.resolve();
  return new Promise(resolve => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN';
    if (voice) u.voice = voice;
    u.rate = rate;
    u.pitch = 1.1;
    // iOS sometimes drops the end event
    const timer = setTimeout(resolve, 600 + text.length * 380);
    u.onend = u.onerror = () => { clearTimeout(timer); resolve(); };
    current = { stop: () => { speechSynthesis.cancel(); resolve(); } };
    speechSynthesis.speak(u);
  });
}

// speak('一句话') or speak(['太棒了！', '讲解…']). Resolves when finished or interrupted.
// `fallback` is what the built-in voice says if there is no clip (e.g. a character instead of its pinyin).
// Lines may be nested arrays (an item's say can be ['中文说明', 'An English sentence.']): each entry is its own clip,
// so English sentences can be voiced by the English voice of the profile (see tools/tts_profile.py).
export function speak(text, options) {
  const run = speakNow(text, options);
  busy = run;
  run.finally(() => { if (busy === run) busy = null; });
  return run;
}
let busy = null;
// resolves when nothing is being said (an item that runs its own listen-then-speak flow waits for the question's intro)
export async function whenQuiet() { while (busy) await busy; }

async function speakNow(text, { fallback, profile } = {}) {
  stopSpeaking();
  const mine = ++token;
  await audioReady;
  const overrides = await voiceProfile(profile);
  if (mine !== token) return;
  const parts = [text].flat(4).filter(Boolean);
  parts.forEach(part => clip(part, overrides));
  for (const part of parts) {
    if (mine !== token) return;
    const buf = await clip(part, overrides);
    if (mine !== token) return;
    if (part.startsWith('♪') && part !== parts[0]) await new Promise(r => setTimeout(r, 300));   // let the syllable stand apart
    if (mine !== token) return;
    if (buf) await playBuffer(buf, maxSeconds(part));
    else await sayBuiltIn(parts.length === 1 && fallback ? fallback : part.replace(/^♪/, ''));
  }
}

// The decoded clip of a line (for measuring the model sentence a child repeats), or null.
export async function clipBuffer(text, { profile } = {}) {
  await audioReady;
  return clip(text, await voiceProfile(profile));
}

// Play a line slower without lowering the voice (跟读 🐢): a media element with preservesPitch, fed from the
// clip's bytes (a blob URL, so the service worker's cache is used and no range requests are needed).
export async function speakSlow(text, { profile, rate = 0.72 } = {}) {
  stopSpeaking();
  const mine = ++token;
  await audioReady;
  const id = (await voiceProfile(profile))?.[text] || manifest[text];
  if (!id) return speak(text, { profile });
  let data;
  try { data = await fetch(`audio/${id}.m4a`).then(r => (r.ok ? r.blob() : Promise.reject())); } catch (e) { return speak(text, { profile }); }
  if (mine !== token) return;
  const url = URL.createObjectURL(data);
  const el = new Audio(url);
  el.preservesPitch = el.webkitPreservesPitch = el.mozPreservesPitch = true;
  el.playbackRate = rate;
  await new Promise(resolve => {
    const done = () => { clearTimeout(timer); el.pause(); URL.revokeObjectURL(url); resolve(); };
    const timer = setTimeout(done, (maxSeconds(text) / rate) * 1000 + 1500);
    el.onended = el.onerror = done;
    current = { stop: done };
    el.play().catch(done);
  });
}

// Play an already decoded buffer (a child's own recording) like a spoken line: it stops whatever is speaking.
export async function playAudioBuffer(buf, limit = 30) {
  stopSpeaking();
  ++token;
  if (buf) await playBuffer(buf, limit);
}
export function decodeAudio(bytes) {
  const c = ac();
  return new Promise((ok, fail) => c.decodeAudioData(bytes.slice(0), ok, fail));
}
export const audioContext = () => ac();

// While the microphone records, iOS needs the play-and-record session; every tap would otherwise switch it back.
let recordHold = false;
export function holdRecordSession(on) {
  recordHold = on;
  try { if (navigator.audioSession) navigator.audioSession.type = on ? 'play-and-record' : 'playback'; } catch (e) {}
}

export function stopSpeaking() {
  token++;
  current?.stop();
  current = null;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

let ctx = null;
let needFresh = false;   // the app was in the background (or the clock stalled): replace the context on the next tap
let ranBefore = false;   // the context has played at least once, so a non-running state means an interruption
function ac() {
  if (!ctx || ctx.state === 'closed') {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const c = (ctx = new AC());
    // if audio stops mid-sentence (a call, Siri, another app), end the sentence so the game doesn't wait on it
    c.onstatechange = () => {
      if (c.state === 'running') ranBefore = true;
      else if (c === ctx) current?.stop();
    };
  }
  // 'suspended' or iOS's 'interrupted' (after a phone call / other app's audio)
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}

// iOS only lets audio start, or restart after an interruption, inside a tap. So every tap checks:
// resume the context, and if iOS refuses to bring it back, replace it with a fresh one
// (decoded clips are plain AudioBuffers and work in the new context too).
let primedSpeech = false;
export function unlockAudio(e) {
  // play through the silent switch, like a game would
  if (navigator.audioSession && !recordHold && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';
  // only touchend / click may start audio on iOS: build the fresh context there and unlock it with a silent sound
  if (needFresh && ctx && (!e || e.type === 'touchend' || e.type === 'click')) {
    needFresh = false;
    const old = ctx;
    ctx = null;
    current?.stop();
    old.close().catch(() => {});
    const c = ac();
    if (c) {
      try {
        const s = c.createBufferSource();
        s.buffer = c.createBuffer(1, 1, 22050);
        s.connect(c.destination);
        s.start();
      } catch (err) {}
    }
  }
  const c = ac();
  if (c && c.state !== 'running' && ranBefore) {
    const stale = c;
    setTimeout(() => {
      if (stale === ctx && stale.state !== 'running') {
        stale.close().catch(() => {});
        ctx = null;
        ac();
      }
    }, 400);
  }
  if ('speechSynthesis' in window) {
    speechSynthesis.resume();
    if (!primedSpeech) {
      primedSpeech = true;
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      speechSynthesis.speak(u);
    }
  }
}
// touchend / click count as a user gesture on iOS (pointerdown from a finger does not)
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click']) {
  document.addEventListener(ev, unlockAudio, { capture: true, passive: true });
}
// coming back from a call or another app: try straight away (works on some iOS versions; otherwise the next tap does it)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (ctx) needFresh = true; }
  else if (ctx) ac();
});
addEventListener('pagehide', () => { if (ctx) needFresh = true; });
addEventListener('pageshow', () => { if (ctx) ac(); });

function tone(freq, start, dur, type = 'square', gain = 0.08) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t = c.currentTime + start;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  right() { tone(660, 0, 0.12); tone(880, 0.1, 0.12); tone(1320, 0.2, 0.25); },
  wrong() { tone(220, 0, 0.18, 'sawtooth', 0.05); tone(180, 0.15, 0.25, 'sawtooth', 0.05); },
  tap() { tone(520, 0, 0.05, 'square', 0.04); },
  place() { tone(140, 0, 0.08, 'triangle', 0.15); tone(90, 0.03, 0.1, 'triangle', 0.12); },
  dig() { tone(110, 0, 0.06, 'sawtooth', 0.06); tone(80, 0.05, 0.08, 'sawtooth', 0.05); },
  // growth mode's wrong answer: a soft stone crack instead of the buzzer
  crack() { tone(330, 0, 0.03, 'square', 0.035); tone(190, 0.03, 0.07, 'triangle', 0.09); tone(120, 0.07, 0.08, 'triangle', 0.06); },
  // a cracked block turning gold
  mend() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.07, 0.18, 'triangle', 0.07)); },
  // your turn to speak (跟读): a soft rising two-note chime
  turn() { tone(587, 0, 0.1, 'triangle', 0.08); tone(880, 0.1, 0.16, 'triangle', 0.08); },
  // a listening check answered right: a small bell, no speech, so the story keeps flowing
  ding() { tone(1046, 0, 0.12, 'triangle', 0.07); tone(1568, 0.08, 0.2, 'triangle', 0.05); },
  chest() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.2, 'square', 0.06)); },
};

export const praise = subject => {
  const choices = subject === 'math' ? PRAISE.filter(t => t !== '你是拼音小矿工！') : PRAISE;
  return choices[Math.floor(Math.random() * choices.length)];
};
export const retry = () => RETRY[Math.floor(Math.random() * RETRY.length)];
