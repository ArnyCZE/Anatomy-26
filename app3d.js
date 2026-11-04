import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const MODEL_URL = 'https://cdn.jsdelivr.net/gh/SampleSize1/Bone-Atlas@main/skeleton.glb';
const MODEL_SIZE = 5602552;
const B = window.BONES;
const $ = s => document.querySelector(s);
const P = $('#panelBody');
const HIDDEN_KINDS = ['malleus', 'incus', 'stapes', 'tooth'];
const HARD_KINDS = ['ethmoid', 'vomer', 'palatine', 'concha', 'lacrimal', 'sesamoid', 'costcart'];

/* ---------- stav ---------- */
const LS_SET = 'anat3d-set', LS_ST = 'anat3d-stats';
function load(k, def) { try { return Object.assign(def, JSON.parse(localStorage.getItem(k) || '{}')); } catch (e) { return def; } }
const S = { mode: 'browse', region: 'all', view: 0, sel: null, quiz: null, marks: {}, hidden: new Set(),
  set: load(LS_SET, { lang: 'both', len: 10, hard: false }) };
let stats = load(LS_ST, {});
const saveSet = () => { try { localStorage.setItem(LS_SET, JSON.stringify(S.set)); } catch (e) {} };
const saveStats = () => { try { localStorage.setItem(LS_ST, JSON.stringify(stats)); } catch (e) {} };

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fold = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const normAns = s => fold(s).replace(/\(.*?\)/g, ' ').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(os|ossa|kost) /, '');
function lev(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

/* ---------- scéna ---------- */
const stage = $('#stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.insertBefore(renderer.domElement, stage.firstChild);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.005, 50);
scene.add(camera);
scene.add(new THREE.HemisphereLight(0xffffff, 0x2a3440, 1.15));
const keyL = new THREE.DirectionalLight(0xffffff, 1.7);
const keyT = new THREE.Object3D();
camera.add(keyL); camera.add(keyT);
keyL.position.set(0.6, 0.9, 0.4); keyT.position.set(0, 0, -1); keyL.target = keyT;
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.12; controls.rotateSpeed = 0.8; controls.screenSpacePanning = true;

function resize() {
  const w = stage.clientWidth || 1, h = stage.clientHeight || 1;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
resize();

const mat = (c, e, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: c, emissive: e || 0x000000, roughness: 0.62, metalness: 0 }, extra || {}));
const M = {
  base: mat(0xe6d8bc),
  dim: mat(0xe6d8bc, 0, { transparent: true, opacity: 0.1, depthWrite: false }),
  sel: mat(0x7cc4ff, 0x123a66),
  tgt: mat(0xffffff, 0xff8c1a),
  ok: mat(0x4fd88a, 0x0b4022),
  bad: mat(0xff6a5a, 0x5a0d06)
};

/* ---------- data z modelu ---------- */
const bones = [];      // { mesh, name, kind, c, right }
const KINDS = {};      // key → { key, cz, lat, r, info, bones: [] }
let ALL = null, H = 1, UP = new THREE.Vector3(0, 1, 0), FRONT = new THREE.Vector3(0, 0, 1), RIGHT = new THREE.Vector3(-1, 0, 0), CENTER = new THREE.Vector3();

function meshName(o) {
  let n = o.name || '';
  if ((!n || /^(mesh|primitive|object)?[_ ]?\d*$/i.test(n)) && o.parent) n = o.parent.name || n;
  return n;
}

function onModel(gltf) {
  const root = gltf.scene;
  scene.add(root);
  root.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3());
  if (size.z > size.y * 1.4) { root.rotation.x = -Math.PI / 2; root.updateMatrixWorld(true); box = new THREE.Box3().setFromObject(root); size = box.getSize(new THREE.Vector3()); }
  H = size.y; CENTER = box.getCenter(new THREE.Vector3()); ALL = box.clone();
  const latAxis = size.x >= size.z ? 'x' : 'z', depAxis = latAxis === 'x' ? 'z' : 'x';
  const meshes = [];
  root.traverse(o => { if (o.isMesh) meshes.push(o); });
  meshes.forEach(m => {
    const bb = new THREE.Box3().setFromObject(m), c = bb.getCenter(new THREE.Vector3());
    const frac = (c.y - box.min.y) / H, side = Math.abs(c[latAxis] - CENTER[latAxis]) / H;
    const pos = { frac, side, foot: frac < 0.075, hand: side > 0.12 && frac > 0.3 && frac < 0.53 };
    const name = meshName(m);
    const k = B.classify(name, pos);
    m.material = M.base; m.userData.boneIdx = bones.length;
    const b = { mesh: m, name, kind: k.key, c, box: bb, frac };
    bones.push(b);
    if (!KINDS[k.key]) KINDS[k.key] = Object.assign({}, k, { bones: [] });
    KINDS[k.key].bones.push(b);
  });
  // kde je předek: čéška leží před stehenní kostí
  const avg = key => { const k = KINDS[key]; if (!k) return null; const v = new THREE.Vector3(); k.bones.forEach(b => v.add(b.c)); return v.multiplyScalar(1 / k.bones.length); };
  let sign = 0;
  const pa = avg('patella'), fe = avg('femur'), st = avg('sternum') || avg('manubrium'), th = avg('thoracic');
  if (pa && fe) sign = Math.sign(pa[depAxis] - fe[depAxis]);
  if (!sign && st && th) sign = Math.sign(st[depAxis] - th[depAxis]);
  if (!sign) sign = 1;
  FRONT = new THREE.Vector3(); FRONT[depAxis] = sign;
  RIGHT = new THREE.Vector3().crossVectors(FRONT, UP).normalize();
  bones.forEach(b => { b.right = b.c.clone().sub(CENTER).dot(RIGHT) > 0.004 * H; });
  $('#loading').hidden = true;
  fitTo(ALL, 0, false);
  setMode('browse');
}
function onFail(err) {
  console.error(err);
  $('#loading').innerHTML = `<div class="ld-box"><b style="color:var(--bad)">3D model se nepodařilo načíst.</b><p class="small">Zkontroluj připojení k internetu a obnov stránku. Mezitím můžeš použít <a href="svaly.html" style="color:var(--acc)">2D verzi</a>.</p></div>`;
  P.innerHTML = '<p class="hint">Model se nenačetl.</p>';
}

