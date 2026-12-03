// Tilak Archa — interaktiv 3D archa (Telegram Mini App). Aylantirish: barmoq/sichqoncha; zoom: pinch/g‘ildirak; o‘yinchoqqa bosish → tilak.
// Ma'lumot: ?d=<base64url JSON> {o:"Ism", a:"yashil|qorli|oltin", x:"kamin|deraza|tun", n:jami, open:0|1, t:[[shakl,rang,naqsh,"emblema","ism",sirli],...]}
// t — oxirgi 60 tagacha o‘yinchoq (havola uzunligi uchun); n — jami soni (bosqich shundan). Tilak matni havolaga kirmaydi: 1-yanvar 00:00 da botda ochiladi.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';

const TG = window.Telegram && window.Telegram.WebApp;
if (TG) { try { TG.ready(); TG.expand(); if (TG.disableVerticalSwipes) TG.disableVerticalSwipes();   /* pastga surganda ilova yopilmasin */ if (TG.setHeaderColor) TG.setHeaderColor('#0b0a0f'); if (TG.setBackgroundColor) TG.setBackgroundColor('#0b0a0f'); } catch (e) {} }
const Q = new URLSearchParams(location.search);
const SHOT = Q.get('shot') === '1';   // bot uchun surat rejimi: UI yo‘q, kamera qotgan, fon yuklangach window.__shot = 1
if (SHOT) { document.body.classList.add('shot'); }
const SHAPES = ['shar', 'yulduz', 'qongiroq', 'qorparcha', 'sovga', 'kulcha'];
const COLORS = ['qizil', 'oltin', 'kok', 'yashil', 'binafsha', 'kumush'];
const PATTERNS = ['oddiy', 'chiziq', 'nuqta', 'yulduzcha'];
const LEVEL_NAME = { 1: 'Nihol', 2: 'Uy archasi', 3: 'Hovli archasi', 4: 'Maydon archasi', 5: 'Shahar archasi' };
const level = (n) => n < 10 ? 1 : n < 50 ? 2 : n < 200 ? 3 : n < 1000 ? 4 : 5;

// ---------- ma'lumot ----------
function demoData() {
  const names = ['Dilnoza', 'Sardor', 'Malika', 'Jasur', 'Nilufar', 'Bobur', 'Kamola', 'Aziz', 'Shahnoza', 'Umid', 'Gulnora', 'Temur', 'Laylo', 'Otabek', 'Zilola'];
  const wishes = ['Yangi yilda orzularing archadek o‘ssin!', 'Uyingdan kulgu arimasin, do‘stim.', 'Sog‘lik, omad va yangi g‘alabalar!', 'Har kuning bayramdek o‘tsin.', 'Eng katta orzuing shu yil ro‘yobga chiqsin!'];
  const n = +(Q.get('n') || 14); const t = [];
  let s = 7; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < Math.min(n, 60); i++) t.push([Math.floor(r() * 6), Math.floor(r() * 6), Math.floor(r() * 4), ['', 'A', 'M', 'S', '❤️', '⭐', ''][Math.floor(r() * 7)], names[i % names.length], i % 5 === 4 ? 1 : 0, Q.get('open') ? wishes[i % wishes.length] : '']);
  return { o: Q.get('o') || 'Muxiddin', a: Q.get('archa') || 'yashil', x: Q.get('xona') || 'kamin', n, open: +(Q.get('open') || 0), t };
}
function parseData() {
  const d = Q.get('d'); if (!d) return demoData();
  try { const b = d.replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(decodeURIComponent(escape(atob(b)))); } catch (e) { return demoData(); }
}
const DATA = parseData();
const N = Math.max(DATA.n || 0, DATA.t.length), L = level(N), ARCHA = DATA.a || 'yashil', XONA = DATA.x || 'kamin';
const OPEN = DATA.open || Date.now() >= Date.UTC(2026, 11, 31, 19, 0, 0);   // 2027-01-01 00:00 Toshkent
document.getElementById('ttl').textContent = `🎄 ${DATA.o || ''}ning archasi`;
document.getElementById('sub').textContent = `${N} o‘yinchoq · ${LEVEL_NAME[L]}`;

// ---------- seeded random ----------
let _s = 7 * 9301 + 49297;
const rnd = () => { _s = (_s * 9301 + 49297) % 233280; return _s / 233280; };
const rr = (a, b) => a + rnd() * (b - a);

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(SHOT ? 1 : Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;
const camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.05, 200);

