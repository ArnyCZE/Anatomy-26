'use strict';
/* XR18 Pult – ovládací plocha pro iPad */

const $ = s => document.querySelector(s);
function el(tag, cls, txt) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  return e;
}

/* ---------- převody hodnot XR18 ---------- */
const clamp01 = x => Math.max(0, Math.min(1, x));
const faderToDb = w => (w >= 1 ? 10 : w >= 0.5 ? w * 40 - 30 : w >= 0.25 ? w * 80 - 50 : w >= 0.0625 ? w * 160 - 70 : w > 0 ? w * 480 - 90 : -Infinity);
const dbToFader = db => (db >= 10 ? 1 : db >= -10 ? (db + 30) / 40 : db >= -30 ? (db + 50) / 80 : db >= -60 ? (db + 70) / 160 : db > -90 ? (db + 90) / 480 : 0);
const fmtDb = db => (db === -Infinity || db <= -89.5 ? '-∞' : (db > 0.04 ? '+' : '') + db.toFixed(1).replace('.', ','));
const wToHz = w => 20 * Math.pow(1000, w);
const hzToW = hz => clamp01(Math.log(hz / 20) / Math.log(1000));
const fmtHz = hz => (hz >= 1000 ? (hz / 1000).toFixed(hz >= 10000 ? 1 : 2).replace('.', ',') + ' kHz' : Math.round(hz) + ' Hz');
const wToG = w => w * 30 - 15;
const gToW = g => clamp01((g + 15) / 30);
const wToQ = w => 0.3 * Math.pow(10 / 0.3, 1 - w);
const qToW = q => clamp01(1 - Math.log(q / 0.3) / Math.log(10 / 0.3));
const hpfHz = w => 20 * Math.pow(20, w);
const hpfW = hz => clamp01(Math.log(hz / 20) / Math.log(20));
const num1 = x => x.toFixed(1).replace('.', ',');
const RATIOS = ['1.1', '1.3', '1.5', '2', '2.5', '3', '4', '5', '7', '10', '20', '100'];
const EQTYPES = ['LCut', 'LShv', 'PEQ', 'VEQ', 'HShv', 'HCut'];
const FXNAMES = ['HALL', 'AMBI', 'RPLT', 'ROOM', 'CHAM', 'PLAT', 'VREV', 'VRM', 'GATE', 'RVRS', 'DLY', '3TAP', '4TAP', 'CRS', 'FLNG', 'PHAS', 'DIMC', 'FILT', 'ROTA', 'PAN', 'SUB', 'D/RV', 'CR/R', 'FL/R', 'D/CR', 'D/FL', 'MODD', 'GEQ2', 'GEQ', 'TEQ2', 'TEQ', 'DES2', 'DES', 'P1A2', 'P1A', 'PQ5S', 'PQ5', 'WAVD', 'LIM', 'CMB2', 'CMB', 'FAC2', 'FAC1M', 'FAC', 'LEC2', 'LEC', 'ULC2', 'ULC', 'ENH2', 'ENH', 'EXC2', 'EXC', 'IMG', 'EDI', 'SON', 'AMP2', 'AMP', 'DRV2', 'DRV', 'PIT2', 'PIT'];
const COLORS = ['#6b7079', '#e5484d', '#3fb950', '#e3b341', '#4c8dff', '#d46cc8', '#2bc4d8', '#e6e6e6'];
const BANDCOL = ['#ff6b6b', '#ffb347', '#ffe066', '#69db7c', '#4dabf7', '#b197fc'];

/* ---------- stav ---------- */
const S = {
  cache: {}, cfg: null, strips: [], byId: {}, sel: null, tab: {}, steps: [], step: -1,
  notches: [], auto: false, listen: { on: false }, fb: new Map(), status: {}, urls: [],
  dragging: new Set(), eqBand: {}, editProgram: false, draft: null
};
const watchers = new Map();
function watch(a, fn) {
  let s = watchers.get(a);
  if (!s) watchers.set(a, (s = new Set()));
  s.add(fn);
  fn(S.cache[a]);
  return () => s.delete(fn);
}
function notify(a) {
  const s = watchers.get(a);
  if (s) for (const f of s) f(S.cache[a]);
}
const val = a => S.cache[a];