const loader = new GLTFLoader();
loader.setDRACOLoader(new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/'));
loader.setMeshoptDecoder(MeshoptDecoder);
loader.load(MODEL_URL, onModel, e => {
  const pct = Math.min(99, Math.round(100 * e.loaded / (e.total || MODEL_SIZE)));
  $('#ldBar').style.width = pct + '%'; $('#ldTxt').textContent = pct + ' %';
}, onFail);

/* ---------- kamera ---------- */
const VIEWS = [['Zepředu', 0], ['Zboku', 90], ['Zezadu', 180], ['Zboku', 270]];
let tween = null;
function viewDir(i) {
  const a = VIEWS[i][1] * Math.PI / 180;
  return FRONT.clone().multiplyScalar(Math.cos(a)).add(RIGHT.clone().multiplyScalar(-Math.sin(a))).normalize();
}
function fitTo(box, viewIdx, animate = true, dir) {
  if (!box) return;
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  const R = Math.max(s.length() / 2, 0.01);
  const vf = camera.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  const dist = R / Math.sin(Math.min(vf, hf) / 2) * 0.82;
  const d = dir || viewDir(viewIdx == null ? S.view : viewIdx);
  const to = c.clone().add(d.multiplyScalar(dist));
  camera.near = dist / 100; camera.far = dist * 20; camera.updateProjectionMatrix();
  if (!animate) { camera.position.copy(to); controls.target.copy(c); controls.update(); return; }
  tween = { t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), p1: to, q1: c };
}
function boxOf(list) {
  const bx = new THREE.Box3();
  list.forEach(b => bx.union(b.box));
  return bx;
}
function regionBones(r) {
  if (r === 'all') return bones;
  const list = bones.filter(b => KINDS[b.kind].r === r);
  if (['hk', 'ruka', 'dk', 'noha'].includes(r)) { const one = list.filter(b => b.right); if (one.length) return one; }
  return list;
}
function focusKind(key) {
  const k = KINDS[key]; if (!k) return;
  let list = k.bones.filter(b => b.right); if (!list.length) list = k.bones;
  const bx = boxOf(list), c = bx.getCenter(new THREE.Vector3()), s = bx.getSize(new THREE.Vector3());
  const m = Math.max(s.x, s.y, s.z, 0.03 * H) * 1.6;
  const big = new THREE.Box3().setFromCenterAndSize(c, new THREE.Vector3(m, m, m));
  // dívej se ze strany, kde kost je (pravá strana těla → trochu zprava)
  const out = c.clone().sub(CENTER); out.y = 0;
  let dir = viewDir(S.view);
  if (['hk', 'ruka', 'noha', 'dk'].includes(k.r) && out.length() > 0.02 * H) dir = dir.add(out.normalize().multiplyScalar(0.35)).normalize();
  fitTo(big, null, true, dir);
}