// ---------- palitra ----------
const PAL = {
  yashil: { needle: ['#1b5e20', '#2e7d32', '#2f6f3a', '#388e3c', '#245c2a'], tip: '#5cb85c', snow: 0, lights: ['#ffd27a', '#ffb347', '#fff1c1'], star: '#ffd34d' },
  qorli: { needle: ['#2a8a4a', '#35a05a', '#3f9a62', '#2f8f52', '#4aa868'], tip: '#9fd8ac', snow: 1, lights: ['#ffe9c4', '#fff3dc', '#dce9ff'], star: '#fff2d0' },
  oltin: { needle: ['#1b5e20', '#2e7d32', '#3b7a2e', '#2a6a2a', '#346f2e'], tip: '#d4b24a', snow: 0, lights: ['#ffcf5a', '#ffb02e', '#ffe9a8'], star: '#ffcf4a' },
};
const P = PAL[ARCHA] || PAL.yashil;

// ---------- teksturalar ----------
function canvasTex(w, h, fn, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h);
  if (opts.bleed) { const id = g.getImageData(0, 0, w, h), d = id.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = opts.bleed[0]; d[i + 1] = opts.bleed[1]; d[i + 2] = opts.bleed[2]; } g.putImageData(id, 0, 0); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const needleTex = canvasTex(256, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h); const cx = w / 2, by = h * 0.98, top = h * 0.06; g.lineCap = 'round';
  g.strokeStyle = 'rgba(120,85,55,1)'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(cx, by); g.quadraticCurveTo(cx + 6, h * 0.5, cx, top); g.stroke();
  const draw = (n, lum, lw, lenK) => { for (let i = 0; i < n; i++) { const t0 = rr(0, 1); const sy = by - (by - top) * t0; const sx = cx + 6 * Math.sin(t0 * Math.PI); const side = rnd() < 0.5 ? -1 : 1;
    const ang = -Math.PI / 2 + side * rr(0.55, 1.35); const len = h * rr(0.13, 0.24) * lenK * (1 - t0 * 0.45); const sh = rr(0.55, 1) * lum;
    g.strokeStyle = `rgba(${Math.round(225 * sh)},${Math.round(255 * sh)},${Math.round(205 * sh)},1)`; g.lineWidth = lw; g.beginPath(); g.moveTo(sx + rr(-1.5, 1.5), sy); g.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len); g.stroke(); } };
  draw(220, 0.45, 2.6, 1.1); draw(420, 1.0, 1.7, 1.0);
}, { bleed: [190, 230, 180] });
const snowCapTex = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const a = -Math.PI / 2 + (i / 59 - 0.5) * Math.PI * 0.9; const len = h * rr(0.5, 0.9); g.strokeStyle = `rgba(245,250,255,${rr(0.7, 1)})`; g.lineWidth = rr(3, 6); g.beginPath(); g.moveTo(w / 2, h * 0.98); g.lineTo(w / 2 + Math.cos(a) * len, h * 0.98 + Math.sin(a) * len); g.stroke(); } }, { bleed: [245, 250, 255] });
const softDot = canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
function patternTex(kind, base) {            // o‘yinchoq naqshi: rang + oq naqsh
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.75)';
    if (kind === 1) for (let x = -w; x < w * 2; x += 44) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 14, 0); g.lineTo(x + 14 - 60, h); g.lineTo(x - 60, h); g.fill(); }
    if (kind === 2) for (let y = 18; y < h; y += 44) for (let x = 18 + ((y / 44) % 2) * 22; x < w; x += 44) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
    if (kind === 3) for (let y = 22; y < h; y += 48) for (let x = 22 + ((y / 48) % 2) * 24; x < w; x += 48) { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 10; const a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
  });
}
function monogramSprite(text, big) {          // emblema (harf/emoji) — kameraga qaragan yozuv
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.font = `${big ? 88 : 80}px -apple-system, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 8; g.fillStyle = '#fff'; g.fillText(text, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: true, depthWrite: false })); return sp;
}

// ---------- archa ----------
const LV = {
  1: { height: 1.3, radius: 0.5, tiers: 12, perTier: 11, card: 0.15, bulbs: 70, turns: 5, glow: 4, glowI: 0.9, bulb: 0.018, star: 0.07, orn: 0.12, cam: 2.9, camY: 0.55 },
  2: { height: 2.3, radius: 0.9, tiers: 15, perTier: 12, card: 0.3, bulbs: 170, turns: 7, glow: 6, glowI: 2.2, bulb: 0.026, star: 0.12, orn: 0.11, cam: 2.55, camY: 0.58 },
  3: { height: 3.6, radius: 1.45, tiers: 17, perTier: 13, card: 0.45, bulbs: 280, turns: 9, glow: 8, glowI: 3.0, bulb: 0.04, star: 0.2, orn: 0.095, cam: 2.5, camY: 0.58 },
  4: { height: 7, radius: 2.8, tiers: 20, perTier: 15, card: 0.85, bulbs: 440, turns: 12, glow: 10, glowI: 4, bulb: 0.075, star: 0.4, orn: 0.065, cam: 2.45, camY: 0.58 },
  5: { height: 12, radius: 4.8, tiers: 23, perTier: 16, card: 1.4, bulbs: 650, turns: 15, glow: 12, glowI: 8, bulb: 0.12, star: 0.7, orn: 0.06, cam: 2.4, camY: 0.58 },
};
const cfg = LV[L]; const Hh = cfg.height, R0 = cfg.radius;
const Ry = (y) => R0 * Math.pow(1 - y / Hh, 0.85) + 0.02;
const tree = new THREE.Group(); scene.add(tree);
const needleMat = new THREE.MeshStandardMaterial({ map: needleTex, alphaTest: 0.35, emissive: P.snow ? '#1a5a2a' : '#123a1a', emissiveIntensity: P.snow ? 0.7 : 0.5, side: THREE.DoubleSide, roughness: 0.85, metalness: 0, vertexColors: true });
const snowMat = new THREE.MeshStandardMaterial({ map: snowCapTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, color: '#aebfd4' });
{
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(R0 * 0.05, R0 * 0.1, Hh * 0.9, 12), new THREE.MeshStandardMaterial({ color: '#4a3220', roughness: 0.95 })); trunk.position.y = Hh * 0.45; tree.add(trunk);
  const cards = [];
  for (let t = 0; t < cfg.tiers; t++) {
    const y = Hh * (0.05 + 0.95 * t / (cfg.tiers - 1)); const r = Ry(y); const n = Math.max(5, Math.round(cfg.perTier * (0.35 + 0.65 * (r / R0))));
    for (let b = 0; b < n; b++) {
      const a = (b / n) * Math.PI * 2 + rr(-0.15, 0.15); const droop = r * rr(0.12, 0.25); const steps = Math.max(7, Math.round(r / (cfg.card * 0.17)));
      for (let s = 0; s <= steps; s++) {
        const f = s / steps, rad = r * f; const px = Math.cos(a) * rad, pz = Math.sin(a) * rad, py = y - droop * f * f + rr(-0.03, 0.03) * r;
        const size = cfg.card * rr(0.7, 1.05) * (0.7 + 0.3 * (1 - y / Hh));
        cards.push({ x: px, y: py, z: pz, a, size, f, up: rnd() });
        if (f > 0.2) for (const sg of (f > 0.7 ? [-1, 1, rnd() < 0.5 ? -1 : 1] : [-1, 1])) { const a2 = a + sg * rr(0.5, 1.1); cards.push({ x: px + Math.cos(a2) * size * 0.45, y: py + rr(-0.08, 0.06) * size, z: pz + Math.sin(a2) * size * 0.45, a: a2, size: size * rr(0.65, 0.9), f, up: rnd() }); }
      }
    }
  }
  const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
  const inst = new THREE.InstancedMesh(geo, needleMat, cards.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color(); const snowCards = [];
  cards.forEach((c, i) => {
    const vert = rnd() < 0.5; e.set(vert ? rr(-0.25, 0.25) : -rr(0.6, 1.2), -c.a + Math.PI / 2 + rr(-0.4, 0.4), vert ? rr(-0.5, 0.5) : rr(-0.9, 0.9)); q.setFromEuler(e);
    m.compose(new THREE.Vector3(c.x, c.y, c.z), q, new THREE.Vector3(c.size, c.size, c.size)); inst.setMatrixAt(i, m);
    col.set(P.needle[Math.floor(rnd() * P.needle.length)]); if (c.f > 0.75) col.lerp(new THREE.Color(P.tip), 0.35);
    col.multiplyScalar((0.55 + 0.6 * Math.pow(c.f, 0.8)) * rr(0.9, 1.2)); inst.setColorAt(i, col);
    if (P.snow && c.up < 0.15 && c.f > 0.65) snowCards.push({ ...c, size: c.size * 0.75 });
  });
  inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true; tree.add(inst);
  if (snowCards.length) { const si = new THREE.InstancedMesh(geo, snowMat, snowCards.length); snowCards.forEach((c, i) => { e.set(-0.9 + rr(-0.2, 0.2), -c.a + Math.PI / 2 + rr(-0.3, 0.3), rr(-0.4, 0.4)); q.setFromEuler(e); m.compose(new THREE.Vector3(c.x, c.y + c.size * 0.08, c.z), q, new THREE.Vector3(c.size, c.size * 0.7, c.size)); si.setMatrixAt(i, m); }); si.instanceMatrix.needsUpdate = true; tree.add(si); }
  // chiroqlar (spiral) + shu'la
  const bulbs = Math.round(cfg.bulbs * 1.3); const bulbGeo = new THREE.SphereGeometry(cfg.bulb * 0.65, 8, 6); const bulbColors = P.lights.map(c => new THREE.Color(c));
  const bulbMats = bulbColors.map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: L >= 4 ? 1.5 : 2.4, roughness: 0.3 }));
  const bulbInst = bulbMats.map(mt => new THREE.InstancedMesh(bulbGeo, mt, Math.ceil(bulbs / bulbMats.length))); const cnt = bulbMats.map(() => 0); const bulbPos = [];
  for (let i = 0; i < bulbs; i++) { const f = i / bulbs; const y = Hh * (0.08 + 0.84 * f); const r = Ry(y) * 0.94; const a = f * Math.PI * 2 * cfg.turns + 0.3; const p = new THREE.Vector3(Math.cos(a) * r, y - 0.02 * Hh, Math.sin(a) * r);
    const k = i % bulbMats.length; m.compose(p, new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)); bulbInst[k].setMatrixAt(cnt[k]++, m); bulbPos.push(p); }
  bulbInst.forEach((bi, k) => { bi.count = cnt[k]; bi.instanceMatrix.needsUpdate = true; tree.add(bi); });
  const haloGeo = new THREE.BufferGeometry(); haloGeo.setAttribute('position', new THREE.Float32BufferAttribute(bulbPos.flatMap(v => [v.x, v.y, v.z]), 3));
  const hc = new Float32Array(bulbPos.length * 3); bulbPos.forEach((v, i) => { const c = bulbColors[i % bulbColors.length]; hc[i * 3] = c.r; hc[i * 3 + 1] = c.g; hc[i * 3 + 2] = c.b; }); haloGeo.setAttribute('color', new THREE.BufferAttribute(hc, 3));
  tree.add(new THREE.Points(haloGeo, new THREE.PointsMaterial({ map: softDot, size: cfg.bulb * 7, transparent: true, depthWrite: false, opacity: L >= 3 ? 0.3 : 0.5, vertexColors: true, blending: THREE.AdditiveBlending, sizeAttenuation: true })));
  for (let i = 0; i < cfg.glow; i++) { const f = (i + 0.5) / cfg.glow; const y = Hh * (0.15 + 0.7 * f); const r = Ry(y) * 0.5; const a = f * Math.PI * 2 * 2.3; const pl = new THREE.PointLight(P.lights[i % P.lights.length], cfg.glowI, R0 * 3.2, 1.6); pl.position.set(Math.cos(a) * r, y, Math.sin(a) * r); tree.add(pl); }
  // yulduz
  const shape = new THREE.Shape(); const ro = cfg.star, ri = ro * 0.45; for (let i = 0; i < 10; i++) { const rad = i % 2 ? ri : ro; const a = Math.PI / 2 + i * Math.PI / 5; const x = Math.cos(a) * rad, y = Math.sin(a) * rad; i ? shape.lineTo(x, y) : shape.moveTo(x, y); } shape.closePath();
  const sg = new THREE.ExtrudeGeometry(shape, { depth: ro * 0.3, bevelEnabled: true, bevelThickness: ro * 0.08, bevelSize: ro * 0.08, bevelSegments: 3 }); sg.center();
  const star = new THREE.Mesh(sg, new THREE.MeshPhysicalMaterial({ color: P.star, emissive: P.star, emissiveIntensity: 1.6, metalness: 0.9, roughness: 0.25, clearcoat: 1 })); star.position.set(0, Hh * 1.04 + ro * 0.9, 0); tree.add(star);
  const sl = new THREE.PointLight(P.star, cfg.glowI * 1.5, R0 * 3, 1.5); sl.position.set(0, Hh * 1.03, 0.1); tree.add(sl);
  // tagi: tuvak (L1) / tagqo‘yma (L2)
  if (L === 1) { const pot = new THREE.Mesh(new THREE.CylinderGeometry(R0 * 0.42, R0 * 0.33, Hh * 0.2, 20), new THREE.MeshStandardMaterial({ color: '#b5452c', roughness: 0.7 })); pot.position.y = -Hh * 0.1; tree.add(pot); }
  else if (L === 2) { const st = new THREE.Mesh(new THREE.CylinderGeometry(R0 * 0.38, R0 * 0.46, Hh * 0.05, 20), new THREE.MeshStandardMaterial({ color: '#3a2a1c', roughness: 0.8 })); st.position.y = -Hh * 0.02; tree.add(st); }
}

// ---------- o‘yinchoq joylari (butun aylana bo‘ylab, oldindan tartiblangan) ----------
function makeSlots() {
  const out = []; const ySteps = L <= 2 ? 11 : 17;
  for (let i = 0; i < ySteps; i++) { const f = 0.17 + 0.7 * i / (ySteps - 1); const y = Hh * f; const r = Ry(y) * 0.93; const n = Math.max(3, Math.round((L <= 2 ? 11 : 16) * (0.3 + 0.7 * r / R0)));
    for (let j = 0; j < n; j++) { const a = (j + (i % 2) * 0.5) / n * Math.PI * 2 + rr(-0.08, 0.08); out.push({ x: Math.sin(a) * r, y: y + rr(-0.02, 0.02) * Hh, z: Math.cos(a) * r, a, f }); } }
  // tartib: birinchi — old tomon o‘rtasi; keyin tanlanganlardan eng uzoq (markazga og‘irlik)
  const score = (p) => Math.hypot(p.x, (p.f - 0.5) * Hh * 0.8, p.z - R0); const rest = out.slice().sort((p, q) => score(p) - score(q)); const ordered = [rest.shift()];
  while (rest.length) { let best = null, bv = -1e9; for (const c of rest) { let md = 1e9; for (const o of ordered) { const d = Math.hypot(c.x - o.x, c.y - o.y, c.z - o.z); if (d < md) md = d; } const v = md - 0.25 * Math.hypot(c.x, c.z - R0 * 0.5); if (v > bv) { bv = v; best = c; } } rest.splice(rest.indexOf(best), 1); ordered.push(best); }
  return ordered;
}
const SLOTS = makeSlots();

// ---------- o‘yinchoqlar ----------
const RANGLAR = { qizil: '#c81a2e', oltin: '#e2b23a', kok: '#2457c5', yashil: '#1f8f45', binafsha: '#7e3fc0', kumush: '#d8dde3' };
const gold = new THREE.MeshPhysicalMaterial({ color: '#d9b34a', metalness: 1, roughness: 0.25, clearcoat: 0.6 });
const texCache = {};
function ornMaterial(colorName, pattern) {
  const key = colorName + pattern; if (texCache[key]) return texCache[key];
  const base = RANGLAR[colorName] || '#c81a2e'; const metal = (colorName === 'oltin' || colorName === 'kumush') ? 1.0 : 0.6;
  const mt = new THREE.MeshPhysicalMaterial({ color: pattern ? '#ffffff' : base, map: pattern ? patternTex(pattern, base) : null, metalness: pattern ? metal * 0.6 : metal, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2 });
  texCache[key] = mt; return mt;
}
function starGeo(ro, ri, depth) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const rad = i % 2 ? ri : ro; const a = Math.PI / 2 + i * Math.PI / 5; i ? s.lineTo(Math.cos(a) * rad, Math.sin(a) * rad) : s.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); } s.closePath(); const ge = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * 0.5, bevelSize: ro * 0.08, bevelSegments: 3 }); ge.center(); return ge; }
const GEO = {
  shar: new THREE.SphereGeometry(1, 32, 24), yulduz: starGeo(1.15, 0.52, 0.32),
  qongiroq: (() => { const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; const y = 1 - t * 1.95; let r = t < 0.35 ? Math.sin(t / 0.35 * Math.PI / 2) * 0.72 : 0.72 + (t - 0.35) * 0.55; if (t > 0.9) r += (t - 0.9) * 2.2; pts.push(new THREE.Vector2(r, y)); } pts.push(new THREE.Vector2(0.9, -0.95)); pts.push(new THREE.Vector2(0, -0.95)); return new THREE.LatheGeometry(pts, 32); })(),
  sovga: new THREE.BoxGeometry(1.7, 1.5, 1.7),
};
// ---------- emblema: sirtga «bosilgan» dekal (harf — oltin zarhal, emoji — rangli), sirt bo‘ylab egiladi ----------
function emblemTex(text) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.clearRect(0, 0, 256, 256);
  const isEmoji = /\p{Extended_Pictographic}/u.test(text);
  g.font = `${isEmoji ? '150px' : '900 190px'} -apple-system, "Segoe UI", Roboto, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (isEmoji) { g.fillStyle = '#fff'; g.fillText(text, 128, 140); }
  else { g.lineWidth = 10; g.strokeStyle = 'rgba(70,40,0,0.55)'; g.strokeText(text, 128, 140);               // qirra soyasi
    const gr = g.createLinearGradient(0, 40, 0, 220); gr.addColorStop(0, '#fff1b8'); gr.addColorStop(0.5, '#e6bf55'); gr.addColorStop(1, '#a9771f'); g.fillStyle = gr; g.fillText(text, 128, 140); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { tex: t, isEmoji };
}
function emblemDecal(mesh, text, pos, size, parent) {
  const { tex, isEmoji } = emblemTex(text);
  mesh.updateMatrixWorld(true);
  const geo = new DecalGeometry(mesh, new THREE.Vector3(...pos), new THREE.Euler(0, 0, 0), new THREE.Vector3(size, size, size));
  const mat = new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
    metalness: isEmoji ? 0.2 : 0.95, roughness: isEmoji ? 0.5 : 0.3, clearcoat: 1, clearcoatRoughness: 0.1, bumpMap: tex, bumpScale: 0.6, envMapIntensity: 1.4 });
  parent.add(new THREE.Mesh(geo, mat));
}