/* ---------- spojení s notebookem (WebSocket) ---------- */
let ws = null;
const pend = new Map();
let flushT = null;
function wsSend(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
function flush() {
  flushT = null;
  if (!pend.size) return;
  wsSend({ k: 'set', l: [...pend.values()] });
  pend.clear();
}
function setLocal(a, t, v) {
  if (t === 'f') v = clamp01(v);
  S.cache[a] = v;
  notify(a);
  pend.set(a, [a, t, v]);
  if (!flushT) flushT = setTimeout(flush, 12);
}
function connect() {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  ws.onopen = () => { $('#offline').hidden = true; };
  ws.onclose = () => {
    $('#offline').hidden = false;
    S.status = Object.assign({}, S.status, { connected: false });
    setConn();
    setTimeout(connect, 1000);
  };
  ws.onerror = () => {};
  ws.onmessage = e => {
    let m;
    try { m = JSON.parse(e.data); } catch (err) { return; }
    onMsg(m);
  };
}

function onMsg(m) {
  switch (m.type) {
    case 'init':
      S.cache = m.cache || {};
      S.cfg = m.cfg;
      S.strips = m.cfg.strips;
      S.byId = Object.fromEntries(S.strips.map(s => [s.id, s]));
      S.steps = m.steps; S.step = m.step;
      S.notches = m.notches || []; S.auto = !!m.auto;
      S.listen = m.listen || { on: false };
      S.status = m.status || {};
      S.urls = m.urls || [];
      S.fb = new Map((m.fb || []).map(f => [f.id, f]));
      watchers.clear();
      if (!S.sel || !S.byId[S.sel]) S.sel = S.strips[0] && S.strips[0].id;
      buildAll();
      break;
    case 'set':
      if (S.dragging.has(m.a)) return;
      S.cache[m.a] = m.v;
      notify(m.a);
      break;
    case 'm': updateMeters(m.m); break;
    case 'status': S.status = m.status; setConn(); break;
    case 'synced': break;
    case 'step': S.step = m.step; setStep(); if (!$('#overlay').hidden && !S.editProgram) renderProgram(); break;
    case 'steps': S.steps = m.steps; S.step = m.step; setStep(); if (!$('#overlay').hidden && !S.editProgram) renderProgram(); break;
    case 'notches': S.notches = m.notches || []; S.auto = !!m.auto; notify('#notches'); break;
    case 'listen': S.listen = m.listen; notify('#listen'); break;
    case 'fb': S.fb.set(m.fb.id, m.fb); renderFb(); break;
    case 'fbdone': S.fb.delete(m.id); renderFb(); break;
    case 'toast': toast(m.text); break;
  }
}

/* ---------- pomocné ovládací prvky ---------- */
let scope = [];
function w(a, fn) { scope.push(watch(a, fn)); }
function clearScope() { scope.forEach(u => u()); scope = []; }

function dragBar(bar, onPos, onStart, onEnd) {
  let pid = null;
  const pos = e => {
    const r = bar.getBoundingClientRect();
    return clamp01((e.clientX - r.left) / r.width);
  };
  bar.addEventListener('pointerdown', e => {
    e.preventDefault();
    pid = e.pointerId;
    bar.setPointerCapture(pid);
    onStart && onStart();
    onPos(pos(e));
  });
  bar.addEventListener('pointermove', e => { if (e.pointerId === pid) onPos(pos(e)); });
  const end = e => { if (e.pointerId !== pid) return; pid = null; onEnd && onEnd(); };
  bar.addEventListener('pointerup', end);
  bar.addEventListener('pointercancel', end);
}

// vodorovný jezdec; map = {toW, fromW, text}
function slider(label, a, map, opt) {
  opt = opt || {};
  const box = el('div', 'sl' + (opt.cls ? ' ' + opt.cls : ''));
  const lab = el('span', 'lab', label);
  const bar = el('div', 'bar');
  const fill = el('div', 'fill');
  const knob = el('div', 'knob');
  if (opt.center) bar.classList.add('center');
  bar.append(fill, knob);
  const out = el('span', 'val');
  box.append(lab, bar, out);
  w(a, v => {
    const p = v == null ? 0 : v;
    if (opt.center) {
      fill.style.left = Math.min(p, 0.5) * 100 + '%';
      fill.style.width = Math.abs(p - 0.5) * 100 + '%';
    } else {
      fill.style.left = '0';
      fill.style.width = p * 100 + '%';
    }
    knob.style.left = p * 100 + '%';
    out.textContent = v == null ? '–' : map.text(v);
    box.classList.toggle('na', v == null);
  });
  let startV = 0;
  dragBar(bar, p => setLocal(a, 'f', p), () => { S.dragging.add(a); startV = val(a); }, () => setTimeout(() => S.dragging.delete(a), 250));
  if (opt.reset != null) {
    lab.classList.add('resettable');
    lab.onclick = () => setLocal(a, 'f', opt.reset);
  }
  return box;
}

function toggle(label, a, opt) {
  opt = opt || {};
  const b = el('button', 'tg' + (opt.cls ? ' ' + opt.cls : ''), label);
  w(a, v => { b.classList.toggle('on', v === 1); b.classList.toggle('na', v == null); });
  b.onclick = () => {
    const nv = val(a) === 1 ? 0 : 1;
    if (opt.confirm && !confirm(opt.confirm(nv))) return;
    setLocal(a, 'i', nv);
  };
  return b;
}

function seg(options, a, opt) {
  opt = opt || {};
  const box = el('div', 'seg' + (opt.cls ? ' ' + opt.cls : ''));
  const btns = options.map((txt, i) => {
    const b = el('button', '', txt);
    b.onclick = () => setLocal(a, 'i', i);
    box.append(b);
    return b;
  });
  w(a, v => btns.forEach((b, i) => b.classList.toggle('on', v === i)));
  return box;
}

const FADER_MAP = { text: v => fmtDb(faderToDb(v)) + ' dB' };

/* ---------- kanály dole ---------- */
const stripName = s => {
  const v = val(s.base + '/config/name');
  return (v && String(v).trim()) || s.label;
};
function colorOf(v) {
  if (v == null) return { bg: COLORS[0], inv: false };
  return { bg: COLORS[v % 8], inv: v >= 8 };
}
function paintTag(tag, v) {
  const c = colorOf(v);
  tag.style.setProperty('--c', c.bg);
  tag.classList.toggle('inv', c.inv);
}

const SCALE = [10, 5, 0, -5, -10, -20, -30, -40, -60];
let meterEls = [];

function buildStrips() {
  const box = $('#strips');
  box.innerHTML = '';
  meterEls = [];
  S.strips.forEach(s => {
    const st = el('div', 'strip k-' + s.kind);
    st.dataset.id = s.id;
    if (s.id === S.sel) st.classList.add('sel');
    const tag = el('button', 'tag');
    const num = el('span', 'num', s.kind === 'ch' ? String(s.n) : s.kind === 'aux' ? 'AUX' : s.kind === 'fx' ? 'FX' + s.n : s.kind === 'bus' ? 'BUS ' + s.n : 'LR');
    const nm = el('span', 'nm');
    tag.append(num, nm);
    tag.onclick = () => select(s.id);
    watch(s.base + '/config/name', () => { nm.textContent = stripName(s); });
    watch(s.base + '/config/color', v => paintTag(tag, v));

    const fw = el('div', 'fwrap');
    const meters = el('div', 'meters');
    const mcount = s.kind === 'lr' ? 2 : 1;
    const mlist = [];
    for (let i = 0; i < mcount; i++) {
      const m = el('div', 'meter');
      const mask = el('div', 'mask');
      const pk = el('div', 'clip');
      m.append(mask, pk);
      meters.append(m);
      mlist.push({ mask, pk, m, clipT: 0 });
    }
    meterEls.push(mlist);
    const track = el('div', 'track');
    const scale = el('div', 'scale');
    SCALE.forEach(db => {
      const t = el('span', db === 0 ? 'zero' : '', db > 0 ? '+' + db : String(db));
      t.style.bottom = dbToFader(db) * 100 + '%';
      scale.append(t);
    });
    const slot = el('div', 'slot');
    const cap = el('div', 'cap');
    track.append(scale, slot, cap);
    fw.append(meters, track);
    const dbv = el('div', 'dbv');
    const mute = el('button', 'mute', 'MUTE');
    const a = s.base + '/mix/fader';
    watch(a, v => {
      const p = v == null ? 0 : v;
      cap.style.setProperty('--v', p);
      dbv.textContent = v == null ? '–' : fmtDb(faderToDb(p));
    });
    faderDrag(track, a);
    const onA = s.base + '/mix/on';
    watch(onA, v => { mute.classList.toggle('on', v === 0); st.classList.toggle('muted', v === 0); });
    mute.onclick = () => setLocal(onA, 'i', val(onA) === 0 ? 1 : 0);
    if (s.kind === 'ch' || s.kind === 'aux') {
      const upd = () => {
        const g = val(s.base + '/grp/mute') || 0;
        st.classList.toggle('mg', !!(g & 1) && val('/config/mute/1') === 1);
      };
      watch(s.base + '/grp/mute', upd);
      watch('/config/mute/1', upd);
    }
    st.append(tag, fw, dbv, mute);
    box.append(st);
  });
}

function faderDrag(track, a) {
  let pid = null, sy = 0, sv = 0, h = 1;
  track.addEventListener('pointerdown', e => {
    e.preventDefault();
    pid = e.pointerId;
    track.setPointerCapture(pid);
    sy = e.clientY;
    sv = val(a) || 0;
    h = Math.max(60, track.getBoundingClientRect().height - 30);
    S.dragging.add(a);
    track.classList.add('drag');
  });
  track.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return;
    const v = clamp01(sv - (e.clientY - sy) / h);
    setLocal(a, 'f', Math.round(v * 1023) / 1023);
  });
  const end = e => {
    if (e.pointerId !== pid) return;
    pid = null;
    track.classList.remove('drag');
    setTimeout(() => S.dragging.delete(a), 250);
  };
  track.addEventListener('pointerup', end);
  track.addEventListener('pointercancel', end);
}

