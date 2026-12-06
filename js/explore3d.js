// Explore mode (#/explore): walk around in first person. The world is his own 64x64 build island
// (store.state.world3d, read only here) in the middle of a larger generated island: hills, lakes,
// beaches, a snowy mountain, trees. Left thumb = joystick, right thumb = look around, jump button
// (walking into a one-block step jumps by itself), fly button. Nothing can be built or dug here.
import * as THREE from '../vendor/three/three.module.min.js';
import { HALF, key, tex, materials, cubeGeometry } from './build3d.js';
import { h } from './ui.js';
import { spriteEl } from './sprites.js';
import { sfx } from './audio.js';
import { store } from './store.js';

const R = 112;              // world columns are x, z in [-R, R)
const BOTTOM = -6;          // lowest drawn block
const SEA = 0.82;           // water surface (the build plot's grass top is y = 1)
const EYE = 1.55, BODY = 1.7, HW = 0.3;
const GRAVITY = 28, JUMP_V = 8.6, WALK = 4.6, SWIM = 2.6, FLY = 10;
const SEED = 20261205;

// Day and night: one whole day takes DAY_SECONDS of playing (not the clock on the wall). 0 = sunrise;
// the sun is up for DAYLIGHT of the cycle, then the moon and stars. Nights are dim, never black.
const DAY_SECONDS = 600, DAYLIGHT = 0.65;
const SKY = { day: new THREE.Color(0x8fc3ff), dusk: new THREE.Color(0xf29a62), night: new THREE.Color(0x0d1636) };
// sun height -1..1 for a time of day
const sunAngle = t => (t < DAYLIGHT ? (t / DAYLIGHT) * Math.PI : Math.PI + ((t - DAYLIGHT) / (1 - DAYLIGHT)) * Math.PI);

// ---------- deterministic noise ----------
function hash(x, z, s = SEED) {
  let n = (x * 374761393 + z * 668265263 + s * 2246822519) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
const fade = t => t * t * (3 - 2 * t);
function vnoise(x, z, s) {
  const x0 = Math.floor(x), z0 = Math.floor(z), fx = fade(x - x0), fz = fade(z - z0);
  const a = hash(x0, z0, s), b = hash(x0 + 1, z0, s), c = hash(x0, z0 + 1, s), d = hash(x0 + 1, z0 + 1, s);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}
function fbm(x, z, s, oct = 4) {
  let v = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { v += amp * vnoise(x * f, z * f, s + i * 101); amp *= 0.5; f *= 2; }
  return v / (1 - Math.pow(0.5, oct));
}
const smooth = (a, b, t) => fade(Math.min(1, Math.max(0, (t - a) / (b - a))));

// ---------- terrain ----------
function generate() {
  const N = R * 2;
  const H = new Int8Array(N * N);
  const T = new Array(N * N);
  const idx = (x, z) => (x + R) * N + (z + R);
  for (let x = -R; x < R; x++) for (let z = -R; z < R; z++) {
    // distance outside the build plot: the land is flat near it and rises into hills further out
    const dx = Math.max(0, Math.abs(x + 0.5) - HALF), dz = Math.max(0, Math.abs(z + 0.5) - HALF);
    const near = smooth(2, 18, Math.hypot(dx, dz));
    const edge = smooth(0.8, 0.97, Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) / R);
    const base = (fbm(x / 46, z / 46, 1) - 0.42) * 20;
    const peak = Math.pow(smooth(0.55, 0.95, fbm(x / 70, z / 70, 7, 3)), 1.4) * 26;
    let y = Math.round(near * (base + peak) * (1 - edge) - edge * 4);
    y = Math.max(-4, Math.min(30, y));
    if (!near) y = 0;
    H[idx(x, z)] = y;
  }
  for (let x = -R; x < R; x++) for (let z = -R; z < R; z++) {
    const y = H[idx(x, z)];
    let t = 'grass';
    if (y < 0) t = hash(x, z, 3) < 0.15 ? 'gravel' : hash(x, z, 4) < 0.06 ? 'clay' : 'sand';
    else if (y <= 1) {
      // beach where water is close
      let wet = false;
      for (let a = -2; a <= 2 && !wet; a++) for (let b = -2; b <= 2; b++) {
        const xx = x + a, zz = z + b;
        if (xx < -R || zz < -R || xx >= R || zz >= R || H[idx(xx, zz)] < 0) { wet = true; break; }
      }
      if (wet) t = 'sand';
    } else if (y >= 17 + hash(x, z, 5) * 2) t = 'snow';
    else if (y >= 11 + hash(x, z, 6) * 3) t = 'stone';
    T[idx(x, z)] = t;
  }
  const height = (x, z) => (x < -R || z < -R || x >= R || z >= R ? BOTTOM : H[idx(x, z)]);
  const top = (x, z) => T[idx(x, z)];

  // trees, rocks and pumpkins outside the plot (voxels like his own blocks, solid to walk on)
  const deco = new Map();
  const put = (x, y, z, t) => { const k = key(x, y, z); if (!deco.has(k)) deco.set(k, t); };
  const trees = [];
  for (let x = -R + 3; x < R - 3; x++) for (let z = -R + 3; z < R - 3; z++) {
    if (Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) < HALF + 4) continue;
    const y = height(x, z), t = top(x, z), r = hash(x, z, 11);
    if (t === 'grass' && y >= 1) {
      const forest = fbm(x / 30, z / 30, 21, 2);
      if (r < 0.004 + Math.max(0, forest - 0.55) * 0.12 && !trees.some(([a, b]) => Math.abs(a - x) < 5 && Math.abs(b - z) < 5)) {
        trees.push([x, z]);
        const leaves = fbm(x / 60, z / 60, 31, 2) > 0.62 ? 'cherry_leaves' : 'leaves';
        const tall = 4 + (hash(x, z, 12) < 0.4 ? 1 : 0);
        for (let k = 1; k <= tall; k++) put(x, y + k, z, 'log');
        const ly = y + tall;
        for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -1; c <= 1; c++) {
          const d = Math.abs(a) + Math.abs(b);
          if ((c < 1 && d <= 3 && !(d === 3 && hash(x + a, z + b, 13 + c) < 0.5)) || (c === 1 && d <= 1)) put(x + a, ly + c, z + b, leaves);
        }
        put(x, ly + 1, z, leaves);
        continue;
      }
      if (r > 0.9985) put(x, y + 1, z, 'pumpkin');
      else if (r > 0.9975 && r <= 0.998) put(x, y + 1, z, 'moss_block');
    }
    if ((t === 'stone' || t === 'grass') && r > 0.4 && r < 0.4012) {
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) put(x + a, height(x + a, z + b) + 1, z + b, hash(x + a, z + b, 14) < 0.5 ? 'mossy_cobble' : 'cobble');
      put(x, y + 2, z, 'cobble');
    }
  }
  return { height, top, deco };
}