/* ---------- vykreslení stavu ---------- */
function paint() {
  const reg = S.region;
  bones.forEach(b => {
    const k = KINDS[b.kind];
    b.mesh.visible = !S.hidden.has(b.mesh.userData.boneIdx);
    const st = S.marks[b.kind];
    if (st) b.mesh.material = M[st];
    else if (reg !== 'all' && k.r !== reg) b.mesh.material = M.dim;
    else b.mesh.material = M.base;
    b.mesh.renderOrder = b.mesh.material === M.dim ? 1 : 0;
  });
  $('#btnUnhide').hidden = !S.hidden.size;
  $('#btnHide').hidden = !(S.mode === 'browse' && S.sel);
}
function pickable() { return bones.filter(b => b.mesh.visible && b.mesh.material !== M.dim).map(b => b.mesh); }

let lastT = performance.now();
function loop(t) {
  requestAnimationFrame(loop);
  if (tween) {
    let k = Math.min(1, (t - tween.t0) / 520); k = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    camera.position.lerpVectors(tween.p0, tween.p1, k); controls.target.lerpVectors(tween.q0, tween.q1, k);
    if (k >= 1) tween = null;
  }
  M.tgt.emissiveIntensity = 0.55 + 0.45 * Math.sin(t / 170);
  controls.update();
  renderer.render(scene, camera);
  lastT = t;
}
requestAnimationFrame(loop);

/* ---------- ťuknutí ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now(), n: (down && down.n || 0) + 1 }; tween = null; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t;
  down = null;
  if (moved > 7 || dt > 600) return;
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(pickable(), false)[0];
  const b = hit ? bones[hit.object.userData.boneIdx] : null;
  onTap(b);
});
function onTap(b) {
  if (S.mode === 'browse') { S.sel = b ? b.kind : null; S.selBone = b ? b.mesh.userData.boneIdx : null; S.marks = {}; if (b) S.marks[b.kind] = 'sel'; paint(); browsePanel(); return; }
  const q = S.quiz;
  if (!q || q.done || q.answered || q.mode !== 'find' || !b) return;
  answer(b.kind === q.list[q.i], b.kind);
}

/* ---------- ovládání ---------- */
$('#chips').addEventListener('click', e => {
  const btn = e.target.closest('button'); if (!btn || !bones.length) return;
  S.region = btn.dataset.r;
  document.querySelectorAll('#chips button').forEach(x => x.classList.toggle('on', x === btn));
  S.hidden.clear();
  fitTo(S.region === 'all' ? ALL : boxOf(regionBones(S.region)));
  if (S.mode === 'browse') { paint(); browsePanel(); } else setMode(S.mode);
});
$('#btnView').onclick = () => {
  S.view = (S.view + 1) % VIEWS.length; $('#btnView').textContent = VIEWS[S.view][0];
  fitTo(S.region === 'all' ? ALL : boxOf(regionBones(S.region)));
};
$('#btnCenter').onclick = () => fitTo(S.region === 'all' ? ALL : boxOf(regionBones(S.region)));
$('#btnHide').onclick = () => { if (S.selBone != null) S.hidden.add(S.selBone); S.sel = null; S.marks = {}; paint(); browsePanel(); };
$('#btnUnhide').onclick = () => { S.hidden.clear(); paint(); };
$('#modeTabs').addEventListener('click', e => { const b = e.target.closest('button[data-m]'); if (b && bones.length) setMode(b.dataset.m); });
$('#btnSettings').onclick = openSettings;

function lbl(k, lang) {
  lang = lang || S.set.lang;
  if (lang === 'cz') return k.cz;
  if (lang === 'lat') return `<i>${k.lat}</i>`;
  return `${k.cz} <span class="lat">${k.lat}</span>`;
}
const known = () => Object.keys(KINDS).filter(k => (stats[k] || {}).streak >= 2).length;