const meterPos = db => clamp01((db + 60) / 60);
function updateMeters(m) {
  const now = Date.now();
  m.forEach((v, i) => {
    const list = meterEls[i];
    if (!list) return;
    const vals = Array.isArray(v) ? v : [v];
    list.forEach((me, k) => {
      const db = vals[k] == null ? -128 : vals[k];
      me.mask.style.height = (1 - meterPos(db)) * 100 + '%';
      if (db > -1) me.clipT = now;
      me.pk.classList.toggle('on', now - me.clipT < 1500);
    });
  });
}

function select(id) {
  S.sel = id;
  document.querySelectorAll('.strip').forEach(x => x.classList.toggle('sel', x.dataset.id === id));
  renderDetail();
}

/* ---------- horní panel: nastavení vybraného kanálu ---------- */
const TABS = {
  ch: [['eq', 'EQ'], ['vstup', 'Vstup'], ['komp', 'Kompresor'], ['posly', 'Dozvuk a odposlech']],
  aux: [['eq', 'EQ'], ['posly', 'Dozvuk a odposlech']],
  fx: [['dozvuk', 'Dozvuk']],
  bus: [['eq', 'EQ'], ['bus', 'Kdo hraje do odposlechu']],
  lr: [['eq', 'EQ hlavní'], ['piskani', 'Pískání']]
};

function renderDetail() {
  clearScope();
  const d = $('#detail');
  d.innerHTML = '';
  const s = S.byId[S.sel];
  if (!s) return;
  const tabs = TABS[s.kind];
  let tab = S.tab[s.id];
  if (!tabs.some(t => t[0] === tab)) tab = tabs[0][0];
  S.tab[s.id] = tab;

  const head = el('div', 'dhead');
  const tag = el('div', 'bigtag');
  const tn = el('span', 'num', s.kind === 'ch' ? 'Kanál ' + s.n : s.kind === 'aux' ? 'Aux vstup 17/18' : s.kind === 'fx' ? 'Efekt FX' + s.n : s.kind === 'bus' ? 'Výstup Aux ' + s.n : 'Hlavní výstup');
  const nm = el('span', 'nm');
  tag.append(nm, tn);
  w(s.base + '/config/name', () => { nm.textContent = stripName(s); });
  w(s.base + '/config/color', v => paintTag(tag, v));
  const tabBox = el('div', 'tabs');
  tabs.forEach(([k, label]) => {
    const b = el('button', k === tab ? 'on' : '', label);
    b.onclick = () => { S.tab[s.id] = k; renderDetail(); };
    tabBox.append(b);
  });
  head.append(tag, tabBox);
  const body = el('div', 'dbody');
  d.append(head, body);
  ({ eq: tabEq, vstup: tabVstup, komp: tabKomp, posly: tabPosly, dozvuk: tabDozvuk, bus: tabBus, piskani: tabPiskani })[tab](body, s);
}

