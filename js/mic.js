// The microphone for 跟读 (shadow reading): record one short take, measure it, and keep it on this iPad so a
// parent can listen later (IndexedDB, 14 days; nothing is ever uploaded).
//
// The check is deliberately lenient and only drives encouragement, never a wrong answer. From the loudness of the
// take (one RMS value per 30 ms) it estimates: did he speak at all, for how long, how many syllable beats, and how
// close the loudness contour is to the model sentence (dynamic time warping, so a slower or faster child still
// matches). Children's speech, a Chinese accent and a noisy room all make finer judgements (words, pronunciation)
// unreliable, so the app doesn't try them.
import { audioContext, holdRecordSession, decodeAudio } from './audio.js';

export const FRAME = 0.03;   // seconds per loudness value

export const micAvailable = () => !!window.__fakeMic
  || !!(window.isSecureContext && navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
let denied = false;
export const micDenied = () => denied;

function pickMime() {
  for (const m of ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm']) if (window.MediaRecorder?.isTypeSupported?.(m)) return m;
  return '';
}
const percentile = (arr, p) => { const a = [...arr].sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * p))] || 0; };

// ---------- input gain ----------
// The iPad's microphones sit at its edges, so a child speaking softly towards the screen arrives quietly (louder
// speech was judged fine, soft speech was "not heard" or told to speak up). Every take is therefore measured after
// a software gain: at least ×4 (+12 dB), raised automatically, up to ×16, while his voice keeps arriving quietly
// on this iPad. A loud take never takes it below ×4, so soft speech keeps working. All levels below (the meter,
// the minimum level, "speak up") are in gained units; the thresholds relative to the room noise are unaffected.
// The recording itself is kept as captured; louder() evens out its volume when it is played back.
const GAIN_MIN = 4, GAIN_MAX = 16, TARGET = 0.15;   // TARGET: his usual speaking level after the gain
export function micGain() {
  const g = parseFloat(localStorage.getItem('momo.micGain'));
  return g >= GAIN_MIN && g <= GAIN_MAX ? g : GAIN_MIN;
}
function adaptGain(env, g) {
  const f = features(env);
  if (!f.heard || !f.level) return;
  const want = (TARGET / f.level) * g;                 // the gain that would have put this take at TARGET
  const next = Math.exp(0.7 * Math.log(g) + 0.3 * Math.log(want));   // move a third of the way (in dB)
  try { localStorage.setItem('momo.micGain', Math.min(GAIN_MAX, Math.max(GAIN_MIN, next)).toFixed(2)); } catch (e) {}
}

// His own voice played back at a comfortable level: the take scaled so its loud parts (99.5th percentile) reach
// 0.45, about as loud as the teacher's clips (at most ×12), with a soft limit on the few peaks above 0.9.
export function louder(buf) {
  const c = audioContext();
  if (!c || !buf) return buf;
  const data = buf.getChannelData(0), step = Math.max(1, Math.floor(data.length / 60000)), sample = [];
  for (let k = 0; k < data.length; k += step) sample.push(Math.abs(data[k]));
  const top = percentile(sample, 0.995);                // ignores a single click
  const g = top > 0 ? Math.min(12, 0.45 / top) : 1;
  if (g < 1.25) return buf;
  const out = c.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const src = buf.getChannelData(ch), dst = out.getChannelData(ch);
    for (let k = 0; k < src.length; k++) {
      const y = src[k] * g, a = Math.abs(y);
      dst[k] = a <= 0.9 ? y : Math.sign(y) * (0.9 + 0.1 * Math.tanh((a - 0.9) / 0.1));
    }
  }
  return out;
}

