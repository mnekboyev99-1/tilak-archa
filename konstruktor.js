// Tilak Archa — vizual o‘yinchoq konstruktori (Telegram Mini App, reply-klaviatura tugmasidan ochiladi; natija TG.sendData bilan botga ketadi).
// URL: ?mode=k&ega=Ism&x=kamin|deraza|tun&lang=uz|ky|ru
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';

const TG = window.Telegram && window.Telegram.WebApp;
if (TG) { try { TG.ready(); TG.expand(); if (TG.disableVerticalSwipes) TG.disableVerticalSwipes(); } catch (e) {} }
const Q = new URLSearchParams(location.search);
const EGA = Q.get('ega') || '', XONA = Q.get('x') || 'kamin';
const LANG = ({ uz: 'uz', cy: 'ky', ky: 'ky', ru: 'ru' })[(Q.get('lang') || 'uz').toLowerCase().slice(0, 2)] || 'uz';   // bot: uz | cy | ru
const T = {
  uz: { ttl: `🎁 ${EGA}ning archasiga o‘yinchoq`, shakl: 'Shakl', rang: 'Rang', naqsh: 'Naqsh', emb: 'Harf yoki emoji (ixtiyoriy)', tilak: 'Tilak (220 belgigacha)', ism: 'Ismim ko‘rinsin', sirli: '🎭 Sirli do‘st', os: '🎄 Os!', bosh: 'Tilak yozing', shapes: ['Shar', 'Yulduz', 'Qo‘ng‘iroq', 'Qor parchasi', 'Sovg‘a', 'Kulcha'], pats: ['Oddiy', 'Chiziq', 'Nuqta', 'Yulduzcha'], ok: 'Yuborildi! Botga qayting.' },
  ky: { ttl: `🎁 ${EGA}нинг арчасига ўйинчоқ`, shakl: 'Шакл', rang: 'Ранг', naqsh: 'Нақш', emb: 'Ҳарф ёки эмодзи (ихтиёрий)', tilak: 'Тилак (220 белгигача)', ism: 'Исмим кўринсин', sirli: '🎭 Сирли дўст', os: '🎄 Ос!', bosh: 'Тилак ёзинг', shapes: ['Шар', 'Юлдуз', 'Қўнғироқ', 'Қор парчаси', 'Совға', 'Кулча'], pats: ['Оддий', 'Чизиқ', 'Нуқта', 'Юлдузча'], ok: 'Юборилди! Ботга қайтинг.' },
  ru: { ttl: `🎁 Игрушка на ёлку ${EGA}`, shakl: 'Форма', rang: 'Цвет', naqsh: 'Узор', emb: 'Буква или эмодзи (необязательно)', tilak: 'Пожелание (до 220 символов)', ism: 'Показать моё имя', sirli: '🎭 Тайный друг', os: '🎄 Повесить!', bosh: 'Напишите пожелание', shapes: ['Шар', 'Звезда', 'Колокольчик', 'Снежинка', 'Подарок', 'Пряник'], pats: ['Обычный', 'Полоски', 'Горошек', 'Звёздочки'], ok: 'Отправлено! Вернитесь в бот.' },
};
const L = T[LANG] || T.uz;
const SHAPES = ['shar', 'yulduz', 'qongiroq', 'qorparcha', 'sovga', 'kulcha'];
const COLORS = ['qizil', 'oltin', 'kok', 'yashil', 'binafsha', 'kumush'];
const PATTERNS = ['oddiy', 'chiziq', 'nuqta', 'yulduzcha'];
const RANGLAR = { qizil: '#c81a2e', oltin: '#e2b23a', kok: '#2457c5', yashil: '#1f8f45', binafsha: '#7e3fc0', kumush: '#d8dde3' };
const state = { shape: 0, color: 0, pattern: 0, emblem: '', text: '', hidden: 0 };