function ornamentMesh(shape, colorName, pattern, emblem, size) {
  const g = new THREE.Group(); const mt = ornMaterial(colorName, pattern); let DEC = null, ROT = 0;
  const capFn = (y, r) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, r * 1.4, 10), gold); c.position.y = y; g.add(c); const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, r * 0.22, 6, 14), gold); ring.position.y = y + r * 1.3; g.add(ring); };
  if (shape === 'shar') { const m = new THREE.Mesh(GEO.shar, mt); g.add(m); capFn(1.02, 0.17); DEC = [m, [0, 0, 1], 1.0]; }
  else if (shape === 'yulduz') { const m = new THREE.Mesh(GEO.yulduz, mt); g.add(m); capFn(1.17, 0.14); DEC = [m, [0, -0.08, 0.3], 0.9]; }
  else if (shape === 'qongiroq') { const m = new THREE.Mesh(GEO.qongiroq, mt); g.add(m); capFn(1.05, 0.16); DEC = [m, [0, -0.25, 0.85], 0.8]; const cl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), gold); cl.position.y = -1.0; g.add(cl); }
  else if (shape === 'qorparcha') { const d = 0.14; const armGeo = new THREE.BoxGeometry(0.15, 1.2, d); armGeo.translate(0, 0.6, 0); const twigGeo = new THREE.BoxGeometry(0.1, 0.45, d); twigGeo.translate(0, 0.225, 0);
    for (let i = 0; i < 6; i++) { const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 3; g.add(arm); arm.add(new THREE.Mesh(armGeo, mt)); for (const off of [0.5, 0.85]) for (const s of [-1, 1]) { const tw = new THREE.Mesh(twigGeo, mt); tw.position.y = off; tw.rotation.z = s * 0.95; arm.add(tw); } }
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, d * 1.3, 6), mt); hex.rotation.x = Math.PI / 2; g.add(hex); capFn(1.2, 0.13); DEC = [hex, [0, 0, 0.12], 0.55]; }
  else if (shape === 'sovga') { const box = new THREE.Mesh(GEO.sovga, mt); box.position.y = -0.2; g.add(box); DEC = [box, [0.52, -0.42, 0.86], 0.6]; const lid = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.32, 1.85), mt); lid.position.y = 0.7; g.add(lid);
    const rb = new THREE.MeshPhysicalMaterial({ color: (colorName === 'oltin' || colorName === 'kumush') ? '#c81a2e' : '#f0d060', metalness: 0.5, roughness: 0.3, clearcoat: 0.8 });
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.92, 1.86), rb); r1.position.y = 0.05; g.add(r1); const r2 = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.92, 0.34), rb); r2.position.y = 0.05; g.add(r2); ROT = 0.35; }
  else { // kulcha
    const bm = new THREE.MeshPhysicalMaterial({ color: pattern ? '#ffffff' : '#b5692c', map: pattern ? patternTex(pattern, '#b5692c') : null, roughness: 0.75, clearcoat: 0.2 });
    for (const [x, y, r] of [[0, 0.75, 0.46], [0, -0.05, 0.5], [0.52, 0.3, 0.2], [-0.52, 0.3, 0.2], [0.35, -0.75, 0.28], [-0.35, -0.75, 0.28]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), bm); m.position.set(x, y, 0); m.scale.z = 0.5; g.add(m); if (y === -0.05) DEC = [m, [0, -0.05, 0.26], 0.55]; }
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.75, 4, 10), bm); arm.position.set(0.42, 0.28, 0); arm.rotation.z = Math.PI / 2 - 0.35; arm.scale.z = 0.6; g.add(arm); const arm2 = arm.clone(); arm2.position.x = -0.42; arm2.rotation.z = -(Math.PI / 2 - 0.35); g.add(arm2);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.6, 4, 10), bm); leg.position.set(0.28, -0.6, 0); leg.rotation.z = 0.35; leg.scale.z = 0.6; g.add(leg); const leg2 = leg.clone(); leg2.position.x = -0.28; leg2.rotation.z = -0.35; g.add(leg2);
    const ic = new THREE.MeshPhysicalMaterial({ color: '#fff8f0', roughness: 0.4, clearcoat: 0.6 }); for (const [x, y] of [[-0.14, 0.86], [0.14, 0.86]]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), ic); e.position.set(x, y, 0.25); g.add(e); }
    for (const y of [0.1, -0.2]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), ornMaterial(colorName, 0)); b.position.set(0, y, 0.27); g.add(b); } capFn(1.25, 0.12); }
  if (emblem && DEC) { try { emblemDecal(DEC[0], emblem, DEC[1], DEC[2], g); } catch (e) { console.warn('dekal', e); } }
  if (ROT) g.rotation.y = ROT;
  const s = size / 2.2; g.scale.set(s, s, s); return g;
}
const ORN = []; const ornGroup = new THREE.Group(); tree.add(ornGroup);
const lineMat = new THREE.LineBasicMaterial({ color: '#c9a24a', transparent: true, opacity: 0.8 });
const shown = DATA.t.slice(-SLOTS.length);          // sig‘magani ko‘rsatilmaydi (chiroqlar allaqachon ko‘p)
shown.forEach((t, i) => {
  const [sh, co, pa, em, name, hidden, wish] = t; const slot = SLOTS[i];
  const size = R0 * cfg.orn * 2.2;
  const m = ornamentMesh(SHAPES[sh] || 'shar', COLORS[co] || 'qizil', pa || 0, em || '', size);
  m.position.set(slot.x, slot.y - size * 0.6, slot.z); m.rotation.y = slot.a + rr(-0.4, 0.4);
  m.userData = { i, name: name || '', hidden: !!hidden, wish: wish || '', shape: SHAPES[sh] };
  ornGroup.add(m); ORN.push(m);
  const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(slot.x, slot.y - size * 0.6 + size * 0.5, slot.z), new THREE.Vector3(slot.x * 0.92, slot.y + size * 0.4, slot.z * 0.92)]);
  ornGroup.add(new THREE.Line(lg, lineMat));
});