// Record until he has spoken and then paused, or nothing was heard for `maxWait` seconds.
// expect: how long the model sentence takes (s). onLevel(0..1, voiced) drives the meter while recording.
export async function record({ expect = 2, maxWait = 5, onLevel, onStart } = {}) {
  holdRecordSession(true);
  let stream;
  try {
    stream = window.__fakeMic ? await window.__fakeMic()
      : await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true, channelCount: 1 } });
  } catch (e) {
    holdRecordSession(false);
    if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') denied = true;
    return { error: e?.name || 'mic' };
  }
  denied = false;
  try { localStorage.setItem('momo.mic', '1'); } catch (e) {}
  const c = audioContext();
  const src = c.createMediaStreamSource(stream);
  const an = c.createAnalyser();
  an.fftSize = 2048;
  src.connect(an);
  const buf = new Float32Array(an.fftSize);
  const gain = micGain();
  const mime = pickMime();
  let rec = null;
  const chunks = [];
  try {
    rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    rec.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
    rec.start();
  } catch (e) { rec = null; }
  const stopped = rec ? new Promise(r => { rec.onstop = r; }) : Promise.resolve();
  onStart?.();

  const env = [];
  let started = -1, lastVoice = -1, run = 0;
  const maxFrames = Math.round((expect * 2.2 + 3) / FRAME), waitFrames = Math.round((maxWait + 0.3) / FRAME);
  await new Promise(resolve => {
    const t = setInterval(() => {
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let k = 0; k < buf.length; k++) sum += buf[k] * buf[k];
      const rms = Math.sqrt(sum / buf.length) * gain;
      env.push(rms);
      const k = env.length;
      // the quietest part so far is the room; speech is clearly louder than that
      const th = Math.max(percentile(env, 0.15) * 3.2, 0.01);
      const voiced = k > 4 && rms > th;
      onLevel?.(Math.min(1, Math.sqrt(rms / 0.2)), voiced);
      run = voiced ? run + 1 : 0;
      if (run >= 3 && started < 0) started = k - 3;
      if (voiced) lastVoice = k;
      const silence = lastVoice < 0 ? 0 : (k - lastVoice) * FRAME;
      const spoke = started < 0 ? 0 : (lastVoice - started) * FRAME;
      // children pause inside long sentences: wait longer until most of the sentence's length has been spoken
      const end = started >= 0 ? silence > (spoke >= expect * 0.5 ? 0.9 : 1.6) : k > waitFrames;
      if (end || k > maxFrames) { clearInterval(t); resolve(); }
    }, FRAME * 1000);
  });
  try { rec?.stop(); } catch (e) {}
  await Promise.race([stopped, new Promise(r => setTimeout(r, 1500))]);
  stream.getTracks().forEach(tr => tr.stop());
  src.disconnect();
  holdRecordSession(false);
  const type = rec?.mimeType || mime || 'audio/mp4';
  const blob = chunks.length ? new Blob(chunks, { type }) : null;
  const out = Float32Array.from(env);
  if (started >= 0) adaptGain(out, gain);
  return { blob, type, env: out, heard: started >= 0, gain };
}

// Loudness per frame of a decoded clip (the model sentence).
export function envelope(buffer) {
  const data = buffer.getChannelData(0), n = Math.round(buffer.sampleRate * FRAME);
  const out = new Float32Array(Math.floor(data.length / n));
  for (let f = 0; f < out.length; f++) {
    let sum = 0;
    for (let k = f * n; k < (f + 1) * n; k++) sum += data[k] * data[k];
    out[f] = Math.sqrt(sum / n);
  }
  return out;
}

// Speech length, syllable beats and the loudness contour of a take (or of a model clip).
// A take has room noise before and after the voice, so its quietest frames are the floor; a model clip is clean
// and nearly all speech (`clean`), so only a fraction of its peak separates speech from the gaps.
export function features(env, { minLevel = 0.01, clean = false } = {}) {
  const peak = Math.max(0, ...env);
  const th = clean ? Math.max(peak * 0.05, minLevel) : Math.max(percentile(env, 0.15) * 3.2, peak * 0.06, minLevel);
  const voiced = Array.from(env, v => v > th);
  const first = voiced.indexOf(true), last = voiced.lastIndexOf(true);
  if (first < 0 || last - first < 3) return { heard: false, speech: 0, beats: 0, contour: [], peak, floor: percentile(env, 0.15) };
  const speech = voiced.filter(Boolean).length * FRAME;
  const level = percentile(Array.from(env).filter((_, k) => voiced[k]), 0.8);   // his speaking level
  // beats: peaks of the smoothed loudness (dB) that rise clearly above the dip before them
  const db = Array.from(env, v => 20 * Math.log10(Math.max(v, 1e-5)));
  const sm = db.map((_, k) => (db[Math.max(0, k - 1)] + db[k] + db[Math.min(db.length - 1, k + 1)]) / 3);
  const thDb = 20 * Math.log10(th);
  let beats = 0, lastPeak = -10, dip = Infinity;
  for (let k = Math.max(1, first); k <= Math.min(sm.length - 2, last); k++) {
    dip = Math.min(dip, sm[k]);
    if (sm[k] > thDb + 3 && sm[k] >= sm[k - 1] && sm[k] > sm[k + 1] && k - lastPeak >= 4 && sm[k] - dip >= 3) {
      beats++; lastPeak = k; dip = Infinity;
    }
  }
  // contour: loudness over the spoken part, 40 points, zero mean and unit spread
  const part = sm.slice(first, last + 1), N = 40;
  const res = Array.from({ length: N }, (_, i) => part[Math.min(part.length - 1, Math.floor((i * part.length) / N))]);
  const mean = res.reduce((a, b) => a + b, 0) / N;
  const sd = Math.sqrt(res.reduce((a, b) => a + (b - mean) ** 2, 0) / N) || 1;
  return { heard: true, speech, beats, contour: res.map(v => (v - mean) / sd), peak, level, floor: percentile(env, 0.15) };
}