/* --- EQ s grafem --- */
function biquad(type, f0, gain, Q) {
  const fs = 48000;
  const A = Math.pow(10, gain / 40);
  const w0 = 2 * Math.PI * Math.min(f0, fs * 0.45) / fs;
  const cs = Math.cos(w0), sn = Math.sin(w0);
  const al = sn / (2 * Q);
  let b0, b1, b2, a0, a1, a2;
  if (type === 0) { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = (1 + cs) / 2; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
  else if (type === 5) { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = (1 - cs) / 2; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
  else if (type === 1) {
    const sq = 2 * Math.sqrt(A) * al;
    b0 = A * ((A + 1) - (A - 1) * cs + sq); b1 = 2 * A * ((A - 1) - (A + 1) * cs); b2 = A * ((A + 1) - (A - 1) * cs - sq);
    a0 = (A + 1) + (A - 1) * cs + sq; a1 = -2 * ((A - 1) + (A + 1) * cs); a2 = (A + 1) + (A - 1) * cs - sq;
  } else if (type === 4) {
    const sq = 2 * Math.sqrt(A) * al;
    b0 = A * ((A + 1) + (A - 1) * cs + sq); b1 = -2 * A * ((A - 1) + (A + 1) * cs); b2 = A * ((A + 1) + (A - 1) * cs - sq);
    a0 = (A + 1) - (A - 1) * cs + sq; a1 = 2 * ((A - 1) - (A + 1) * cs); a2 = (A + 1) - (A - 1) * cs - sq;
  } else { b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cs; a2 = 1 - al / A; }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
function magDb(c, f) {
  const wv = 2 * Math.PI * f / 48000;
  const cw = Math.cos(wv), sw = Math.sin(wv), c2 = Math.cos(2 * wv), s2 = Math.sin(2 * wv);
  const nr = c[0] + c[1] * cw + c[2] * c2, ni = -(c[1] * sw + c[2] * s2);
  const dr = 1 + c[3] * cw + c[4] * c2, di = -(c[3] * sw + c[4] * s2);
  return 10 * Math.log10((nr * nr + ni * ni) / (dr * dr + di * di) + 1e-20);
}

function bandCount(s) {
  let n = 0;
  for (let k = 1; k <= 6; k++) if (val(`${s.base}/eq/${k}/f`) != null) n = k;
  return n || ((s.kind === 'lr' || s.kind === 'bus') ? 6 : 4);
}

function tabEq(body, s) {
  const nb = bandCount(s);
  if (S.eqBand[s.id] == null || S.eqBand[s.id] > nb) S.eqBand[s.id] = 1;
  const wrap = el('div', 'eqwrap');
  const cvBox = el('div', 'eqgraph');
  const cv = el('canvas');
  cvBox.append(cv);
  const side = el('div', 'eqside');
  wrap.append(cvBox, side);
  body.append(wrap);

  const topRow = el('div', 'row');
  topRow.append(toggle('EQ ZAP', s.base + '/eq/on', { cls: 'big' }));
  if (s.kind === 'ch') topRow.append(toggle('LOW CUT', s.base + '/preamp/hpon', { cls: 'big' }));
  side.append(topRow);
  if (s.kind === 'lr') {
    const note = el('div', 'note');
    w('/lr/eq/mode', v => { note.textContent = v != null && v !== 0 ? 'Hlavní výstup má v pultu zapnutý grafický EQ (GEQ). Graf ukazuje parametrický EQ.' : ''; });
    side.append(note);
  }
  const bandRow = el('div', 'bands');
  const bandBtns = [];
  for (let k = 1; k <= nb; k++) {
    const b = el('button', '', String(k));
    b.style.setProperty('--bc', BANDCOL[k - 1]);
    b.onclick = () => { S.eqBand[s.id] = k; renderBand(); draw(); };
    bandBtns.push(b);
    bandRow.append(b);
  }
  side.append(bandRow);
  const bandBox = el('div', 'bandbox');
  side.append(bandBox);
  if (s.kind === 'ch') side.append(slider('Low cut', s.base + '/preamp/hpf', { text: v => fmtHz(hpfHz(v)) }));

  let bandScope = [];
  function renderBand() {
    bandScope.forEach(u => u());
    bandScope = [];
    const k = S.eqBand[s.id];
    bandBtns.forEach((b, i) => b.classList.toggle('on', i + 1 === k));
    bandBox.innerHTML = '';
    const pre = `${s.base}/eq/${k}/`;
    const before = scope.length;
    bandBox.append(
      seg(EQTYPES, pre + 'type', { cls: 'types' }),
      slider('Frekvence', pre + 'f', { text: v => fmtHz(wToHz(v)) }),
      slider('Zesílení', pre + 'g', { text: v => num1(wToG(v)) + ' dB' }, { center: true, reset: 0.5 }),
      slider('Šířka (Q)', pre + 'q', { text: v => num1(wToQ(v)) })
    );
    bandScope = scope.splice(before);
  }
  renderBand();
  scope.push(() => bandScope.forEach(u => u()));

  let raf = 0;
  const draw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; drawEq(cv, s, nb); }); };
  for (let k = 1; k <= nb; k++) for (const p of ['type', 'f', 'g', 'q']) w(`${s.base}/eq/${k}/${p}`, draw);
  w(s.base + '/eq/on', draw);
  if (s.kind === 'ch') { w(s.base + '/preamp/hpon', draw); w(s.base + '/preamp/hpf', draw); }
  if (s.kind === 'lr') w('#notches', draw);
  const ro = new ResizeObserver(draw);
  ro.observe(cvBox);
  scope.push(() => ro.disconnect());

  // tažení bodů v grafu
  let pid = null, drag = 0;
  cv.addEventListener('pointerdown', e => {
    e.preventDefault();
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    let best = 0, bd = 1e9;
    for (let k = 1; k <= nb; k++) {
      const p = bandPoint(s, k, r.width, r.height);
      const dd = Math.hypot(p.x - x, p.y - y);
      if (dd < bd) { bd = dd; best = k; }
    }
    if (!best) return;
    S.eqBand[s.id] = best;
    renderBand();
    if (bd > 60) { draw(); return; }
    drag = best;
    pid = e.pointerId;
    cv.setPointerCapture(pid);
    const pre = `${s.base}/eq/${best}/`;
    S.dragging.add(pre + 'f'); S.dragging.add(pre + 'g');
    draw();
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId !== pid || !drag) return;
    const r = cv.getBoundingClientRect();
    const x = clamp01((e.clientX - r.left) / r.width);
    const y = clamp01((e.clientY - r.top) / r.height);
    const pre = `${s.base}/eq/${drag}/`;
    setLocal(pre + 'f', 'f', x);
    const t = val(pre + 'type');
    if (t !== 0 && t !== 5) setLocal(pre + 'g', 'f', gToW(15 - y * 30));
  });
  const end = e => {
    if (e.pointerId !== pid) return;
    const pre = `${s.base}/eq/${drag}/`;
    pid = null; drag = 0;
    setTimeout(() => { S.dragging.delete(pre + 'f'); S.dragging.delete(pre + 'g'); }, 250);
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
}

