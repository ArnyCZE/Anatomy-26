// Kontrola dat (spouští se jen při sestavení, web ho nepoužívá).
const fs = require('fs');
const vm = require('vm');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + '/data.js', 'utf8') + ';this.D=DATA;this.R=REGIONS;this.DE=DECOR;this.U=UNDER;', ctx);
const D = ctx.D, ids = new Set(), errs = [];
D.forEach(d => {
  if (ids.has(d.id)) errs.push('duplicitní id ' + d.id);
  ids.add(d.id);
  if (!ctx.R[d.r]) errs.push('neznámá oblast ' + d.id);
  if (!d.cz || !d.lat || !d.info) errs.push('chybí text ' + d.id);
  if (!(d.f && d.f.length) && !(d.b && d.b.length)) errs.push('bez tvaru ' + d.id);
  [].concat(d.f || [], d.b || []).forEach(s => {
    if (!/^!?[psecfdb]:/.test(s)) errs.push('špatný tvar ' + d.id + ': ' + s.slice(0, 30));
    if (/NaN|undefined/.test(s)) errs.push('NaN v ' + d.id);
  });
});
['m_sternocleidomastoideus', 'tractus_iliotibialis', 'm_sartorius'].forEach(i => { if (!ids.has(i)) errs.push('LAST chybí ' + i); });
const k = D.filter(d => d.l === 'k').length, s = D.filter(d => d.l === 's').length;
console.log('kosti:', k, 'svaly:', s, 'zepředu:', D.filter(d => d.f).length, 'zezadu:', D.filter(d => d.b).length);
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
console.log('OK');