// ---------- UI ----------
document.getElementById('top').innerHTML = `<b>${L.ttl}</b>`;
document.getElementById('hint').remove(); document.getElementById('card').remove();
const panel = document.createElement('div'); panel.id = 'kpanel'; document.body.appendChild(panel);
const style = document.createElement('style'); style.textContent = `
#kpanel{position:fixed;left:0;right:0;bottom:0;padding:6px 12px calc(10px + env(safe-area-inset-bottom));background:rgba(10,8,12,.94);border-top:1px solid rgba(255,255,255,.08)}
#kpanel .lbl{font-size:11px;opacity:.7;margin:3px 2px 2px}
#kpanel .row{display:flex;gap:8px;overflow-x:auto;padding-bottom:2px}
#kpanel .chip{flex:0 0 auto;border:1.5px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;border-radius:14px;padding:6px 11px;font-size:13px}
#kpanel .chip.on{border-color:#e0b24a;background:rgba(224,178,74,.22)}
#kpanel .dot{width:30px;height:30px;border-radius:50%;border:3px solid rgba(255,255,255,.25);flex:0 0 auto}
#kpanel .dot.on{border-color:#fff;box-shadow:0 0 0 2px #e0b24a}
#kpanel input,#kpanel textarea{width:100%;box-sizing:border-box;background:rgba(255,255,255,.1);border:1.5px solid rgba(255,255,255,.18);color:#fff;border-radius:12px;padding:7px 12px;font-size:15px;font-family:inherit}
#kpanel textarea{height:40px;resize:none}
#kpanel .two{display:flex;gap:8px;margin-top:8px}
#kpanel .two .chip{flex:1;text-align:center}
#kpanel #os{width:100%;margin-top:8px;background:#e0b24a;color:#1a1208;border:0;border-radius:14px;padding:11px;font-weight:800;font-size:16px}
#kpanel #os:disabled{opacity:.5}`;
document.head.appendChild(style);
const row = (lbl, html) => `<div class="lbl">${lbl}</div><div class="row">${html}</div>`;
panel.innerHTML =
  row(L.shakl, SHAPES.map((s, i) => `<div class="chip" data-k="shape" data-i="${i}">${['🔴', '⭐', '🔔', '❄️', '🎁', '🍪'][i]} ${L.shapes[i] || s}</div>`).join('')) +
  row(L.rang, COLORS.map((c, i) => `<div class="dot" data-k="color" data-i="${i}" style="background:${RANGLAR[c]}"></div>`).join('')) +
  row(L.naqsh, PATTERNS.map((p, i) => `<div class="chip" data-k="pattern" data-i="${i}">${L.pats[i] || p}</div>`).join('')) +
  `<div class="two"><div style="flex:0 0 96px"><div class="lbl">${L.emb.split(' (')[0]}</div><input id="emb" maxlength="2" placeholder="A · ❤️"></div><div style="flex:1"><div class="lbl">${L.tilak}</div><textarea id="txt" maxlength="220" placeholder="${L.bosh}"></textarea></div></div>` +
  `<div class="two"><div class="chip on" data-k="hidden" data-i="0">${L.ism}</div><div class="chip" data-k="hidden" data-i="1">${L.sirli}</div></div>` +
  `<button id="os">${L.os}</button>`;
function mark() { panel.querySelectorAll('[data-k]').forEach(el => { const k = el.dataset.k; el.classList.toggle('on', +el.dataset.i === state[k]); }); }
panel.addEventListener('click', (ev) => { const el = ev.target.closest('[data-k]'); if (!el) return; state[el.dataset.k] = +el.dataset.i; mark(); rebuild(); });
panel.querySelector('#emb').addEventListener('input', (ev) => { state.emblem = ev.target.value.trim().slice(0, 2); rebuild(); });
panel.querySelector('#txt').addEventListener('input', (ev) => { state.text = ev.target.value; });
panel.querySelector('#os').addEventListener('click', () => {
  const txt = state.text.trim(); if (!txt) { panel.querySelector('#txt').focus(); return; }
  const data = { k: 1, shape: SHAPES[state.shape], color: COLORS[state.color], pattern: PATTERNS[state.pattern], emblem: state.emblem, text: txt.slice(0, 220), hidden: state.hidden };
  if (TG && TG.sendData) { TG.sendData(JSON.stringify(data)); } else { alert(JSON.stringify(data)); }
});
mark();