function bandPoint(s, k, W, H) {
  const f = val(`${s.base}/eq/${k}/f`), g = val(`${s.base}/eq/${k}/g`), t = val(`${s.base}/eq/${k}/type`);
  const x = (f == null ? 0.5 : f) * W;
  const gain = (t === 0 || t === 5) ? 0 : wToG(g == null ? 0.5 : g);
  return { x, y: H / 2 - gain / 15 * (H / 2) };
}

function drawEq(cv, s, nb) {
  const r = cv.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const W = Math.max(50, r.width), H = Math.max(50, r.height);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
  }
  const c = cv.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  const xOf = hz => hzToW(hz) * W;
  const yOf = db => H / 2 - db / 15 * (H / 2);
  c.lineWidth = 1;
  c.font = '11px system-ui, sans-serif';
  c.fillStyle = '#7d838d';
  [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].forEach(hz => {
    const x = Math.round(xOf(hz)) + 0.5;
    c.strokeStyle = '#2a2e35';
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke();
    if (hz > 20 && hz < 20000) c.fillText(hz >= 1000 ? hz / 1000 + 'k' : String(hz), x + 3, H - 4);
  });
  [-12, -6, 0, 6, 12].forEach(db => {
    const y = Math.round(yOf(db)) + 0.5;
    c.strokeStyle = db === 0 ? '#444a54' : '#2a2e35';
    c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
    c.fillText((db > 0 ? '+' : '') + db, 3, y - 3);
  });
  const eqOn = val(s.base + '/eq/on') === 1;
  const coefs = [];
  for (let k = 1; k <= nb; k++) {
    const t = val(`${s.base}/eq/${k}/type`), f = val(`${s.base}/eq/${k}/f`), g = val(`${s.base}/eq/${k}/g`), q = val(`${s.base}/eq/${k}/q`);
    if (f == null || t == null) continue;
    const cut = t === 0 || t === 5;
    coefs.push(biquad(t, wToHz(f), cut ? 0 : wToG(g == null ? 0.5 : g), cut ? 0.707 : wToQ(q == null ? 0.5 : q)));
  }
  const hp = s.kind === 'ch' && val(s.base + '/preamp/hpon') === 1 ? biquad(0, hpfHz(val(s.base + '/preamp/hpf') || 0), 0, 0.707) : null;
  const N = 260;
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const hz = wToHz(i / N);
    let db = 0;
    if (eqOn) for (const cf of coefs) db += magDb(cf, hz);
    if (hp) db += magDb(hp, hz);
    pts.push([i / N * W, yOf(Math.max(-30, Math.min(30, db)))]);
  }
  c.beginPath();
  c.moveTo(0, yOf(0));
  pts.forEach(p => c.lineTo(p[0], p[1]));
  c.lineTo(W, yOf(0));
  c.closePath();
  c.fillStyle = eqOn ? 'rgba(76,141,255,0.16)' : 'rgba(120,120,120,0.10)';
  c.fill();
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  c.strokeStyle = eqOn ? '#7fb0ff' : '#777';
  c.lineWidth = 2;
  c.stroke();
  // vyříznutá pískání na hlavním výstupu
  if (s.kind === 'lr') {
    S.notches.forEach(n => {
      const x = xOf(n.hz);
      c.fillStyle = '#e5484d';
      c.fillRect(x - 1, 0, 2, 10);
    });
  }
  const selB = S.eqBand[s.id];
  for (let k = 1; k <= nb; k++) {
    if (val(`${s.base}/eq/${k}/f`) == null) continue;
    const p = bandPoint(s, k, W, H);
    c.beginPath();
    c.arc(p.x, p.y, k === selB ? 13 : 10, 0, Math.PI * 2);
    c.fillStyle = BANDCOL[k - 1];
    c.globalAlpha = eqOn ? 1 : 0.4;
    c.fill();
    c.globalAlpha = 1;
    if (k === selB) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
    c.fillStyle = '#111';
    c.font = 'bold 12px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText(String(k), p.x, p.y + 4);
    c.textAlign = 'left';
    c.font = '11px system-ui, sans-serif';
  }
}

/* --- Vstup --- */
function tabVstup(body, s) {
  const g = el('div', 'grid2');
  const left = el('div', 'col');
  const right = el('div', 'col');
  left.append(
    slider('Gain', s.hp + '/gain', { text: v => num1(-12 + 72 * v) + ' dB' }),
    slider('Low cut', s.base + '/preamp/hpf', { text: v => fmtHz(hpfHz(v)) }),
    slider('Panorama', s.base + '/mix/pan', { text: v => (Math.abs(v - 0.5) < 0.01 ? 'střed' : (v < 0.5 ? 'L ' : 'P ') + Math.round(Math.abs(v - 0.5) * 200)) }, { center: true, reset: 0.5 })
  );
  const row = el('div', 'row');
  row.append(
    toggle('LOW CUT', s.base + '/preamp/hpon', { cls: 'big' }),
    toggle('48 V', s.hp + '/phantom', { cls: 'big warn', confirm: nv => (nv ? 'Zapnout' : 'Vypnout') + ' fantomové napájení 48 V na kanálu ' + s.n + '?\nNejdřív stáhni fader, ať to neprásklo do reproduktorů.' }),
    toggle('GATE', s.base + '/gate/on', { cls: 'big' })
  );
  right.append(row);
  const info = el('div', 'note');
  info.textContent = 'Gain nastav tak, aby měřák při zpěvu sahal do žluté, ne do červené. Low cut ořízne hučení a dupání.';
  right.append(info);
  g.append(left, right);
  body.append(g);
}

