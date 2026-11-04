(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const $ = s => document.querySelector(s);
  const BY = {};
  DATA.forEach((d, i) => { d.idx = i; BY[d.id] = d; });
  /* povrchové struktury se kreslí až nakonec, aby je nic nezakrylo */
  const LAST = ['m_sternocleidomastoideus', 'tractus_iliotibialis', 'm_sartorius'];
  const ORDER = DATA.filter(d => LAST.indexOf(d.id) < 0).concat(LAST.map(id => BY[id]).filter(Boolean));

  /* ---------- stav a uložení ---------- */
  const LS_SET = 'anat-set', LS_ST = 'anat-stats';
  function load(k, def) { try { return Object.assign(def, JSON.parse(localStorage.getItem(k) || '{}')); } catch (e) { return def; } }
  const S = {
    view: 'front', layer: 'k', mode: 'browse', sel: null, quiz: null, marks: {},
    set: load(LS_SET, { layer: 'k', region: 'all', lang: 'both', len: 10 })
  };
  let stats = load(LS_ST, {});
  const saveSet = () => { try { localStorage.setItem(LS_SET, JSON.stringify(S.set)); } catch (e) {} };
  const saveStats = () => { try { localStorage.setItem(LS_ST, JSON.stringify(stats)); } catch (e) {} };

  /* ---------- pomocné ---------- */
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fold = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const norm = s => fold(s).replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(musculus|musculi|mm|m|ossa|os) /, '');
  function lev(a, b) {
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  const shapesOf = (d, v) => (v === 'front' ? d.f : d.b) || [];
  const has = (d, v) => shapesOf(d, v).length > 0;
  const known = () => DATA.filter(x => (stats[x.id] || {}).streak >= 2).length;
  function lbl(d, lang) {
    lang = lang || S.set.lang;
    if (lang === 'cz') return d.cz;
    if (lang === 'lat') return `<i>${d.lat}</i>`;
    return `${d.cz} <span class="lat">${d.lat}</span>`;
  }

  /* ---------- kreslení těla ---------- */
  const svg = $('#body'), zg = $('#zoom');
  const Z = { s: 1, x: 0, y: 0 };
  const applyZ = () => zg.setAttribute('transform', `translate(${Z.x} ${Z.y}) scale(${Z.s})`);
  const resetZ = () => { Z.s = 1; Z.x = 0; Z.y = 0; applyZ(); };

  function mk(tag, attrs) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function shape(spec) {
    const t = spec[0], b = spec.slice(2);
    if (t === 'p') return mk('path', { d: b, class: 'fl' });
    if (t === 's') { const [d, w] = b.split('|'); return mk('path', { d, class: 'sk', 'stroke-width': w || 4 }); }
    if (t === 'e') { const [cx, cy, rx, ry] = b.split(','); return mk('ellipse', { cx, cy, rx, ry, class: 'fl' }); }
    if (t === 'c') { const [cx, cy, r] = b.split(','); return mk('circle', { cx, cy, r, class: 'fl' }); }
    if (t === 'f') return mk('path', { d: b, class: 'ln' });
    if (t === 'd') return mk('path', { d: b, class: 'dk' });
    if (t === 'b') return mk('path', { d: b, class: 'bg' });
    return null;
  }
  function drawList(parent, list) {
    const a = mk('g', {}), m = mk('g', { transform: 'matrix(-1 0 0 1 400 0)' });
    let hasM = false;
    list.forEach(sp => {
      const mid = sp[0] === '!';
      const e = shape(mid ? sp.slice(1) : sp);
      if (!e) return;
      a.appendChild(e);
      if (!mid) { m.appendChild(e.cloneNode(true)); hasM = true; }
    });
    parent.appendChild(a);
    if (hasM) parent.appendChild(m);
  }
  function render() {
    zg.innerHTML = '';
    zg.setAttribute('class', S.layer);
    const skin = mk('g', { class: 'skin' });
    drawList(skin, ['p:' + SILHOUETTE, '!e:200,80,44,58']);
    zg.appendChild(skin);
    const under = (UNDER[S.layer] || {})[S.view];
    if (under && under.length) { const ug = mk('g', { class: 'decor' }); drawList(ug, under); zg.appendChild(ug); }
    const lay = mk('g', {});
    ORDER.forEach(d => {
      if (d.l !== S.layer || !has(d, S.view)) return;
      const g = mk('g', { class: 'st m' + (d.idx % 3), 'data-id': d.id });
      drawList(g, shapesOf(d, S.view));
      lay.appendChild(g);
    });
    zg.appendChild(lay);
    const dec = (DECOR[S.layer] || {})[S.view];
    if (dec && dec.length) { const dg = mk('g', { class: 'decor' }); drawList(dg, dec); zg.appendChild(dg); }
    applyZ();
    paintState();
    document.querySelectorAll('#viewSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === S.view));
    document.querySelectorAll('#layerSeg button').forEach(b => b.classList.toggle('on', b.dataset.l === S.layer));
  }
  function paintState() {
    zg.querySelectorAll('.st').forEach(g => {
      g.classList.remove('sel', 'ok', 'bad', 'tgt');
      const c = S.marks[g.dataset.id];
      if (c) g.classList.add(c);
    });
  }
  function ensureVisible(id) {
    const d = BY[id]; let ch = false;
    if (d.l !== S.layer) { S.layer = d.l; ch = true; }
    if (!has(d, S.view)) { S.view = S.view === 'front' ? 'back' : 'front'; ch = true; }
    if (ch) render();
  }
  function focusOn(id) {
    const g = zg.querySelector(`.st[data-id="${id}"]`);
    if (!g) return;
    let bb; try { bb = g.getBBox(); } catch (e) { return; }
    const s = Math.min(3.5, Math.max(1, Math.min(400 / (bb.width * 2.4 + 1), 1000 / (bb.height * 3 + 1))));
    if (s <= 1.05) { resetZ(); return; }
    Z.s = s; Z.x = 200 - (bb.x + bb.width / 2) * s; Z.y = 500 - (bb.y + bb.height / 2) * s;
    applyZ();
  }

  /* ---------- gesta: posun, pinch-zoom, ťuknutí ---------- */
  const ptrs = new Map();
  let g0 = null, moved = false;
  function svgPt(cx, cy) { const p = svg.createSVGPoint(); p.x = cx; p.y = cy; return p.matrixTransform(svg.getScreenCTM().inverse()); }
  function startPan(cx, cy) { g0 = { p: svgPt(cx, cy), sx: cx, sy: cy, x: Z.x, y: Z.y }; }
  function startPinch() {
    const [a, b] = [...ptrs.values()];
    g0 = { pinch: true, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, m: svgPt((a.x + b.x) / 2, (a.y + b.y) / 2), s: Z.s, x: Z.x, y: Z.y };
  }
  function zoomAt(p, ns) {
    ns = Math.min(6, Math.max(1, ns));
    const cx = (p.x - Z.x) / Z.s, cy = (p.y - Z.y) / Z.s;
    Z.s = ns; Z.x = p.x - cx * ns; Z.y = p.y - cy * ns;
    if (ns === 1) { Z.x = 0; Z.y = 0; }
    applyZ();
  }
  svg.addEventListener('pointerdown', e => {
    try { svg.setPointerCapture(e.pointerId); } catch (err) {}
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) { moved = false; startPan(e.clientX, e.clientY); }
    else if (ptrs.size === 2) { moved = true; startPinch(); }
  });
  svg.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId) || !g0) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g0.pinch) {
      if (ptrs.size < 2) return;
      const [a, b] = [...ptrs.values()];
      const ns = Math.min(6, Math.max(1, g0.s * Math.hypot(a.x - b.x, a.y - b.y) / g0.d));
      const m = svgPt((a.x + b.x) / 2, (a.y + b.y) / 2);
      const cx = (g0.m.x - g0.x) / g0.s, cy = (g0.m.y - g0.y) / g0.s;
      Z.s = ns; Z.x = m.x - cx * ns; Z.y = m.y - cy * ns;
      applyZ();
    } else {
      if (!moved && Math.hypot(e.clientX - g0.sx, e.clientY - g0.sy) > 8) moved = true;
      if (moved && Z.s > 1.01) {
        const p = svgPt(e.clientX, e.clientY);
        Z.x = g0.x + (p.x - g0.p.x); Z.y = g0.y + (p.y - g0.p.y);
        applyZ();
      }
    }
  });
  function pointerEnd(e) {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size === 1) { const [a] = [...ptrs.values()]; startPan(a.x, a.y); return; }
    if (ptrs.size === 0) {
      if (!moved && e.type === 'pointerup') tap(e.clientX, e.clientY);
      g0 = null;
      if (Z.s <= 1.01) resetZ();
    }
  }
  svg.addEventListener('pointerup', pointerEnd);
  svg.addEventListener('pointercancel', pointerEnd);
  svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(svgPt(e.clientX, e.clientY), Z.s * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); }, { passive: false });
  $('#btnZin').onclick = () => zoomAt({ x: 200, y: 500 }, Z.s * 1.4);
  $('#btnZout').onclick = () => zoomAt({ x: 200, y: 500 }, Z.s / 1.4);
  $('#btnCenter').onclick = resetZ;

  function tap(cx, cy) {
    const el = document.elementFromPoint(cx, cy);
    const st = el && el.closest ? el.closest('.st') : null;
    const id = st ? st.dataset.id : null;
    if (S.mode === 'browse') return selectBrowse(id);
    const q = S.quiz;
    if (!q || q.done || q.answered || q.mode !== 'find' || !id) return;
    answer(id === q.list[q.i], id);
  }

  /* ---------- přepínače nahoře ---------- */
  $('#viewSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.view = b.dataset.v; render(); });
  $('#layerSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.layer = b.dataset.l; render(); });
  $('#modeTabs').addEventListener('click', e => { const b = e.target.closest('button[data-m]'); if (b) setMode(b.dataset.m); });
  $('#btnSettings').onclick = openSettings;
  $('#btnList').onclick = openList;

  /* ---------- režim Prohlížet ---------- */
  const P = $('#panelBody');
  function setMode(m) {
    S.mode = m;
    document.querySelectorAll('#modeTabs button[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === m));
    if (S.quiz) clearTimeout(S.quiz.t);
    S.quiz = null; S.marks = {}; S.sel = null;
    resetZ(); paintState();
    if (m === 'browse') browsePanel(); else startQuiz(m);
  }
  function browsePanel() {
    const d = S.sel && BY[S.sel];
    if (!d) {
      P.innerHTML = `<p class="hint">Ťukni na kost nebo sval. Přibližuješ dvěma prsty, <b>☰</b> otevře seznam všech struktur.</p>
        <p class="small">Zvládnuto: ${known()} / ${DATA.length} · zkoušení najdeš v záložkách Najdi, Pojmenuj a Napiš.</p>`;
      return;
    }
    P.innerHTML = `<div class="card"><span class="tag ${d.l}">${d.l === 'k' ? 'Kost' : 'Sval'} · ${REGIONS[d.r]}</span>
      <h2>${d.cz}</h2><div class="latin">${d.lat}</div>
      ${d.alt ? `<div class="small">také: ${d.alt.join(', ')}</div>` : ''}<p>${d.info}</p></div>`;
  }
  function selectBrowse(id) { S.sel = id; S.marks = {}; if (id) S.marks[id] = 'sel'; paintState(); browsePanel(); }

  /* ---------- kvízy ---------- */
  function pool() { return DATA.filter(d => (S.set.layer === 'both' || d.l === S.set.layer) && (S.set.region === 'all' || d.r === S.set.region)); }
  function weight(id) { const s = stats[id] || { ok: 0, bad: 0, streak: 0 }; return Math.max(0.25, 1 + 2 * s.bad / (1 + s.ok) - 0.2 * Math.min(s.streak, 4)); }
  function pickList(items, n) {
    const arr = items.map(d => ({ id: d.id, w: weight(d.id) * (0.6 + Math.random() * 0.8) }));
    const out = [];
    while (out.length < n && arr.length) {
      const tot = arr.reduce((a, b) => a + b.w, 0);
      let r = Math.random() * tot, k = 0;
      while (k < arr.length - 1 && r > arr[k].w) { r -= arr[k].w; k++; }
      out.push(arr[k].id); arr.splice(k, 1);
    }
    return out;
  }
  function startQuiz(mode, ids) {
    const items = ids ? ids.map(i => BY[i]) : pool();
    if (!items.length) { P.innerHTML = '<p class="hint">V tomto výběru nic není – změň nastavení ⚙.</p>'; return; }
    const n = ids ? items.length : (S.set.len === 'all' ? items.length : Math.min(+S.set.len || 10, items.length));
    if (S.quiz) clearTimeout(S.quiz.t);
    S.quiz = { mode, list: ids ? shuffle(ids) : pickList(items, n), i: 0, score: 0, streak: 0, best: 0, wrong: [], done: false };
    resetZ();
    ask();
  }
  function head() { const q = S.quiz; return `<div class="qhead"><span>${q.i + 1} / ${q.list.length}</span><span>✔ ${q.score}</span><span>🔥 ${q.streak}</span></div>`; }
  function options(d) {
    const same = DATA.filter(x => x.id !== d.id && x.l === d.l);
    const reg = shuffle(same.filter(x => x.r === d.r)), oth = shuffle(same.filter(x => x.r !== d.r));
    const ds = reg.slice(0, 3);
    while (ds.length < 3 && oth.length) ds.push(oth.shift());
    return shuffle([d].concat(ds));
  }
  function optLabel(d) {
    if (S.set.lang === 'cz') return d.cz;
    if (S.set.lang === 'lat') return `<span>${d.lat}</span>`;
    return `${d.cz}<i>${d.lat}</i>`;
  }
  function ask() {
    const q = S.quiz, id = q.list[q.i], d = BY[id];
    q.answered = false; S.marks = {};
    ensureVisible(id);
    if (q.mode === 'find') {
      paintState();
      P.innerHTML = head() + `<div class="q">Najdi: <b>${lbl(d)}</b></div><div class="fb" id="fb"></div>
        <div class="row"><button class="btn ghost" id="bSkip">Nevím</button><button class="btn" id="bNext" hidden>Další ›</button></div>`;
    } else {
      S.marks[id] = 'tgt'; paintState(); focusOn(id);
      if (q.mode === 'name') {
        P.innerHTML = head() + `<div class="q">Co je zvýrazněno?</div>
          <div class="opts" id="opts">${options(d).map(o => `<button class="opt" data-id="${o.id}">${optLabel(o)}</button>`).join('')}</div>
          <div class="fb" id="fb"></div><div class="row"><button class="btn" id="bNext" hidden>Další ›</button></div>`;
        $('#opts').addEventListener('click', e => {
          const b = e.target.closest('.opt');
          if (!b || q.answered) return;
          const ok = b.dataset.id === id;
          document.querySelectorAll('#opts .opt').forEach(x => { if (x.dataset.id === id) x.classList.add('right'); });
          if (!ok) b.classList.add('wrong');
          answer(ok, b.dataset.id);
        });
      } else {
        P.innerHTML = head() + `<div class="q">Napiš latinský název zvýrazněné struktury:</div>
          <form class="typein" id="tf" autocomplete="off"><input id="ti" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="např. femur, m. deltoideus"><button class="btn" style="flex:0 0 auto">OK</button></form>
          <div class="fb" id="fb"></div>
          <div class="row"><button class="btn ghost" id="bHint">Nápověda (česky)</button><button class="btn ghost" id="bSkip">Nevím</button><button class="btn" id="bNext" hidden>Další ›</button></div>`;
        $('#tf').addEventListener('submit', e => {
          e.preventDefault();
          if (q.answered) return;
          const v = $('#ti').value;
          if (!norm(v)) return;
          const a = norm(v), cands = [d.lat].concat(d.alt || []).map(norm);
          const best = Math.min.apply(null, cands.map(c => lev(a, c)));
          const ok = best <= (cands[0].length <= 7 ? 1 : 2);
          answer(ok, null, ok && best > 0 ? ' (malý překlep)' : '');
        });
        $('#bHint').onclick = () => { $('#fb').innerHTML = `Česky: <b>${d.cz}</b>`; };
        setTimeout(() => { const i = $('#ti'); if (i && matchMedia('(hover: hover)').matches) i.focus(); }, 50);
      }
    }
    const sk = $('#bSkip'); if (sk) sk.onclick = () => answer(false, null);
    $('#bNext').onclick = nextQ;
  }
  function answer(ok, picked, note) {
    const q = S.quiz, id = q.list[q.i], d = BY[id];
    if (q.answered) return;
    q.answered = true;
    const s = stats[id] || (stats[id] = { ok: 0, bad: 0, streak: 0 });
    if (ok) { s.ok++; s.streak++; q.score++; q.streak++; q.best = Math.max(q.best, q.streak); }
    else { s.bad++; s.streak = 0; q.streak = 0; q.wrong.push(id); }
    saveStats();
    ensureVisible(id);
    S.marks = {};
    if (!ok && picked && q.mode === 'find' && BY[picked]) S.marks[picked] = 'bad';
    S.marks[id] = 'ok';
    paintState();
    const qh = P.querySelector('.qhead'); if (qh) qh.outerHTML = head();
    let txt;
    if (ok) txt = `<span class="good">Správně!</span> ${lbl(d, 'both')}${note || ''}`;
    else {
      txt = '<span class="badt">Špatně.</span> ';
      if (picked && BY[picked] && q.mode === 'find') txt += `Ťukl jsi na: ${lbl(BY[picked], 'both')}. `;
      txt += `Správně: ${lbl(d, 'both')}`;
    }
    $('#fb').innerHTML = txt;
    const sk = $('#bSkip'); if (sk) sk.hidden = true;
    const hn = $('#bHint'); if (hn) hn.hidden = true;
    $('#bNext').hidden = false;
    if (ok) q.t = setTimeout(nextQ, 1100);
  }
  function nextQ() {
    const q = S.quiz;
    if (!q || q.done) return;
    clearTimeout(q.t);
    q.i++;
    if (q.i >= q.list.length) return results();
    ask();
  }
  function results() {
    const q = S.quiz; q.done = true;
    S.marks = {}; paintState(); resetZ();
    const pct = Math.round(100 * q.score / q.list.length);
    const wrongU = Array.from(new Set(q.wrong));
    P.innerHTML = `<div class="res"><h2>${pct >= 90 ? '🏆' : pct >= 70 ? '👍' : '💪'} ${q.score} / ${q.list.length} (${pct} %)</h2>
      <div class="small">Nejdelší série: ${q.best} · celkem zvládnuto ${known()} / ${DATA.length}</div>
      ${wrongU.length ? `<div class="wrong"><b>Chyby:</b><ul>${wrongU.map(i => `<li>${BY[i].cz} – <i>${BY[i].lat}</i></li>`).join('')}</ul></div>` : '<p>Bez jediné chyby! 🎉</p>'}
      <div class="row"><button class="btn" id="bAgain">Nové kolo</button>${wrongU.length ? '<button class="btn ghost" id="bWrong">Procvičit chyby</button>' : ''}</div></div>`;
    $('#bAgain').onclick = () => startQuiz(q.mode);
    if (wrongU.length) $('#bWrong').onclick = () => startQuiz(q.mode, wrongU);
  }

  /* ---------- vysouvací okna ---------- */
  function openSheet(html, after) { $('#sheetCard').innerHTML = html; $('#sheet').classList.remove('hidden'); if (after) after(); }
  function closeSheet() { $('#sheet').classList.add('hidden'); }
  $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
  function segHtml(key, opts) {
    return `<div class="seg wide" data-key="${key}">${opts.map(([v, t]) => `<button data-val="${v}" class="${String(S.set[key]) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  }
  function openSettings() {
    openSheet(`<h3>Nastavení zkoušení</h3>
      <label>Co zkoušet</label>${segHtml('layer', [['k', 'Kosti'], ['s', 'Svaly'], ['both', 'Obojí']])}
      <label>Oblast</label>${segHtml('region', [['all', 'Vše'], ['hlava', 'Hlava a krk'], ['trup', 'Trup'], ['hk', 'Horní k.'], ['dk', 'Dolní k.']])}
      <label>Názvy v otázkách</label>${segHtml('lang', [['cz', 'Česky'], ['lat', 'Latinsky'], ['both', 'Obojí']])}
      <label>Délka kola</label>${segHtml('len', [[10, '10'], [20, '20'], ['all', 'Vše']])}
      <div class="stat small">Zvládnuto (aspoň 2× po sobě správně): <b>${known()} / ${DATA.length}</b></div>
      <div class="row"><button class="btn ghost" id="bReset">Vymazat statistiky</button><button class="btn" id="bClose">Hotovo</button></div>`, () => {
      document.querySelectorAll('#sheetCard .seg[data-key]').forEach(seg => seg.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        const k = seg.dataset.key, v = b.dataset.val;
        S.set[k] = (k === 'len' && v !== 'all') ? +v : v;
        seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
        saveSet();
      }));
      $('#bReset').onclick = () => { if (confirm('Opravdu vymazat všechny statistiky?')) { stats = {}; saveStats(); closeSheet(); if (S.mode === 'browse') browsePanel(); } };
      $('#bClose').onclick = () => { closeSheet(); if (S.mode !== 'browse') startQuiz(S.mode); };
    });
  }
  function openList() {
    const L = S.layer;
    openSheet(`<h3>${L === 'k' ? 'Kosti' : 'Svaly'}</h3><input id="srch" type="search" placeholder="Hledat česky nebo latinsky…"><div id="lst"></div>`, () => {
      const draw = () => {
        const qv = fold($('#srch').value.trim());
        let out = '';
        Object.keys(REGIONS).forEach(r => {
          const it = DATA.filter(d => d.l === L && d.r === r && (!qv || fold(d.cz).includes(qv) || fold(d.lat).includes(qv)));
          if (it.length) out += `<h4>${REGIONS[r]}</h4>` + it.map(d => `<button class="li" data-id="${d.id}">${d.cz}<i>${d.lat}</i></button>`).join('');
        });
        $('#lst').innerHTML = out || '<p class="small">Nic nenalezeno.</p>';
      };
      draw();
      $('#srch').addEventListener('input', draw);
      $('#lst').addEventListener('click', e => {
        const b = e.target.closest('.li'); if (!b) return;
        const id = b.dataset.id;
        closeSheet();
        if (S.mode !== 'browse') setMode('browse');
        ensureVisible(id); selectBrowse(id); focusOn(id);
      });
    });
  }

  render();
  setMode('browse');
})();