// one mesh per 56x56 chunk and (block, face): chunks behind him or past the fog are skipped by frustum culling
const CHUNK = 56;
const chunkOf = (x, z) => `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`;
function terrainMeshes(height, top) {
  const groups = {};
  let cx = 0, cz = 0;
  const quad = (type, face, pts, n) => {
    const g = groups[`${chunkOf(cx, cz)}:${type}:${face}`] ||= { type, face, pos: [], nor: [], uv: [], idx: [] };
    const base = g.pos.length / 3;
    for (const p of pts) g.pos.push(...p);
    for (let i = 0; i < 4; i++) g.nor.push(...n);
    g.uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    g.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const below = t => (t === 'grass' ? 'dirt' : t === 'snow' ? 'stone' : t);
  const sideType = (t, y, Y) => (y === Y ? t : y > Y - 3 ? below(t) : 'stone');
  for (let x = -R; x < R; x++) for (let z = -R; z < R; z++) {
    const Y = height(x, z), t = top(x, z), y1 = Y + 1;
    cx = x; cz = z;
    quad(t, 'top', [[x, y1, z + 1], [x + 1, y1, z + 1], [x + 1, y1, z], [x, y1, z]], [0, 1, 0]);
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = height(x + ax, z + az);
      for (let y = Math.max(n + 1, BOTTOM); y <= Y; y++) {
        const st = sideType(t, y, Y);
        if (ax === 1) quad(st, 'side', [[x + 1, y, z + 1], [x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1]], [1, 0, 0]);
        else if (ax === -1) quad(st, 'side', [[x, y, z], [x, y, z + 1], [x, y + 1, z + 1], [x, y + 1, z]], [-1, 0, 0]);
        else if (az === 1) quad(st, 'side', [[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], [0, 0, 1]);
        else quad(st, 'side', [[x + 1, y, z], [x, y, z], [x, y + 1, z], [x + 1, y + 1, z]], [0, 0, -1]);
      }
    }
  }
  return Object.values(groups).map(g => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
    geo.setIndex(g.idx);
    geo.computeBoundingSphere();
    return new THREE.Mesh(geo, materials(g.type)[g.face === 'top' ? 1 : 0]);
  });
}