/* --- Kompresor --- */
function tabKomp(body, s) {
  const g = el('div', 'grid2');
  const left = el('div', 'col');
  left.append(
    slider('Práh', s.base + '/dyn/thr', { text: v => num1(-60 + 60 * v) + ' dB' }),
    slider('Doplnění', s.base + '/dyn/mgain', { text: v => num1(24 * v) + ' dB' })
  );
  const right = el('div', 'col');
  const row = el('div', 'row');
  row.append(toggle('KOMPRESOR ZAP', s.base + '/dyn/on', { cls: 'big' }));
  right.append(row, el('div', 'lab2', 'Poměr'), seg(RATIOS.map(r => r + ':1'), s.base + '/dyn/ratio', { cls: 'ratios' }));
  g.append(left, right);
  body.append(g);
}

/* --- Posly --- */
function tabPosly(body, s) {
  const g = el('div', 'grid2');
  const left = el('div', 'col');
  left.append(
    slider('Dozvuk (FX1)', s.base + '/mix/07/level', FADER_MAP),
    slider('Odposlech (Aux 1)', s.base + '/mix/01/level', FADER_MAP),
    slider('Panorama', s.base + '/mix/pan', { text: v => (Math.abs(v - 0.5) < 0.01 ? 'střed' : (v < 0.5 ? 'L ' : 'P ') + Math.round(Math.abs(v - 0.5) * 200)) }, { center: true, reset: 0.5 })
  );
  const right = el('div', 'col');
  const n = el('div', 'note');
  n.textContent = 'Dozvuk: kolik tohoto kanálu jde do efektu. Celkové množství dozvuku a jeho zapnutí řídí tlačítko DOZVUK nahoře a kanál FX1 dole.';
  right.append(n);
  g.append(left, right);
  body.append(g);
}

/* --- Dozvuk (FX return) --- */
function tabDozvuk(body, s) {
  const g = el('div', 'grid2');
  const left = el('div', 'col');
  const row = el('div', 'row');
  row.append(toggle('DOZVUK ZAPNUTÝ', s.base + '/mix/on', { cls: 'big' }));
  const ty = el('span', 'fxtype');
  w('/fx/' + s.n + '/type', v => { ty.textContent = v == null ? '' : 'Efekt v pultu: ' + (FXNAMES[v] || ('typ ' + v)); });
  row.append(ty);
  left.append(row, slider('Kolik dozvuku', s.base + '/mix/fader', FADER_MAP));
  const prep = el('button', 'tg big', 'Připravit dozvuk pro zpěv');
  prep.onclick = () => {
    if (!confirm('Nastavit dozvuk pro zpěv?\n\nMikrofonům na zpěv ' + (S.cfg.dozvukKanaly || []).map(id => S.byId[id] ? stripName(S.byId[id]) : id).join(', ') + ' nastavím posílání do dozvuku na -10 dB (jen těm, které ho mají vypnuté) a zapnu návrat efektu do hlavního výstupu.')) return;
    for (const id of S.cfg.dozvukKanaly || []) {
      const st = S.byId[id];
      if (!st) continue;
      const a = st.base + '/mix/' + String(6 + s.n).padStart(2, '0') + '/level';
      if (!(val(a) > 0)) setLocal(a, 'f', dbToFader(-10));
    }
    setLocal(s.base + '/mix/lr', 'i', 1);
    setLocal('/fxsend/' + s.n + '/mix/on', 'i', 1);
    if (!(val('/fxsend/' + s.n + '/mix/fader') > 0.5)) setLocal('/fxsend/' + s.n + '/mix/fader', 'f', dbToFader(0));
    if (!(val(s.base + '/mix/fader') > 0)) setLocal(s.base + '/mix/fader', 'f', dbToFader(-5));
    toast('Dozvuk připraven. Zapíná se tlačítkem DOZVUK.');
  };
  left.append(prep);
  const n = el('div', 'note');
  n.textContent = 'Dozvuk se zapíná automaticky podle scény (zpěv ano, moderátoři ne). V hale je vlastní ozvěna, takže stačí málo.';
  left.append(n);
  const right = el('div', 'col sends');
  right.append(el('div', 'lab2', 'Kolik jde do dozvuku z jednotlivých mikrofonů'));
  const idx = String(6 + s.n).padStart(2, '0');
  for (const id of S.cfg.scenaKanaly || []) {
    const st = S.byId[id];
    if (!st || st.kind !== 'ch') continue;
    const sl = slider(stripName(st), st.base + '/mix/' + idx + '/level', FADER_MAP, { cls: 'small' });
    right.append(sl);
  }
  g.append(left, right);
  body.append(g);
}

/* --- Bus (odposlech) --- */
function tabBus(body, s) {
  const g = el('div', 'grid2');
  const left = el('div', 'col sends');
  left.append(el('div', 'lab2', 'Kolik jde do odposlechu (Aux ' + s.n + ')'));
  const idx = String(s.n).padStart(2, '0');
  for (const st of S.strips) {
    if (st.kind !== 'ch' && st.kind !== 'aux') continue;
    left.append(slider(stripName(st), st.base + '/mix/' + idx + '/level', FADER_MAP, { cls: 'small' }));
  }
  const right = el('div', 'col');
  const n = el('div', 'note');
  n.textContent = 'Odposlech u klavíru: pošli sem jen hudbu a klavír. Mikrofony do odposlechu raději ne, jinak hrozí pískání.';
  right.append(n);
  g.append(left, right);
  body.append(g);
}