// ---------- fon (fotoreal surat) + yorug‘lik ----------
const sceneKind = L <= 2 ? XONA : L === 3 ? 'hovli' : L === 4 ? 'maydon' : 'shahar';
scene.background = new THREE.Color(sceneKind === 'tun' ? '#07060b' : '#120d0a');
const bgDist = Hh * 2.0, bgH = Hh * 3.2, bgW = bgH * 0.8;
const bgMat = new THREE.MeshBasicMaterial({ color: '#2a211c' });
const bg = new THREE.Mesh(new THREE.PlaneGeometry(bgW, bgH), bgMat); bg.position.set(0, Hh * 0.55, -bgDist); scene.add(bg);
let fonReady = false;
new THREE.TextureLoader().load(`./fon/${sceneKind}.jpg`, (t) => { t.colorSpace = THREE.SRGBColorSpace; bgMat.map = t; bgMat.color.set('#ffffff'); bgMat.needsUpdate = true; fonReady = true; }, undefined, () => { fonReady = true; });
// yerga yumshoq soya (archa tagida)
const shadowTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const shd = new THREE.Mesh(new THREE.PlaneGeometry(R0 * 3.2, R0 * 1.6), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); shd.rotation.x = -Math.PI / 2; shd.position.y = L === 1 ? -Hh * 0.2 : -Hh * 0.04; scene.add(shd);
const key = new THREE.SpotLight('#fffaf3', Hh * 14, Hh * 9, 0.8, 0.5, 1.2); key.position.set(Hh * 1.4, Hh * 2.4, Hh * 1.8); scene.add(key);
const front = new THREE.DirectionalLight('#ffe6c8', 0.9); front.position.set(Hh * 0.5, Hh * 1.2, Hh * 3); scene.add(front);
scene.add(new THREE.AmbientLight(sceneKind === 'tun' ? '#3a4060' : '#6a5a50', sceneKind === 'tun' ? 0.9 : (L >= 3 ? 0.5 : 0.8)));
const fill = new THREE.DirectionalLight('#9fb8ff', 0.5); fill.position.set(-Hh * 2, Hh * 1.5, Hh * 1.5); scene.add(fill);
if (L >= 3) { // qor
  const cnt = 900, pos = new Float32Array(cnt * 3); for (let i = 0; i < cnt; i++) { pos[i * 3] = rr(-Hh * 1.5, Hh * 1.5); pos[i * 3 + 1] = rr(-Hh * 0.2, Hh * 1.4); pos[i * 3 + 2] = rr(-Hh * 1.2, Hh * 1.2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); window.__snow = new THREE.Points(g, new THREE.PointsMaterial({ map: softDot, size: Hh * 0.03, transparent: true, depthWrite: false, opacity: 0.85, blending: THREE.AdditiveBlending })); scene.add(window.__snow);
}

// ---------- kamera + boshqaruv ----------
const target = new THREE.Vector3(0, Hh * cfg.camY, 0);
let dist = Hh * cfg.cam, distGoal = dist, rotY = 0, rotGoal = 0, rotVel = 0, camH = 0, camHGoal = 0;
let focus = null;   // bosilgan o‘yinchoq
const minD = Hh * 0.55, maxD = Hh * cfg.cam * 1.35;
function placeCamera() { camera.position.set(0, target.y + camH, dist); camera.lookAt(0, target.y + (focus ? camH - Hh * 0.13 : camH * 0.6), 0); }   // fokusda o‘yinchoq markazdan yuqorida — pastdagi karta yopmaydi
placeCamera();
const el = renderer.domElement; let drag = null, pinch0 = 0, dist0 = 0, moved = 0;
el.addEventListener('pointerdown', (ev) => { drag = { x: ev.clientX, y: ev.clientY, id: ev.pointerId }; moved = 0; rotVel = 0; el.setPointerCapture(ev.pointerId); });
el.addEventListener('pointermove', (ev) => { if (!drag || ev.pointerId !== drag.id) return; const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; drag.x = ev.clientX; drag.y = ev.clientY; moved += Math.abs(dx) + Math.abs(dy);
  rotGoal += dx * 0.012; rotVel = dx * 0.012; camHGoal = THREE.MathUtils.clamp(camHGoal - dy * Hh * 0.002, -Hh * 0.4, Hh * 0.5); });
el.addEventListener('pointerup', (ev) => { if (drag && moved < 8) tap(ev.clientX, ev.clientY); drag = null; });
el.addEventListener('pointercancel', () => { drag = null; });
el.addEventListener('wheel', (ev) => { distGoal = THREE.MathUtils.clamp(distGoal * (1 + ev.deltaY * 0.0015), minD, maxD); ev.preventDefault(); }, { passive: false });
el.addEventListener('touchstart', (ev) => { if (ev.touches.length === 2) { pinch0 = Math.hypot(ev.touches[0].clientX - ev.touches[1].clientX, ev.touches[0].clientY - ev.touches[1].clientY); dist0 = distGoal; drag = null; } }, { passive: true });
el.addEventListener('touchmove', (ev) => { if (ev.touches.length === 2 && pinch0) { const p = Math.hypot(ev.touches[0].clientX - ev.touches[1].clientX, ev.touches[0].clientY - ev.touches[1].clientY); distGoal = THREE.MathUtils.clamp(dist0 * pinch0 / p, minD, maxD); } }, { passive: true });
el.addEventListener('touchend', () => { pinch0 = 0; }, { passive: true });
const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
function tap(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(ORN, true); if (!hits.length) { unfocus(); return; }
  let o = hits[0].object; while (o && !o.userData.shape) o = o.parent; if (!o) return; showCard(o);
}
function showCard(o) {
  focus = o; const u = o.userData;
  document.getElementById('cn').textContent = u.hidden ? '🎭 Sirli do‘st' : `🎁 ${u.name}`;
  document.getElementById('ct').textContent = u.wish ? u.wish : (OPEN ? '🎁 Tilak botda ochildi — /tilaklar' : '🔒 Tilak 1-yanvar 00:00 da botda ochiladi');
  document.getElementById('cl').textContent = u.hidden ? 'Kim osgani 1-yanvarda ma’lum bo‘ladi' : '';
  document.getElementById('card').classList.add('on'); document.getElementById('hint').style.opacity = 0;
  // o‘yinchoq kameraga qarasin + yaqinlashsin
  const p = new THREE.Vector3(); o.getWorldPosition(p); const lp = o.position; const ang = Math.atan2(lp.x, lp.z);
  rotGoal = rotY + ((-ang - rotY + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  distGoal = Math.max(minD, Hh * 0.75); camHGoal = lp.y - target.y;
}
function unfocus() { if (!focus) return; focus = null; document.getElementById('card').classList.remove('on'); document.getElementById('hint').style.opacity = .8; distGoal = Hh * cfg.cam; camHGoal = 0; }
document.getElementById('cb').addEventListener('click', unfocus);

// ---------- post ----------
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), L >= 4 ? 0.25 : 0.3, 0.55, L >= 3 ? 0.95 : 0.9); composer.addPass(bloom); composer.addPass(new OutputPass());
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

// ---------- sikl ----------
let last = performance.now(), idle = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!drag && !focus && !SHOT) { rotGoal += rotVel * 0.5; rotVel *= 0.92; idle += dt; if (idle > 2.5) rotGoal += dt * 0.12; } else idle = 0;
  rotY += (rotGoal - rotY) * 0.12; dist += (distGoal - dist) * 0.1; camH += (camHGoal - camH) * 0.1;
  tree.rotation.y = rotY; placeCamera();
  if (window.__snow) { const a = window.__snow.geometry.attributes.position; for (let i = 1; i < a.array.length; i += 3) { a.array[i] -= dt * Hh * 0.08; if (a.array[i] < -Hh * 0.2) a.array[i] = Hh * 1.4; } a.needsUpdate = true; }
  composer.render();
  if (SHOT && fonReady && !window.__shot) { frames++; if (frames > 3) window.__shot = 1; }
  requestAnimationFrame(loop);
}
let frames = 0;
requestAnimationFrame(loop);
setTimeout(() => { const l = document.getElementById('load'); l.style.opacity = 0; setTimeout(() => l.remove(), 500); }, 300);
window.__ready = 1;