function voxelMeshes(blocks) {
  const byType = {};
  for (const [k, t] of blocks) {
    const [x, , z] = k.split(',').map(Number);
    (byType[`${chunkOf(x, z)}:${t}`] ||= []).push(k);
  }
  const cube = cubeGeometry();
  const mtx = new THREE.Matrix4();
  return Object.entries(byType).map(([ct, keys]) => {
    const type = ct.split(':')[1];
    const mesh = new THREE.InstancedMesh(cube, materials(type), keys.length);
    keys.forEach((k, i) => {
      const [x, y, z] = k.split(',').map(Number);
      mesh.setMatrixAt(i, mtx.makeTranslation(x + 0.5, y + 0.5, z + 0.5));
    });
    mesh.computeBoundingSphere();
    return mesh;
  });
}

function waterTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d');
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = hash(x, y, 41);
    g.fillStyle = v < 0.15 ? '#5f9cf0' : v > 0.9 ? '#3a66c8' : '#4a7fe0';
    g.fillRect(x, y, 1, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function mountExplore(root, { world, onBack, onBuild }) {
  world ||= {};
  const { height, top, deco } = generate();
  const solidAt = (x, y, z) => {
    if (x < -R || z < -R || x >= R || z >= R) return true;      // invisible wall at the island's edge
    if (y <= height(x, z)) return true;
    const k = key(x, y, z);
    return !!(world[k] || deco.get(k));
  };

  // ---------- DOM ----------
  const stage = h('div.b3-stage');
  const stick = h('div.ex-stick', h('div.ex-knob'));
  const jumpBtn = h('button.mc-btn.ex-jump', { 'aria-label': '跳' }, h('span.ex-arrow', '▲'));
  const downBtn = h('button.mc-btn.ex-down', { 'aria-label': '下' }, h('span.ex-arrow', '▼'));
  const flyBtn = h('button.mc-btn.small.ex-fly', { onclick: () => setFly(!flying) }, spriteEl('orb'), '飞行');
  const sleepBtn = h('button.mc-btn.small.ex-sleep', { onclick: () => { sfx.tap(); sleeping = true; sleepBtn.classList.remove('show'); } }, '睡觉到天亮');
  root.append(h('div.screen.b3.ex',
    stage, stick,
    h('div.topbar.b3-top',
      h('div.tb-left', h('button.mc-btn.icon', { onclick: onBack }, spriteEl('back'))),
      h('div.tb-title', h('div.plate', spriteEl('map'), '探索世界')),
      h('div.tb-right',
        h('button.mc-btn.small', { onclick: () => { sfx.tap(); spawn(); } }, spriteEl('compass'), '回家'),
        onBuild ? h('button.mc-btn.small', { onclick: onBuild }, spriteEl('bricks'), '去建造') : null)),
    h('div.ex-right', sleepBtn, flyBtn, h('div.ex-ud', jumpBtn, downBtn)),
    h('div.ex-cross')));

  // ---------- scene ----------
  const renderer = new THREE.WebGLRenderer({ antialias: false });
  renderer.setPixelRatio(1);   // pixel-art blocks look the same at 1x and the GPU fills a quarter of the pixels
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stage.append(renderer.domElement);

  const scene = new THREE.Scene();
  const skyColor = SKY.day.clone(), deepColor = new THREE.Color(0x2c5aa8);
  scene.background = skyColor.clone();
  scene.fog = new THREE.Fog(skyColor.clone(), 55, 125);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6a5a48, 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(12, 30, 18);
  scene.add(sun);

  // sky things that travel with the camera: square sun and moon, stars
  const sky = new THREE.Group();
  const disc = (size, color, craters) => {
    const c = document.createElement('canvas');
    c.width = c.height = 8;
    const g = c.getContext('2d');
    g.fillStyle = color; g.fillRect(0, 0, 8, 8);
    if (craters) { g.fillStyle = '#b8bfd8'; for (const [x, y] of [[1, 2], [5, 1], [4, 5], [2, 5], [6, 4]]) g.fillRect(x, y, 1, 1); }
    const t = new THREE.CanvasTexture(c);
    t.magFilter = t.minFilter = THREE.NearestFilter;
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: t, fog: false, transparent: true }));
  };
  const sunDisc = disc(16, '#fff3a6'), moonDisc = disc(11, '#e9ecf8', true);
  const starPos = [];
  for (let i = 0; i < 260; i++) {
    const a = hash(i, 1, 77) * Math.PI * 2, e = Math.asin(0.08 + hash(i, 2, 77) * 0.92);
    starPos.push(Math.cos(a) * Math.cos(e) * 120, Math.sin(e) * 120, Math.sin(a) * Math.cos(e) * 120);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0 });
  const stars = new THREE.Points(starGeo, starMat);
  sky.add(sunDisc, moonDisc, stars);
  scene.add(sky);

  for (const m of terrainMeshes(height, top)) scene.add(m);
  for (const m of voxelMeshes(deco)) scene.add(m);
  for (const m of voxelMeshes(Object.entries(world))) scene.add(m);

  const seabed = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshLambertMaterial({ map: tex('sand', 'top', [500, 500]) }));
  seabed.rotation.x = -Math.PI / 2;
  seabed.position.y = BOTTOM + 1;
  scene.add(seabed);
  const wt = waterTexture();
  wt.repeat.set(500, 500);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(500, 500),
    new THREE.MeshLambertMaterial({ map: wt, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = SEA;
  water.renderOrder = 1;
  scene.add(water);

  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, fog: false });
  // all clouds are one instanced mesh (one draw call)
  const clouds = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1.5, 1), cloudMat, 40);
  const cm = new THREE.Matrix4();
  for (let i = 0; i < 40; i++) {
    cm.makeScale(8 + hash(i, 1, 50) * 14, 1, 6 + hash(i, 2, 50) * 8)
      .setPosition((hash(i, 3, 50) - 0.5) * 320, 44 + hash(i, 4, 50) * 8, (hash(i, 5, 50) - 0.5) * 320);
    clouds.setMatrixAt(i, cm);
  }
  clouds.computeBoundingSphere();
  scene.add(clouds);

  const camera = new THREE.PerspectiveCamera(70, 1, 0.08, 135);
  camera.rotation.order = 'YXZ';

  // ---------- player ----------
  const P = { x: 0, y: 1, z: 0, vy: 0, ground: false };
  let yaw = 0, pitch = -0.12, flying = false;
  function surfaceAt(x, z) {
    let y = height(x, z) + 1;
    while (y < 60 && (solidAt(x, y, z) || solidAt(x, y + 1, z))) y++;
    return y;
  }
  function spawn() {
    // the middle of the plot's front edge, facing the middle (where his builds are)
    const sx = 0, sz = HALF - 3;
    P.x = sx + 0.5; P.z = sz + 0.5; P.y = surfaceAt(sx, sz); P.vy = 0;
    yaw = 0; pitch = -0.12;
  }
  spawn();

  function collides(x, y, z) {
    for (let ix = Math.floor(x - HW); ix <= Math.floor(x + HW - 1e-6); ix++)
      for (let iz = Math.floor(z - HW); iz <= Math.floor(z + HW - 1e-6); iz++)
        for (let iy = Math.floor(y); iy <= Math.floor(y + BODY - 1e-6); iy++)
          if (solidAt(ix, iy, iz)) return true;
    return false;
  }
  const inWater = () => P.y < SEA && !flying;

  function step(dt, mx, mz) {
    const swim = inWater();
    const speed = flying ? FLY : swim ? SWIM : WALK;
    const vx = mx * speed, vz = mz * speed;
    if (flying) {
      P.vy = (keys.up || held.jump ? 1 : 0) * 7 - (keys.down || held.down ? 1 : 0) * 7;
    } else if (swim) {
      // float with the head above water; jump swims up faster
      const target = (keys.up || held.jump) ? 4 : P.y + EYE < SEA + 0.35 ? 2.2 : -1.2;
      P.vy += (target - P.vy) * Math.min(1, dt * 5);
    } else {
      P.vy -= GRAVITY * dt;
      if ((keys.up || held.jump) && P.ground) { P.vy = JUMP_V; P.ground = false; }
    }
    P.vy = Math.max(P.vy, -30);
    if (flying && P.y > 40 && P.vy > 0) P.vy = 0;     // stay under the clouds

    let hitWall = false;
    const nx = P.x + vx * dt;
    if (!collides(nx, P.y, P.z)) P.x = nx; else if (vx) hitWall = true;
    const nz = P.z + vz * dt;
    if (!collides(P.x, P.y, nz)) P.z = nz; else if (vz) hitWall = true;
    const ny = P.y + P.vy * dt;
    P.ground = false;
    if (!collides(P.x, ny, P.z)) P.y = ny;
    else {
      if (P.vy < 0) {
        const land = Math.floor(ny) + 1;     // stand on top of the block the feet went into
        if (land <= P.y && !collides(P.x, land, P.z)) P.y = land;
        P.ground = true;
      }
      P.vy = 0;
    }
    // auto jump: walking into a single block step climbs it (as in Minecraft's touch controls)
    if (hitWall && !flying && (P.ground || swim)) {
      const len = Math.hypot(mx, mz) || 1, ax = P.x + mx / len * 0.4, az = P.z + mz / len * 0.4;
      if (collides(ax, P.y, az) && !collides(ax, P.y + 1.05, az) && !collides(P.x, P.y + 1.05, P.z)) P.vy = swim ? 6.5 : JUMP_V;
    }
    if (P.y < BOTTOM - 4) spawn();
  }

  function setFly(on) {
    flying = on;
    sfx.tap();
    flyBtn.classList.toggle('pressed', on);
    downBtn.classList.toggle('show', on);
    P.vy = 0;
  }

  // ---------- input ----------
  const keys = {};
  const held = { jump: false, down: false };
  const onKey = (e, v) => {
    const m = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'up', ShiftLeft: 'down' }[e.code];
    if (m) { keys[m] = v; e.preventDefault(); }
  };
  const kd = e => onKey(e, true), ku = e => onKey(e, false);
  addEventListener('keydown', kd);
  addEventListener('keyup', ku);
  const hold = (btn, name) => {
    btn.addEventListener('pointerdown', e => { e.preventDefault(); held[name] = true; btn.classList.add('pressed'); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) btn.addEventListener(ev, () => { held[name] = false; btn.classList.remove('pressed'); });
  };
  hold(jumpBtn, 'jump');
  hold(downBtn, 'down');

  // left part of the screen: a joystick that appears under the thumb; the rest: drag to look
  const STICK_R = 60;
  const touches = new Map();
  let move = { x: 0, y: 0 };
  const knob = stick.firstChild;
  function stickAt(x, y) {
    stick.style.left = `${x}px`; stick.style.top = `${y}px`;
  }
  function restStick() {
    const r = stage.getBoundingClientRect();
    stickAt(r.left + 130, r.bottom - 150);
    knob.style.transform = '';
    stick.classList.remove('active');
  }
  const el = renderer.domElement;
  el.addEventListener('pointerdown', e => {
    const r = stage.getBoundingClientRect();
    const isStick = e.clientX - r.left < r.width * 0.42 && ![...touches.values()].some(t => t.role === 'stick');
    touches.set(e.pointerId, { role: isStick ? 'stick' : 'look', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY });
    if (isStick) { stickAt(e.clientX, e.clientY); stick.classList.add('active'); }
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
  });
  el.addEventListener('pointermove', e => {
    const t = touches.get(e.pointerId);
    if (!t) return;
    if (t.role === 'look') {
      const s = e.pointerType === 'mouse' ? 0.006 : 0.0065;
      yaw -= (e.clientX - t.x) * s;
      pitch = Math.max(-1.45, Math.min(1.45, pitch - (e.clientY - t.y) * s));
    } else {
      let dx = e.clientX - t.x0, dy = e.clientY - t.y0;
      const d = Math.hypot(dx, dy);
      if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      move = { x: dx / STICK_R, y: dy / STICK_R };
    }
    t.x = e.clientX; t.y = e.clientY;
  });
  const end = e => {
    const t = touches.get(e.pointerId);
    touches.delete(e.pointerId);
    if (t?.role === 'stick') { move = { x: 0, y: 0 }; restStick(); }
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);

  if (location.hostname === 'localhost') window.__explore = { P, look: (y, p) => { yaw = y; pitch = p; }, height, solidAt, step, keys, held, setTime: t => { time = t; } };

  // ---------- loop ----------
  let drawn = '';
  function resize() {
    const w = stage.clientWidth, hgt = stage.clientHeight;
    renderer.setSize(w, hgt, false);
    camera.aspect = w / hgt;
    camera.updateProjectionMatrix();
    restStick();
    drawn = '';     // resizing clears the canvas
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  resize();

  // 60 frames a second at most (the iPad Pro screen asks for 120; 30 felt less smooth when turning), and the picture is only redrawn when the view changed
  const FRAME = 1000 / (Number(new URLSearchParams(location.search).get('fps')) || 60);   // ?fps=30 to compare on the iPad
  let last = performance.now(), time = store.state.exploreTime ?? 0.1, sleeping = false, savedAt = 0;
  const skyNow = new THREE.Color(), tmp = new THREE.Color();
  function daylight() {
    const a = sunAngle(time), hgt = Math.sin(a);
    const day = smooth(-0.12, 0.25, hgt);                         // 0 night .. 1 day
    const dusk = Math.max(0, 1 - Math.abs(hgt) / 0.28) * 0.75;    // orange near the horizon
    skyNow.copy(SKY.night).lerp(SKY.day, day).lerp(SKY.dusk, dusk);
    hemi.intensity = 0.42 + 0.75 * day;
    sun.intensity = 0.25 + 1.25 * day;
    sun.color.copy(tmp.setRGB(1, 1, 1)).lerp(SKY.dusk, dusk * 0.6);
    if (day < 0.5) sun.color.lerp(tmp.setRGB(0.55, 0.65, 1), 1 - day * 2);
    const dir = [Math.cos(a), Math.sin(a), 0.35];
    sun.position.set(dir[0] * 30, Math.abs(dir[1]) * 30 + 8, dir[2] * 30);
    sunDisc.position.set(dir[0] * 110, dir[1] * 110, dir[2] * 110);
    moonDisc.position.set(-dir[0] * 110, -dir[1] * 110, -dir[2] * 110);
    sunDisc.lookAt(sky.position); moonDisc.lookAt(sky.position);
    starMat.opacity = 1 - smooth(-0.25, 0.05, hgt);
    cloudMat.color.setRGB(0.35, 0.38, 0.5).lerp(tmp.setRGB(1, 1, 1), day).lerp(tmp.setRGB(1, 0.8, 0.7), dusk * 0.5);
    return day;
  }
  function frame(now) {
    if (!stage.isConnected) {
      store.setExploreTime(time);
      ro.disconnect();
      removeEventListener('keydown', kd);
      removeEventListener('keyup', ku);
      renderer.dispose();
      return;
    }
    requestAnimationFrame(frame);
    if (now - last < FRAME - 4) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // sleeping fast-forwards the night to sunrise in about two seconds
    if (sleeping) {
      time += dt * 0.25;
      if (time >= 1) { time = 0.02; sleeping = false; }
    } else time = (time + dt / DAY_SECONDS) % 1;
    if (now - savedAt > 15000) { savedAt = now; store.setExploreTime(time); }
    // joystick (dead zone, then full speed sooner so small thumbs still walk) + keys
    let fx = -move.y, sx = move.x;
    const mag = Math.hypot(fx, sx);
    if (mag < 0.15) fx = sx = 0;
    else { const k = Math.min(1, (mag - 0.15) / 0.6) / mag; fx *= k; sx *= k; }
    fx += (keys.f ? 1 : 0) - (keys.b ? 1 : 0);
    sx += (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
    const len = Math.hypot(fx, sx);
    if (len > 1) { fx /= len; sx /= len; }
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const mx = -sin * fx + cos * sx, mz = -cos * fx - sin * sx;
    const n = Math.ceil(dt / 0.016);
    for (let i = 0; i < n; i++) step(dt / n, mx, mz);

    camera.position.set(P.x, P.y + EYE, P.z);
    camera.rotation.set(pitch, yaw, 0);
    sky.position.copy(camera.position);
    const day = daylight();
    sleepBtn.classList.toggle('show', day < 0.3 && !sleeping);
    const under = camera.position.y < SEA;
    if (under) tmp.copy(deepColor).lerp(SKY.night, (1 - day) * 0.7);
    scene.fog.color.copy(under ? tmp : skyNow);
    scene.background.copy(under ? tmp : skyNow);
    scene.fog.near = under ? 1 : 55;
    scene.fog.far = under ? 22 : 125;
    const view = `${Math.floor(time * DAY_SECONDS * 2)},${P.x.toFixed(3)},${P.y.toFixed(3)},${P.z.toFixed(3)},${yaw.toFixed(4)},${pitch.toFixed(4)},${stage.clientWidth}x${stage.clientHeight}`;
    if (view === drawn) return;
    drawn = view;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