/* --- Pískání (zpětná vazba) --- */
function tabPiskani(body) {
  const g = el('div', 'grid2');
  const left = el('div', 'col');
  const lst = el('div', 'notches');
  const right = el('div', 'col');
  const st = el('div', 'listen');
  const autoB = el('button', 'tg big', 'AUTOMATICKY VYŘEZÁVAT');
  autoB.onclick = () => {
    if (!S.auto && !confirm('Zapnout automatické vyřezávání?\nAplikace pak pískání vyřízne sama bez ptaní. Doporučuji jen když nestíháš potvrzovat.')) return;
    wsSend({ k: 'auto', on: !S.auto });
  };
  const render = () => {
    lst.innerHTML = '';
    if (!S.notches.length) lst.append(el('div', 'note', 'Zatím nic vyříznuto. Když notebook uslyší pískání, nahoře se objeví žlutý pruh s tlačítkem VYŘÍZNOUT.'));
    S.notches.slice().sort((a, b) => a.hz - b.hz).forEach(n => {
      const r = el('div', 'notch');
      r.append(el('b', '', fmtHz(n.hz)), el('span', '', n.g + ' dB'));
      const deeper = el('button', 'tg', 'Hlubší');
      deeper.onclick = () => wsSend({ k: 'notchAdj', band: n.band, d: -3 });
      const less = el('button', 'tg', 'Mělčí');
      less.onclick = () => wsSend({ k: 'notchAdj', band: n.band, d: 3 });
      const del = el('button', 'tg', 'Zrušit');
      del.onclick = () => wsSend({ k: 'notchClear', band: n.band });
      r.append(deeper, less, del);
      lst.append(r);
    });
    autoB.classList.toggle('on', S.auto);
  };
  const renderL = () => {
    st.className = 'listen' + (S.listen.on ? ' on' : '');
    st.textContent = S.listen.on ? 'Notebook poslouchá a hlídá pískání' + (S.listen.device ? ' (' + S.listen.device + ')' : '') : 'Notebook zatím neposlouchá. Na notebooku v okně „Hlídání pískání“ klikni na Spustit hlídání.';
  };
  w('#notches', render);
  w('#listen', renderL);
  left.append(el('div', 'lab2', 'Vyříznutá pískání (úzký zářez na hlavním výstupu)'), lst);
  right.append(st, autoB, el('div', 'note', 'Hlavní ochrana je dbx AFS v pultu Ui12. Tohle je druhá pojistka. Zářezy jdou do EQ hlavního výstupu XR18 (pásma ' + (S.cfg.notchPasma || []).join(', ') + '), po zrušení se vrátí původní nastavení.'));
  g.append(left, right);
  body.append(g);
}

/* ---------- horní lišta ---------- */
function setConn() {
  const b = $('#conn');
  const st = S.status || {};
  b.classList.toggle('ok', !!st.connected);
  b.classList.toggle('bad', !st.connected);
  $('#connText').textContent = st.connected ? (st.zkouska ? 'ZKOUŠKA (napodobenina)' : (st.name || 'XR18') + ' ' + (st.ip || '')) : 'Pult nenalezen';
}

function setStep() {
  const st = S.steps[S.step];
  $('#stepTitle').textContent = st ? st.nazev : 'Program';
  $('#stepSub').textContent = st ? ((st.cas ? st.cas + '  ' : '') + (st.kdo || '') + (st.vstupy ? '  |  ' + chipsText(st) : '')) : 'klepni pro seznam vystoupení';
  const nx = S.steps[S.step + 1];
  $('#next').title = nx ? 'Další: ' + nx.nazev : '';
}
function chipsText(st) {
  const names = (st.vstupy || []).map(id => (S.byId[id] ? stripName(S.byId[id]) : id));
  return (names.length ? names.join(', ') : 'vše ztlumené') + (st.dozvuk ? ', dozvuk' : '');
}

function buildTop() {
  $('#prev').onclick = () => { if (S.step > 0) wsSend({ k: 'step', i: S.step - 1 }); };
  $('#next').onclick = () => { if (S.step < S.steps.length - 1) wsSend({ k: 'step', i: S.step + 1 }); };
  $('#stepName').onclick = openProgram;
  $('#conn').onclick = showInfo;
  const fx = S.strips.find(s => s.kind === 'fx');
  const dz = $('#btnDozvuk');
  if (fx) {
    watch(fx.base + '/mix/on', v => dz.classList.toggle('on', v === 1));
    dz.onclick = () => setLocal(fx.base + '/mix/on', 'i', val(fx.base + '/mix/on') === 1 ? 0 : 1);
  } else dz.hidden = true;
  const pk = $('#btnPiska');
  watch('/config/mute/1', v => { pk.classList.toggle('on', v === 1); document.body.classList.toggle('panic', v === 1); });
  pk.onclick = () => setLocal('/config/mute/1', 'i', val('/config/mute/1') === 1 ? 0 : 1);
  const fb = $('#btnFb');
  watch('#listen', () => fb.classList.toggle('on', !!S.listen.on));
  fb.onclick = () => { const lr = S.strips.find(s => s.kind === 'lr'); if (lr) { S.tab[lr.id] = 'piskani'; select(lr.id); } };
  setConn();
  setStep();
}

function buildAll() {
  buildTop();
  buildStrips();
  renderDetail();
  renderFb();
}

/* ---------- program / scény ---------- */
function openProgram() {
  S.editProgram = false;
  $('#overlay').hidden = false;
  renderProgram();
}
function closeOverlay() { $('#overlay').hidden = true; S.editProgram = false; S.draft = null; }

