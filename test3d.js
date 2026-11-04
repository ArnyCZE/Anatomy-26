// Kontrola rozpoznávání názvů z modelu (spouští se při sestavení).
const B = require('./bones_extra.js');
const MU = require('./muscles_extra.js');
let bad = 0;
const chk = (got, want, n) => { if (got !== want) { bad++; console.log('ŠPATNĚ:', n, '→', got, '(čekáno', want + ')'); } };
[
  ['Left lunate', 'lunate'], ['Body of sternum', 'sternum'], ['Atlas', 'atlas'], ['Axis', 'axis'],
  ['Intervertebral disk of axis', 'disc'], ['Left lateral nasal cartilage', 'nascart'], ['External ear', 'ear'], ['Left cornea', 'eye'],
  ['Left hip bone', 'hip'], ['Fifth lumbar vertebra', 'lumbar'], ['Eighth thoracic vertebra', 'thoracic'], ['Fourth cervical vertebra', 'cervical'],
  ['Left lower first secondary molar tooth', 'tooth'], ['Left eleventh rib', 'rib'], ['Left fifth costal cartilage', 'costcart'],
  ['Left fifth metacarpal bone', 'metacarpal'], ['Left first metatarsal bone', 'metatarsal'], ['Left medial cuneiform bone', 'cun_med'],
  ['Left intermediate cuneiform bone', 'cun_int'], ['Left lateral cuneiform bone', 'cun_lat'], ['Left calcaneus', 'calcaneus'],
  ['Left capitate', 'capitate'], ['Left hamate', 'hamate'], ['Left pisiform', 'pisiform'], ['Left scaphoid', 'scaphoid'],
  ['Left inferior nasal concha', 'concha'], ['Left maxilla', 'maxilla'], ['Left nasal bone', 'nasal'], ['Frontal bone', 'frontal'],
  ['Ethmoid', 'ethmoid'], ['Left femur', 'femur'], ['Left patella', 'patella'], ['Left cuboid bone', 'cuboid']
].forEach(([n, k]) => chk(B.classify(n, {}).key, k, n));
[
  ['Distal phalanx of left big toe', 'phal_p_distal'], ['Distal phalanx of left thumb', 'phal_m_distal'],
  ['Proximal phalanx of right index finger', 'phal_m_proximal'], ['Middle phalanx of left fourth toe', 'phal_p_middle']
].forEach(([n, k]) => chk(B.classify(n, {}).key, k, n));
[
  ['Left gluteus maximus', 'm_glut_max'], ['Left biceps brachii', 'm_biceps_br'], ['Long head of left biceps brachii', 'm_biceps_br'],
  ['Left flexor digitorum superficialis (2)', 'm_fds'], ['Left external oblique', 'm_obl_ext'], ['Left peroneus longus', 'm_fib_long'],
  ['Left fibularis brevis', 'm_fib_brev'], ['Left tensor fasciae latae', 'm_tfl'], ['Left coracobrachialis', 'm_coracobr'],
  ['Left brachialis', 'm_brachialis'], ['Left brachioradialis', 'm_brachiorad'], ['Left semispinalis capitis', 'm_semisp_cap'],
  ['Left semispinalis thoracis', 'm_semisp'], ['Left spinalis thoracis', 'm_spinalis'], ['Left vastus medialis', 'm_vast_med'],
  ['Left calcaneal tendon', 'm_achilles'], ['Left latissimus dorsi', 'm_latissimus'], ['Left trapezius', 'm_trapezius'],
  ['Left sternocleidomastoid', 'm_scm'], ['Left psoas major', 'm_psoas_maj'], ['Left iliacus', 'm_iliacus'],
  ['Left extensor digitorum brevis', 'm_edb'], ['Left extensor digitorum', 'm_extensor_digitorum'], ['Left flexor digitorum longus', 'm_fdl'],
  ['Left rectus femoris', 'm_rect_fem'], ['Rectus abdominis', 'm_rect_abd'], ['Left masseter', 'm_masseter'], ['Diaphragm', 'm_diaphragm']
].forEach(([n, k]) => chk(MU.classify(n, {}).key, k, n));
chk(MU.classify('Left abductor digiti minimi of foot', {}).r, 'noha', 'ADM noha');
chk(MU.classify('Left abductor digiti minimi', { foot: false }).r, 'ruka', 'ADM ruka');
chk(MU.classify('Left first dorsal interosseous of hand', {}).r, 'ruka', 'interossei ruka');
console.log('test názvů hotov,', bad, 'chyb');
if (bad) process.exit(1);
