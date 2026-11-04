// Kontrola rozpoznávání jmen kostí (spouští se při sestavení).
const B = require('./bones.js');
const cases = [
  ['Lunate bone.l', 'lunate'], ['Os lunatum.r', 'lunate'], ['Femur.l', 'femur'], ['Right femur', 'femur'],
  ['Frontal bone', 'frontal'], ['Os frontale', 'frontal'], ['Left parietal bone', 'parietal'], ['Mandible', 'mandible'],
  ['Atlas (C1)', 'atlas'], ['Axis (C2)', 'axis'], ['Fifth cervical vertebra (C5)', 'cervical'], ['C5', 'cervical'],
  ['Seventh thoracic vertebra (T7)', 'thoracic'], ['T12', 'thoracic'], ['Third lumbar vertebra (L3)', 'lumbar'], ['L3', 'lumbar'],
  ['Sacrum', 'sacrum'], ['Coccyx', 'coccyx'], ['Manubrium of sternum', 'manubrium'], ['Body of sternum', 'sternum'], ['Xiphoid process', 'xiphoid'],
  ['First rib.l', 'rib'], ['Costal cartilage of 3rd rib', 'costcart'], ['Clavicle.r', 'clavicle'], ['Scapula.l', 'scapula'],
  ['Humerus.r', 'humerus'], ['Radius.l', 'radius'], ['Ulna.r', 'ulna'], ['Scaphoid bone.l', 'scaphoid'], ['Triquetral bone', 'triquetrum'],
  ['Pisiform bone', 'pisiform'], ['Trapezium', 'trapezium'], ['Trapezoid bone', 'trapezoid'], ['Capitate bone', 'capitate'], ['Hamate bone', 'hamate'],
  ['Third metacarpal bone.l', 'metacarpal'], ['Hip bone.l', 'hip'], ['Patella.r', 'patella'], ['Tibia.l', 'tibia'], ['Fibula.r', 'fibula'],
  ['Talus.l', 'talus'], ['Calcaneus.r', 'calcaneus'], ['Navicular bone.l', 'navicular'], ['Cuboid bone', 'cuboid'],
  ['Medial cuneiform bone.l', 'cun_med'], ['Intermediate cuneiform bone', 'cun_int'], ['Lateral cuneiform bone.r', 'cun_lat'],
  ['First metatarsal bone.l', 'metatarsal'], ['Hyoid bone', 'hyoid'], ['Sphenoid bone', 'sphenoid'], ['Ethmoid bone', 'ethmoid'],
  ['Zygomatic bone.l', 'zygomatic'], ['Maxilla.r', 'maxilla'], ['Nasal bone.l', 'nasal'], ['Inferior nasal concha.l', 'concha'],
  ['Lacrimal bone', 'lacrimal'], ['Palatine bone', 'palatine'], ['Vomer', 'vomer'], ['Temporal bone.l', 'temporal'], ['Occipital bone', 'occipital']
];
const ph = [
  [['Proximal phalanx of thumb.l', {}], 'phal_m_proximal'], [['Distal phalanx of 3rd finger', {}], 'phal_m_distal'],
  [['Middle phalanx of 2nd toe.r', {}], 'phal_p_middle'], [['Proximal phalanx', { foot: true }], 'phal_p_proximal'],
  [['Distal phalanx', { foot: false }], 'phal_m_distal']
];
let bad = 0;
cases.forEach(([n, k]) => { const r = B.classify(n, {}); if (r.key !== k) { bad++; console.log('ŠPATNĚ:', n, '→', r.key, '(čekáno', k + ')'); } });
ph.forEach(([[n, p], k]) => { const r = B.classify(n, p); if (r.key !== k) { bad++; console.log('ŠPATNĚ:', n, '→', r.key, '(čekáno', k + ')'); } });
const u = B.classify('Weird thing 7', { frac: 0.9 });
if (!u.unknown || u.r !== 'hlava') { bad++; console.log('ŠPATNĚ neznámé'); }
console.log('test jmen:', cases.length + ph.length, 'případů,', bad, 'chyb');
if (bad) process.exit(1);