function renderProgram() {
  const ov = $('#overlay');
  ov.innerHTML = '';
  const panel = el('div', 'panel prog');
  const head = el('div', 'phead');
  head.append(el('b', '', S.editProgram ? 'Úprava scén' : 'Program akademie'));
  const btns = el('div', 'row');
  if (S.editProgram) {
    const save = el('button', 'tg big on', 'Uložit');
    save.onclick = () => { wsSend({ k: 'program', program: S.draft.program, moderatori: S.draft.moderatori }); S.editProgram = false; S.draft = null; renderProgram(); toast('Scény uloženy.'); };
    const cancel = el('button', 'tg big', 'Zrušit úpravy');
    cancel.onclick = () => { S.editProgram = false; S.draft = null; renderProgram(); };
    const reset = el('button', 'tg big', 'Vrátit původní');
    reset.onclick = () => { if (confirm('Vrátit všechny scény na původní nastavení?')) { wsSend({ k: 'programReset' }); S.editProgram = false; S.draft = null; closeOverlay(); } };
    btns.append(save, cancel, reset);
  } else {
    const edit = el('button', 'tg big', 'Upravit scény');
    edit.onclick = () => {
      const prog = [], mod = { nazev: 'Moderátoři', vstupy: [], dozvuk: false };
      S.steps.forEach(st => {
        if (st.idx != null) prog[st.idx] = { cas: st.cas, nazev: st.nazev, kdo: st.kdo, vstupy: (st.vstupy || []).slice(), dozvuk: !!st.dozvuk };
        else if (st.mod && st.key !== 'end') { mod.vstupy = (st.vstupy || []).slice(); mod.dozvuk = !!st.dozvuk; mod.nazev = st.nazev; }
      });
      S.draft = { program: prog, moderatori: mod };
      S.editProgram = true;
      renderProgram();
    };
    const close = el('button', 'tg big', 'Zavřít');
    close.onclick = closeOverlay;
    btns.append(edit, close);
  }
  head.append(btns);
  panel.append(head);
  const list = el('div', 'plist');
  if (S.editProgram) {
    const rows = [{ label: 'Moderátoři (mezi každým vystoupením)', obj: S.draft.moderatori }].concat(S.draft.program.map(p => ({ label: (p.cas ? p.cas + '  ' : '') + p.nazev, obj: p })));
    rows.forEach(r => {
      const row = el('div', 'prow edit');
      row.append(el('div', 'pt', r.label));
      const chips = el('div', 'chips');
      for (const id of S.cfg.scenaKanaly) {
        const st = S.byId[id];
        const c = el('button', 'chip' + (r.obj.vstupy.includes(id) ? ' on' : ''), st ? stripName(st) : id);
        c.onclick = () => {
          const i = r.obj.vstupy.indexOf(id);
          if (i >= 0) r.obj.vstupy.splice(i, 1); else r.obj.vstupy.push(id);
          c.classList.toggle('on', i < 0);
        };
        chips.append(c);
      }
      const dz = el('button', 'chip fx' + (r.obj.dozvuk ? ' on' : ''), 'dozvuk');
      dz.onclick = () => { r.obj.dozvuk = !r.obj.dozvuk; dz.classList.toggle('on', r.obj.dozvuk); };
      chips.append(dz);
      row.append(chips);
      list.append(row);
    });
  } else {
    S.steps.forEach((st, i) => {
      const row = el('button', 'prow' + (i === S.step ? ' cur' : '') + (st.mod ? ' mod' : ''));
      row.append(el('span', 'pc', st.cas || ''), el('span', 'pt', st.nazev), el('span', 'pk', st.kdo || ''), el('span', 'pi', chipsText(st)));
      row.onclick = () => { wsSend({ k: 'step', i }); closeOverlay(); };
      list.append(row);
    });
  }
  panel.append(list);
  ov.append(panel);
  if (!S.editProgram) {
    const cur = list.querySelector('.cur');
    if (cur) cur.scrollIntoView({ block: 'center' });
  }
}

function showInfo() {
  const ov = $('#overlay');
  ov.innerHTML = '';
  ov.hidden = false;
  const panel = el('div', 'panel info');
  const st = S.status || {};
  panel.append(el('b', '', 'Připojení'));
  panel.append(el('p', '', st.connected ? 'Pult: ' + (st.name || '') + ' ' + (st.model || '') + ', IP ' + st.ip + (st.fw ? ', firmware ' + st.fw : '') : 'Pult XR18 zatím nenalezen. Zkontroluj, že je zapnutý a ve stejné síti jako notebook.'));
  panel.append(el('p', '', 'Adresy pro iPad: ' + (S.urls.join('   ') || '–')));
  const rs = el('button', 'tg big', 'Znovu načíst hodnoty z pultu');
  rs.onclick = () => { wsSend({ k: 'resync' }); toast('Načítám hodnoty z pultu…'); };
  const close = el('button', 'tg big', 'Zavřít');
  close.onclick = closeOverlay;
  const row = el('div', 'row');
  row.append(rs, close);
  panel.append(row);
  ov.append(panel);
}

/* ---------- pruh s nalezeným pískáním ---------- */
function renderFb() {
  const bar = $('#fbBar');
  bar.innerHTML = '';
  for (const f of S.fb.values()) {
    const r = el('div', 'fb');
    r.append(el('b', '', 'PÍSKÁNÍ  ' + fmtHz(f.hz)), el('span', '', f.deepen ? 'Už jednou vyříznuto, pořád píská.' : 'Notebook slyší vytrvalý tón.'));
    const cut = el('button', 'tg big on', f.deepen ? 'VYŘÍZNOUT HLOUBĚJI' : 'VYŘÍZNOUT');
    cut.onclick = () => wsSend({ k: 'notch', hz: f.hz, id: f.id });
    const no = el('button', 'tg big', 'Není to pískání');
    no.onclick = () => wsSend({ k: 'fbIgnore', id: f.id });
    r.append(cut, no);
    bar.append(r);
  }
}

let toastT = 0;
function toast(t) {
  const e = $('#toast');
  e.textContent = t;
  e.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { e.hidden = true; }, 3500);
}

document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
connect();