// Dynamic time warping distance per step between two contours (a band keeps it from matching anything to anything).
function dtw(a, b) {
  const n = a.length, m = b.length, band = Math.ceil(Math.max(n, m) * 0.25);
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity));
  D[0][0] = 0;
  for (let i = 1; i <= n; i++) {
    for (let j = Math.max(1, i - band); j <= Math.min(m, i + band); j++) {
      D[i][j] = Math.abs(a[i - 1] - b[j - 1]) + Math.min(D[i - 1][j], D[i][j - 1], D[i - 1][j - 1]);
    }
  }
  return D[n][m] / (n + m);
}

// Rough English syllable count: vowel groups per word, a silent final e removed.
export function syllables(text) {
  return text.toLowerCase().split(/[^a-z']+/).filter(Boolean).reduce((sum, w) => {
    let k = (w.match(/[aeiouy]+/g) || []).length;
    if (w.length > 2 && /[^aeiouy]e$/.test(w) && !/[^aeiouy]le$/.test(w)) k--;
    return sum + Math.max(1, k);
  }, 0);
}

// How the take compares with the model, as encouragement: tier 0 = nothing heard, 1 = spoke, 2 = good, 3 = complete.
export function judge(take, model, text) {
  if (!take.heard) return { tier: 0, score: 0 };
  // beats are compared with the model measured the same way (fluent speech merges syllables); else ~60% of syllables
  const want = model.beats >= 2 ? model.beats : Math.max(1, syllables(text) * 0.6);
  const complete = Math.min(1, take.beats / (want * 0.8));
  // a child may speak much slower than the model: only a clearly shorter take counts as incomplete
  const ratio = model.speech ? take.speech / model.speech : 1;
  const length = ratio < 0.75 ? ratio / 0.75 : ratio > 2.6 ? Math.max(0, 1 - (ratio - 2.6) / 1.6) : 1;
  // a child's voice never has the model's contour: same sentence ≈ 0.04-0.15 for the voice itself, other material
  // ≈ 0.25-0.33, so this only nudges the score (measured with the recorded clips, see CLAUDE.md)
  const rhythm = model.contour?.length && take.contour.length ? Math.max(0, Math.min(1, 1 - (dtw(take.contour, model.contour) - 0.15) / 0.35)) : 0.6;
  const score = 0.45 * complete + 0.35 * length + 0.2 * rhythm;
  const quiet = take.peak < 0.05 || take.peak < take.floor * 8;
  const tier = score >= 0.75 ? 3 : score >= 0.5 ? 2 : 1;
  return { tier, score: Math.round(score * 100) / 100, complete, length, rhythm, quiet, short: complete < 0.6 || ratio < 0.6 };
}

// ---------- takes kept for the parent (IndexedDB) ----------
const KEEP_DAYS = 14;
let dbp = null;
function db() {
  return (dbp ||= new Promise((ok, fail) => {
    const r = indexedDB.open('momo-voice', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('takes', { keyPath: 'id', autoIncrement: true });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => { dbp = null; fail(r.error); };
  }));
}
const tx = async (mode, fn) => {
  const d = await db();
  return new Promise((ok, fail) => {
    const t = d.transaction('takes', mode), st = t.objectStore('takes');
    const out = fn(st);
    t.oncomplete = () => ok(out?.result ?? out);
    t.onerror = () => fail(t.error);
  });
};

// Bytes are stored, not the Blob (older Safari could not keep Blobs in IndexedDB).
export async function saveTake(take, blob) {
  try {
    const data = blob ? await blob.arrayBuffer() : null;
    await tx('readwrite', st => st.add({ at: Date.now(), ...take, data, type: blob?.type || '' }));
    await pruneTakes();
  } catch (e) { console.warn('take not saved', e); }
}

export async function listTakes() {
  try { return (await tx('readonly', st => st.getAll())).sort((a, b) => b.at - a.at); } catch (e) { return []; }
}

export async function pruneTakes() {
  const cut = Date.now() - KEEP_DAYS * 864e5;
  const old = (await listTakes()).filter(t => t.at < cut);
  if (old.length) await tx('readwrite', st => old.forEach(t => st.delete(t.id)));
}

export async function takeBuffer(take) {
  return take?.data ? decodeAudio(take.data) : null;
}