/* ---------- Prohlížet ---------- */
function setMode(m) {
  S.mode = m;
  document.querySelectorAll('#modeTabs button[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === m));
  if (S.quiz) { clearTimeout(S.quiz.t); clearInterval(S.quiz.clock); }
  S.quiz = null; S.marks = {}; S.sel = null; S.selBone = null;
  paint();
  if (m === 'browse') browsePanel(); else startQuiz(m);
}
function browsePanel() {
  const k = S.sel && KINDS[S.sel];
  if (!k) {
    P.innerHTML = `<p class="hint">Ťukni na kost. Jedním prstem otáčíš, dvěma přibližuješ a posouváš. Nahoře vybereš část těla – zkoušení se pak týká jen jí.</p>
      <p class="small">V modelu: ${bones.length} kostí · zvládnuto ${known()} / ${quizKinds().length} druhů</p>`;
    return;
  }
  const pair = k.bones.some(b => b.right) && k.bones.some(b => !b.right);
  P.innerHTML = `<div class="card"><div class="eyebrow">${B.REG[k.r] || ''}${pair ? ' · párová' : ''}${k.bones.length > 2 ? ' · ' + k.bones.length + '×' : ''}</div>
    <h2>${k.cz}</h2><div class="latin">${k.lat}</div>
    ${k.info ? `<p>${k.info}</p>` : ''}${k.unknown ? '<p class="small">Název je převzatý přímo z 3D modelu.</p>' : ''}</div>`;
}

/* ---------- kvízy ---------- */
function quizKinds() {
  return Object.values(KINDS).filter(k => (S.region === 'all' || k.r === S.region) && !HIDDEN_KINDS.includes(k.key) && (S.set.hard || !HARD_KINDS.includes(k.key)) && !k.unknown);
}
function weight(id) { const s = stats[id] || { ok: 0, bad: 0, streak: 0 }; return Math.max(0.25, 1 + 2 * s.bad / (1 + s.ok) - 0.2 * Math.min(s.streak, 4)); }
function pickList(items, n) {
  const arr = items.map(k => ({ id: k.key, w: weight(k.key) * (0.6 + Math.random() * 0.8) })), out = [];
  while (out.length < n && arr.length) {
    let r = Math.random() * arr.reduce((a, b) => a + b.w, 0), i = 0;
    while (i < arr.length - 1 && r > arr[i].w) { r -= arr[i].w; i++; }
    out.push(arr[i].id); arr.splice(i, 1);
  }
  return out;
}
function startQuiz(mode, ids) {
  const items = ids ? ids.map(i => KINDS[i]) : quizKinds();
  if (!items.length) { P.innerHTML = '<p class="hint">V této části nejsou žádné kosti ke zkoušení.</p>'; return; }
  const n = ids ? items.length : (S.set.len === 'all' ? items.length : Math.min(+S.set.len || 10, items.length));
  if (S.quiz) { clearTimeout(S.quiz.t); clearInterval(S.quiz.clock); }
  S.quiz = { mode, list: ids ? shuffle(ids) : pickList(items, n), i: 0, score: 0, streak: 0, best: 0, wrong: [], done: false, t0: Date.now() };
  S.quiz.clock = setInterval(() => { const el = $('#qtime'); if (el) el.textContent = fmtT(); }, 1000);
  ask();
}
const fmtT = () => { const s = Math.floor((Date.now() - S.quiz.t0) / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const head = () => { const q = S.quiz; return `<div class="qhead"><span>KOLO ${q.i + 1} / ${q.list.length}</span><span>✔ ${q.score}</span><span>🔥 ${q.streak}</span><span id="qtime">${fmtT()}</span></div>`; };
function options(k) {
  const same = Object.values(KINDS).filter(x => x.key !== k.key && !x.unknown && !HIDDEN_KINDS.includes(x.key) && x.cz !== k.cz);
  const reg = shuffle(same.filter(x => x.r === k.r)), oth = shuffle(same.filter(x => x.r !== k.r));
  const ds = reg.slice(0, 3); while (ds.length < 3 && oth.length) ds.push(oth.shift());
  return shuffle([k].concat(ds));
}
function optLabel(k) { return S.set.lang === 'cz' ? k.cz : S.set.lang === 'lat' ? k.lat : `${k.cz}<i>${k.lat}</i>`; }
function ask() {
  const q = S.quiz, id = q.list[q.i], k = KINDS[id];
  q.answered = false; S.marks = {};
  if (q.mode === 'find') {
    paint();
    fitTo(S.region === 'all' ? ALL : boxOf(regionBones(S.region)));
    const nm = S.set.lang === 'cz' ? k.cz : S.set.lang === 'lat' ? k.lat : `${k.cz}<i>${k.lat}</i>`;
    P.innerHTML = head() + `<div class="eyebrow">Najdi a ťukni</div><div class="pname">${nm}</div><div class="fb" id="fb"></div>
      <div class="row"><button class="btn" id="bSkip">Nevím</button><button class="btn primary" id="bNext" hidden>Další ›</button></div>`;
  } else {
    S.marks[id] = 'tgt'; paint(); focusKind(id);
    if (q.mode === 'name') {
      P.innerHTML = head() + `<div class="eyebrow">Co svítí?</div>
        <div class="opts" id="opts">${options(k).map(o => `<button class="opt" data-id="${o.key}">${optLabel(o)}</button>`).join('')}</div>
        <div class="fb" id="fb"></div><div class="row"><button class="btn primary" id="bNext" hidden>Další ›</button></div>`;
      $('#opts').addEventListener('click', e => {
        const b = e.target.closest('.opt'); if (!b || q.answered) return;
        const ok = b.dataset.id === id;
        document.querySelectorAll('#opts .opt').forEach(x => { if (x.dataset.id === id) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        answer(ok, null);
      });
    } else {
      P.innerHTML = head() + `<div class="eyebrow">Napiš název (latinsky nebo česky)</div>
        <form class="typein" id="tf" autocomplete="off"><input id="ti" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="např. os lunatum"><button class="btn primary" style="flex:0 0 auto">OK</button></form>
        <div class="fb" id="fb"></div>
        <div class="row"><button class="btn" id="bHint">Nápověda</button><button class="btn" id="bSkip">Nevím</button><button class="btn primary" id="bNext" hidden>Další ›</button></div>`;
      $('#tf').addEventListener('submit', e => {
        e.preventDefault(); if (q.answered) return;
        const a = normAns($('#ti').value); if (!a) return;
        const paren = (k.cz.match(/\((.*?)\)/) || [])[1];
        const cands = [k.lat, k.cz, paren].filter(Boolean).map(normAns).filter(Boolean);
        let best = 99, bestLen = 9; cands.forEach(c => { const d = lev(a, c); if (d < best) { best = d; bestLen = c.length; } });
        const ok = best <= (bestLen <= 6 ? 1 : 2);
        answer(ok, null, ok && best > 0 ? ' (malý překlep)' : '');
      });
      $('#bHint').onclick = () => { const L = k.lat; $('#fb').innerHTML = `Začíná na: <b>${L.slice(0, Math.max(2, Math.ceil(L.length / 3)))}…</b> (${L.length} znaků)`; };
      setTimeout(() => { const i = $('#ti'); if (i && matchMedia('(hover: hover)').matches) i.focus(); }, 60);
    }
  }
  const sk = $('#bSkip'); if (sk) sk.onclick = () => answer(false, null);
  $('#bNext').onclick = nextQ;
}
function answer(ok, picked, note) {
  const q = S.quiz, id = q.list[q.i], k = KINDS[id];
  if (q.answered) return; q.answered = true;
  const s = stats[id] || (stats[id] = { ok: 0, bad: 0, streak: 0 });
  if (ok) { s.ok++; s.streak++; q.score++; q.streak++; q.best = Math.max(q.best, q.streak); }
  else { s.bad++; s.streak = 0; q.streak = 0; q.wrong.push(id); }
  saveStats();
  S.marks = {};
  if (!ok && picked && KINDS[picked]) S.marks[picked] = 'bad';
  S.marks[id] = 'ok';
  paint();
  if (!ok && q.mode === 'find') focusKind(id);
  const qh = P.querySelector('.qhead'); if (qh) qh.outerHTML = head();
  let txt = ok ? `<span class="good">Správně!</span> ${lbl(k, 'both')}${note || ''}` : '<span class="badt">Špatně.</span> ';
  if (!ok) { if (picked && KINDS[picked]) txt += `Ťukl jsi na: ${lbl(KINDS[picked], 'both')}. `; txt += `Správně: ${lbl(k, 'both')}`; }
  $('#fb').innerHTML = txt;
  ['bSkip', 'bHint'].forEach(i => { const e = document.getElementById(i); if (e) e.hidden = true; });
  $('#bNext').hidden = false;
  if (ok) q.t = setTimeout(nextQ, 1200);
}
function nextQ() {
  const q = S.quiz; if (!q || q.done) return;
  clearTimeout(q.t); q.i++;
  if (q.i >= q.list.length) return results();
  ask();
}
function results() {
  const q = S.quiz; q.done = true; clearInterval(q.clock);
  S.marks = {}; paint(); fitTo(S.region === 'all' ? ALL : boxOf(regionBones(S.region)));
  const pct = Math.round(100 * q.score / q.list.length), wrongU = Array.from(new Set(q.wrong));
  P.innerHTML = `<div class="res"><div class="eyebrow">Konec kola · ${fmtT()}</div><h2>${pct >= 90 ? '🏆' : pct >= 70 ? '👍' : '💪'} ${q.score} / ${q.list.length} (${pct} %)</h2>
    <div class="small">Nejdelší série: ${q.best} · zvládnuto ${known()} druhů kostí</div>
    ${wrongU.length ? `<div class="wrong"><b>Chyby:</b><ul>${wrongU.map(i => `<li>${KINDS[i].cz} – <i>${KINDS[i].lat}</i></li>`).join('')}</ul></div>` : '<p>Bez jediné chyby! 🎉</p>'}
    <div class="row"><button class="btn primary" id="bAgain">Nové kolo</button>${wrongU.length ? '<button class="btn" id="bWrong">Procvičit chyby</button>' : ''}</div></div>`;
  $('#bAgain').onclick = () => startQuiz(q.mode);
  if (wrongU.length) $('#bWrong').onclick = () => startQuiz(q.mode, wrongU);
}

/* ---------- nastavení ---------- */
function openSheet(html, after) { $('#sheetCard').innerHTML = html; $('#sheet').classList.remove('hidden'); if (after) after(); }
function closeSheet() { $('#sheet').classList.add('hidden'); }
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
function segHtml(key, opts) {
  return `<div class="seg" data-key="${key}">${opts.map(([v, t]) => `<button data-val="${v}" class="${String(S.set[key]) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
}
function openSettings() {
  const unk = bones.filter(b => KINDS[b.kind].unknown);
  openSheet(`<h3>Nastavení</h3>
    <label>Názvy v otázkách</label>${segHtml('lang', [['cz', 'Česky'], ['lat', 'Latinsky'], ['both', 'Obojí']])}
    <label>Délka kola</label>${segHtml('len', [[10, '10'], [20, '20'], ['all', 'Vše']])}
    <label>Těžko viditelné kosti (čichová, radličná, patrová…)</label>${segHtml('hard', [['false', 'Vynechat'], ['true', 'Zkoušet']])}
    <div class="row"><button class="btn" id="bReset">Vymazat statistiky</button><button class="btn primary" id="bClose">Hotovo</button></div>
    <label>Model</label><div class="small">${bones.length} kostí, ${Object.keys(KINDS).length} druhů${unk.length ? `, ${unk.length} nerozpoznaných – <a href="#" id="bDiag" style="color:var(--acc)">ukázat</a>` : ''}</div>
    <div class="credit">3D model: <a href="https://github.com/Z-Anatomy" target="_blank" rel="noopener">Z-Anatomy</a>, založeno na
      <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/" target="_blank" rel="noopener">BodyParts3D</a> © The Database Center for Life Science,
      licence <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>; soubor z projektu
      <a href="https://github.com/SampleSize1/Bone-Atlas" target="_blank" rel="noopener">Bone Atlas</a>. Vykresluje <a href="https://threejs.org" target="_blank" rel="noopener">three.js</a>.</div>`, () => {
    document.querySelectorAll('#sheetCard .seg[data-key]').forEach(seg => seg.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const key = seg.dataset.key, v = b.dataset.val;
      S.set[key] = key === 'hard' ? v === 'true' : (key === 'len' && v !== 'all') ? +v : v;
      seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      saveSet();
    }));
    $('#bReset').onclick = () => { if (confirm('Opravdu vymazat statistiky?')) { stats = {}; saveStats(); closeSheet(); if (S.mode === 'browse') browsePanel(); } };
    $('#bClose').onclick = () => { closeSheet(); if (S.mode !== 'browse') startQuiz(S.mode); };
    const d = $('#bDiag');
    if (d) d.onclick = e => { e.preventDefault(); d.outerHTML = `<div class="diag">${unk.map(b => b.name).join('\n')}</div>`; };
  });
}