// ---------- 3D ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
const freeH = () => Math.max(160, innerHeight - panel.offsetHeight);
renderer.setSize(innerWidth, freeH()); renderer.domElement.style.position = 'fixed'; renderer.domElement.style.top = '0'; renderer.domElement.style.left = '0';
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.insertBefore(renderer.domElement, panel);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#120d0a');
const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.9;
const camera = new THREE.PerspectiveCamera(34, innerWidth / freeH(), 0.05, 100);
function fitCam() { const h = freeH(); camera.aspect = innerWidth / h; const d = 2.6 + 1.6 * Math.max(0, 520 - h) / 520; camera.position.set(0, 2.0, 2.0 + d); camera.lookAt(0, 2.05, 0); camera.updateProjectionMatrix(); }
fitCam();   // o‘yinchoq bo‘sh joy markazida; joy kichik bo‘lsa kamera uzoqlashadi
const bgMat = new THREE.MeshBasicMaterial({ color: '#2a211c' }); const bg = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 12), bgMat); bg.position.set(0, 1.2, -6); scene.add(bg);
new THREE.TextureLoader().load(`./fon/${XONA}.jpg`, (t) => { t.colorSpace = THREE.SRGBColorSpace; bgMat.map = t; bgMat.color.set('#ffffff'); bgMat.needsUpdate = true; });
scene.add(new THREE.AmbientLight('#6a5a50', 0.9));
const key = new THREE.DirectionalLight('#fff4e0', 2.4); key.position.set(2, 3, 3); scene.add(key);
const rim = new THREE.DirectionalLight('#9fc4ff', 1.2); rim.position.set(-3, 1.5, -2); scene.add(rim);
const warm = new THREE.PointLight('#ffd27a', 6, 8, 1.6); warm.position.set(1.2, 1.2, 1.5); scene.add(warm);
// ignabargli shox (o‘yinchoq osilgan joy)
function canvasTex(w, h, fn, opts = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
let _s = 9301; const rnd = () => { _s = (_s * 9301 + 49297) % 233280; return _s / 233280; }; const rr = (a, b) => a + rnd() * (b - a);
const needleTex = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.lineCap = 'round'; for (let i = 0; i < 500; i++) { const x = rr(0, w), y = rr(0, h), a = rr(-Math.PI, Math.PI), len = rr(16, 36), sh = rr(0.45, 1); g.strokeStyle = `rgba(${Math.round(60 * sh)},${Math.round(150 * sh)},${Math.round(70 * sh)},1)`; g.lineWidth = rr(1.5, 2.6); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); } });
const branch = new THREE.Group(); scene.add(branch);
for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshStandardMaterial({ map: needleTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9, color: new THREE.Color().setHSL(0.33, 0.5, rr(0.18, 0.32)) }));
  m.position.set(rr(-2.6, 2.6), 3.1 + rr(-0.22, 0.22), rr(-0.9, 0.3)); m.rotation.set(rr(-0.7, 0.7), rr(-0.8, 0.8), rr(-1, 1)); branch.add(m); }
for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffd27a', emissiveIntensity: 2.4 })); b.position.set(rr(-2.4, 2.4), 3.05 + rr(-0.18, 0.18), rr(-0.4, 0.35)); branch.add(b); }
// o‘yinchoq
const gold = new THREE.MeshPhysicalMaterial({ color: '#d9b34a', metalness: 1, roughness: 0.25, clearcoat: 0.6 });
function patternTex(kind, base) { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.75)';
  if (kind === 1) for (let x = -w; x < w * 2; x += 44) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 14, 0); g.lineTo(x + 14 - 60, h); g.lineTo(x - 60, h); g.fill(); }
  if (kind === 2) for (let y = 18; y < h; y += 44) for (let x = 18 + ((y / 44) % 2) * 22; x < w; x += 44) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
  if (kind === 3) for (let y = 22; y < h; y += 48) for (let x = 22 + ((y / 48) % 2) * 24; x < w; x += 48) { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 10; const a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } }); }
