// Pomocný skript pro sestavení: stáhne 3D model a vypíše jména meshů.
const https = require('https');
const URL = 'https://cdn.jsdelivr.net/gh/SampleSize1/Bone-Atlas@main/skeleton.glb';
function get(u, cb) {
  https.get(u, r => {
    if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) return get(r.headers.location, cb);
    const ch = []; r.on('data', c => ch.push(c)); r.on('end', () => cb(Buffer.concat(ch)));
  }).on('error', e => { console.log('CHYBA stahování:', e.message); process.exit(0); });
}
get(URL, buf => {
  const len = buf.readUInt32LE(12);
  const j = JSON.parse(buf.slice(20, 20 + len).toString('utf8'));
  console.log('extensionsUsed:', JSON.stringify(j.extensionsUsed || []), 'required:', JSON.stringify(j.extensionsRequired || []));
  console.log('meshes:', (j.meshes || []).length, 'nodes:', (j.nodes || []).length, 'materials:', (j.materials || []).length);
  const names = (j.nodes || []).filter(n => n.mesh !== undefined).map(n => n.name);
  console.log('NAMES:' + names.join('|'));
  const top = (j.nodes || []).filter(n => n.mesh === undefined).map(n => n.name + (n.children ? '(' + n.children.length + ')' : ''));
  console.log('GROUPS:' + top.join('|'));
  console.log('SCENE0 roots:', JSON.stringify((j.scenes || [])[0]));
  const n0 = (j.nodes || []).find(n => n.mesh !== undefined);
  console.log('sample node:', JSON.stringify(n0));
  if (j.accessors) {
    const pos = (j.meshes[0].primitives[0].attributes || {}).POSITION;
    console.log('pos accessor:', JSON.stringify(j.accessors[pos]));
  }
});
