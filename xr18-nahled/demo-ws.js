// Jen pro náhled bez notebooku: napodobí spojení se serverem a pultem přímo v prohlížeči.
(function () {
  'use strict';
  const strips = [
    ['ch02', 'SM58'], ['ch03', 'Moder 1'], ['ch04', 'Moder 2'], ['ch05', 'PG48 1'], ['ch06', 'PG48 2'], ['ch07', 'NT5 L'], ['ch08', 'NT5 P'],
    ['ch09', 'AKG 1'], ['ch10', 'AKG 2'], ['ch11', 'Kytara'], ['ch13', 'Klavír'], ['aux', 'Hudba'], ['fx1', 'Dozvuk'], ['bus1', 'Odposlech'], ['lr', 'MAIN']
  ].map(([id, label]) => {
    let m;
    if ((m = /^ch(\d\d)$/.exec(id))) return { id, kind: 'ch', n: +m[1], base: '/ch/' + m[1], hp: '/headamp/' + m[1], label };
    if (id === 'aux') return { id, kind: 'aux', base: '/rtn/aux', label };
    if (id === 'fx1') return { id, kind: 'fx', n: 1, base: '/rtn/1', label };
    if (id === 'bus1') return { id, kind: 'bus', n: 1, base: '/bus/1', label };
    return { id, kind: 'lr', base: '/lr', label };
  });
  const colors = { ch02: 1, ch03: 3, ch04: 3, ch05: 2, ch06: 2, ch07: 4, ch08: 4, ch09: 6, ch10: 6, ch11: 5, ch13: 7, aux: 13, fx1: 5, bus1: 0, lr: 7 };
  const cache = {};
  for (const s of strips) {
    const b = s.base;
    cache[b + '/config/name'] = '';
    cache[b + '/config/color'] = colors[s.id];
    cache[b + '/mix/fader'] = s.kind === 'lr' ? 0.75 : 0.55 + Math.random() * 0.2;
    cache[b + '/mix/on'] = 1;
    cache[b + '/mix/pan'] = 0.5;
    if (s.kind === 'ch' || s.kind === 'aux') { cache[b + '/mix/01/level'] = 0; cache[b + '/mix/07/level'] = 0; cache[b + '/grp/mute'] = s.kind === 'ch' ? 1 : 0; }
    if (s.kind === 'ch') {
      Object.assign(cache, { [b + '/preamp/hpon']: 1, [b + '/preamp/hpf']: 0.65, [b + '/dyn/on']: 1, [b + '/dyn/thr']: 0.75, [b + '/dyn/ratio']: 5, [b + '/dyn/mgain']: 0, [b + '/gate/on']: 0, [s.hp + '/gain']: 0.45, [s.hp + '/phantom']: [7, 8, 11].includes(s.n) ? 1 : 0 });
    }
    if (s.kind !== 'fx') {
      const nb = (s.kind === 'lr' || s.kind === 'bus') ? 6 : 4;
      cache[b + '/eq/on'] = 1;
      for (let k = 1; k <= nb; k++) {
        cache[`${b}/eq/${k}/type`] = k === 1 ? 1 : (k === nb ? 4 : 2);
        cache[`${b}/eq/${k}/f`] = [0.2, 0.36, 0.55, 0.75, 0.8, 0.9][k - 1];
        cache[`${b}/eq/${k}/g`] = k === 2 ? 0.4 : 0.5;
        cache[`${b}/eq/${k}/q`] = 0.46;
      }
    }
  }
  cache['/config/mute/1'] = 0;
  cache['/fx/1/type'] = 0;
  cache['/lr/eq/mode'] = 0;
  const program = [
    ['9:05', 'Vítěz aerobicu I.', '', ['aux'], false], ['9:09', 'Vítěz aerobicu II.', '', ['aux'], false],
    ['9:13', 'Divadlo se zpěvem', 'Filip Müller, 6.B', ['ch02', 'ch04', 'ch07', 'ch08', 'aux'], false],
    ['9:22', 'Tanec a zpívání', 'Vojtěch Mandys, 2.B', ['ch02', 'ch05', 'ch06', 'aux'], true],
    ['9:28', 'Zpěv sólo', 'Elizabeth Escobar, 4.F', ['ch02', 'aux'], true]
  ].map(([cas, nazev, kdo, vstupy, dozvuk]) => ({ cas, nazev, kdo, vstupy, dozvuk }));
  const steps = [{ key: 'start', nazev: 'Před začátkem', kdo: 'všechny vstupy ztlumené', vstupy: [], dozvuk: false }];
  program.forEach((p, i) => {
    steps.push({ key: 'm' + i, mod: true, nazev: 'Moderátoři', kdo: 'uvádí: ' + p.nazev, vstupy: ['ch03', 'ch04'], dozvuk: false });
    steps.push(Object.assign({ key: 'a' + i, idx: i }, p));
  });

  class FakeWS {
    constructor() {
      this.readyState = 0;
      setTimeout(() => {
        this.readyState = 1;
        this.onopen && this.onopen();
        this.emit({ type: 'init', cid: 1, cfg: { strips, dozvukKanaly: ['ch02', 'ch05', 'ch06', 'ch07', 'ch08'], scenaKanaly: strips.filter(s => s.kind === 'ch' || s.kind === 'aux').map(s => s.id), notchPasma: [2, 3, 4, 5] }, cache, status: { connected: true, ip: '192.168.1.50', name: 'XR18-5E-91-0A', model: 'XR18', fw: '1.18' }, steps, step: 6, notches: [{ band: 2, hz: 2480, g: -6, q: 8 }], auto: false, listen: { on: true, device: 'Mikrofon (Realtek)' }, fb: [], urls: ['http://192.168.1.23:8790'] });
        let ph = 0;
        setInterval(() => {
          ph += 0.1;
          this.emit({ type: 'm', m: strips.map((s, i) => (s.kind === 'lr' ? [-12 + 4 * Math.sin(ph), -13 + 4 * Math.sin(ph * 1.1)] : (cache[s.base + '/mix/on'] ? -28 + 14 * Math.sin(ph * (1 + i * 0.17)) : -70))) });
        }, 60);
        setTimeout(() => this.emit({ type: 'fb', fb: { id: 7, hz: 3150, db: -18 } }), 2500);
      }, 50);
    }
    emit(o) { this.onmessage && this.onmessage({ data: JSON.stringify(o) }); }
    send(t) {
      const m = JSON.parse(t);
      if (m.k === 'set') m.l.forEach(([a, , v]) => { cache[a] = v; });
      if (m.k === 'step') {
        const st = steps[m.i];
        if (!st) return;
        strips.filter(s => s.kind === 'ch' || s.kind === 'aux').forEach(s => { cache[s.base + '/mix/on'] = st.vstupy.includes(s.id) ? 1 : 0; this.emit({ type: 'set', a: s.base + '/mix/on', v: cache[s.base + '/mix/on'] }); });
        cache['/rtn/1/mix/on'] = st.dozvuk ? 1 : 0;
        this.emit({ type: 'set', a: '/rtn/1/mix/on', v: cache['/rtn/1/mix/on'] });
        this.emit({ type: 'step', step: m.i });
      }
      if (m.k === 'fbIgnore' || m.k === 'notch') this.emit({ type: 'fbdone', id: m.id });
    }
    close() {}
  }
  window.WebSocket = FakeWS;
})();