function ornMaterial(colorName, pattern) { const base = RANGLAR[colorName]; const metal = (colorName === 'oltin' || colorName === 'kumush') ? 1.0 : 0.6;
  return new THREE.MeshPhysicalMaterial({ color: pattern ? '#ffffff' : base, map: pattern ? patternTex(pattern, base) : null, metalness: pattern ? metal * 0.6 : metal, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2 }); }
function starGeo(ro, ri, depth) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const rad = i % 2 ? ri : ro; const a = Math.PI / 2 + i * Math.PI / 5; i ? s.lineTo(Math.cos(a) * rad, Math.sin(a) * rad) : s.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); } s.closePath(); const ge = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * 0.5, bevelSize: ro * 0.08, bevelSegments: 3 }); ge.center(); return ge; }
function monogramSprite(text) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.font = '170px -apple-system, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 14; g.fillStyle = '#fff'; g.fillText(text, 128, 140); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); }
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

function ornamentMesh(shape, colorName, pattern, emblem) {
  const g = new THREE.Group(); const mt = ornMaterial(colorName, pattern); let DEC = null, ROT = 0;
  const capFn = (y, r) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, r * 1.4, 16), gold); c.position.y = y; g.add(c); const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, r * 0.22, 8, 20), gold); ring.position.y = y + r * 1.3; g.add(ring); };
  if (shape === 'shar') { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), mt); g.add(m); capFn(1.02, 0.17); DEC = [m, [0, 0, 1], 1.0]; }
  else if (shape === 'yulduz') { const m = new THREE.Mesh(starGeo(1.15, 0.52, 0.32), mt); g.add(m); capFn(1.17, 0.14); DEC = [m, [0, -0.08, 0.3], 0.9]; }
  else if (shape === 'qongiroq') { const pts = []; for (let i = 0; i <= 32; i++) { const t = i / 32; const y = 1 - t * 1.95; let r = t < 0.35 ? Math.sin(t / 0.35 * Math.PI / 2) * 0.72 : 0.72 + (t - 0.35) * 0.55; if (t > 0.9) r += (t - 0.9) * 2.2; pts.push(new THREE.Vector2(r, y)); } pts.push(new THREE.Vector2(0.9, -0.95)); pts.push(new THREE.Vector2(0, -0.95));
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), mt); g.add(m); capFn(1.05, 0.16); DEC = [m, [0, -0.25, 0.85], 0.8]; const cl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), gold); cl.position.y = -1.0; g.add(cl); }
  else if (shape === 'qorparcha') { const d = 0.14; const armGeo = new THREE.BoxGeometry(0.15, 1.2, d); armGeo.translate(0, 0.6, 0); const twigGeo = new THREE.BoxGeometry(0.1, 0.45, d); twigGeo.translate(0, 0.225, 0);
    for (let i = 0; i < 6; i++) { const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 3; g.add(arm); arm.add(new THREE.Mesh(armGeo, mt)); for (const off of [0.5, 0.85]) for (const s of [-1, 1]) { const tw = new THREE.Mesh(twigGeo, mt); tw.position.y = off; tw.rotation.z = s * 0.95; arm.add(tw); } }
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, d * 1.3, 6), mt); hex.rotation.x = Math.PI / 2; g.add(hex); capFn(1.2, 0.13); DEC = [hex, [0, 0, 0.12], 0.55]; }
  else if (shape === 'sovga') { const box = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 1.7), mt); box.position.y = -0.2; g.add(box); DEC = [box, [0.52, -0.42, 0.86], 0.6]; const lid = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.32, 1.85), mt); lid.position.y = 0.7; g.add(lid);
    const rb = new THREE.MeshPhysicalMaterial({ color: (colorName === 'oltin' || colorName === 'kumush') ? '#c81a2e' : '#f0d060', metalness: 0.5, roughness: 0.3, clearcoat: 0.8 });
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.92, 1.86), rb); r1.position.y = 0.05; g.add(r1); const r2 = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.92, 0.34), rb); r2.position.y = 0.05; g.add(r2); }
  else { const bm = new THREE.MeshPhysicalMaterial({ color: pattern ? '#ffffff' : '#b5692c', map: pattern ? patternTex(pattern, '#b5692c') : null, roughness: 0.75, clearcoat: 0.2 });
    for (const [x, y, r] of [[0, 0.75, 0.46], [0, -0.05, 0.5], [0.52, 0.3, 0.2], [-0.52, 0.3, 0.2], [0.35, -0.75, 0.28], [-0.35, -0.75, 0.28]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), bm); m.position.set(x, y, 0); m.scale.z = 0.5; g.add(m); if (y === -0.05) DEC = [m, [0, -0.05, 0.26], 0.55]; }
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.75, 4, 12), bm); arm.position.set(0.42, 0.28, 0); arm.rotation.z = Math.PI / 2 - 0.35; arm.scale.z = 0.6; g.add(arm); const arm2 = arm.clone(); arm2.position.x = -0.42; arm2.rotation.z = -(Math.PI / 2 - 0.35); g.add(arm2);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.6, 4, 12), bm); leg.position.set(0.28, -0.6, 0); leg.rotation.z = 0.35; leg.scale.z = 0.6; g.add(leg); const leg2 = leg.clone(); leg2.position.x = -0.28; leg2.rotation.z = -0.35; g.add(leg2);
    const ic = new THREE.MeshPhysicalMaterial({ color: '#fff8f0', roughness: 0.4, clearcoat: 0.6 }); for (const [x, y] of [[-0.14, 0.86], [0.14, 0.86]]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), ic); e.position.set(x, y, 0.25); g.add(e); }
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 24, Math.PI), ic); mouth.position.set(0, 0.62, 0.25); mouth.rotation.z = Math.PI; g.add(mouth);
    for (const y of [0.1, -0.2]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), ornMaterial(colorName, 0)); b.position.set(0, y, 0.27); g.add(b); } capFn(1.25, 0.12); }
  if (emblem && DEC) { try { emblemDecal(DEC[0], emblem, DEC[1], DEC[2], g); } catch (e) { console.warn('dekal', e); } }
  if (ROT) g.rotation.y = ROT;
  return g;
}
let orn = null;
const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6), new THREE.MeshStandardMaterial({ color: '#c9a24a', metalness: 0.8, roughness: 0.3 })); hook.position.set(0, 2.75, 0); scene.add(hook);
function rebuild() {
  if (orn) { scene.remove(orn); orn.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose(); if (o.material) o.material.dispose(); }); }
  orn = ornamentMesh(SHAPES[state.shape], COLORS[state.color], state.pattern, state.emblem); orn.position.set(0, 2.0, 0); orn.scale.set(0.34, 0.34, 0.34); scene.add(orn);
}
rebuild();
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, freeH() / 2), 0.28, 0.5, 0.9)); composer.addPass(new OutputPass());
addEventListener('resize', () => { renderer.setSize(innerWidth, freeH()); composer.setSize(innerWidth, freeH()); fitCam(); });
setTimeout(() => { renderer.setSize(innerWidth, freeH()); composer.setSize(innerWidth, freeH()); fitCam(); }, 400);
// sudrash → o‘yinchoq aylanadi
let drag = null, rotV = 0.6, rotY = 0; const el = renderer.domElement;
el.addEventListener('pointerdown', (ev) => { drag = { x: ev.clientX }; el.setPointerCapture(ev.pointerId); });
el.addEventListener('pointermove', (ev) => { if (!drag) return; rotV = (ev.clientX - drag.x) * 0.6; rotY += (ev.clientX - drag.x) * 0.012; drag.x = ev.clientX; });
el.addEventListener('pointerup', () => { drag = null; });
let last = performance.now();
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!drag) { rotY += rotV * dt; rotV += (0.6 - rotV) * 0.03; } if (orn) { orn.rotation.y = rotY; orn.position.y = 2.0 + Math.sin(now / 900) * 0.03; } composer.render(); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
setTimeout(() => { const l = document.getElementById('load'); if (l) { l.style.opacity = 0; setTimeout(() => l.remove(), 500); } }, 300);
window.__ready = 1;
