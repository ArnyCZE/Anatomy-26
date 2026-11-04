/* Anatomie – data.
   Tvar = "typ:data". Předpona "!" = leží na střední čáře (nezrcadlí se).
   Kreslí se jen polovina obrázku vlevo od osy x = 200, druhá polovina se zrcadlí.
   p = plocha (SVG path), s = tah "d|šířka", e = elipsa "cx,cy,rx,ry", c = kruh "cx,cy,r",
   f = tenká linka (neklikací), d = tmavá dekorace (neklikací), b = podklad (neklikací). */

const REGIONS = { hlava: 'Hlava a krk', trup: 'Trup', hk: 'Horní končetina', dk: 'Dolní končetina' };

const SILHOUETTE = 'M200,136 C192,137 186,138 184,140 L183,168 C170,178 148,182 130,188 C112,194 102,208 100,228 C97,260 95,300 95,330 C94,355 92,375 92,392 C90,430 88,470 89,500 C86,515 82,535 82,560 C82,585 88,605 98,606 C106,606 110,595 111,580 C112,560 113,535 114,505 C116,470 119,430 121,395 C123,360 128,320 132,290 L136,258 C140,300 146,345 152,378 C150,400 142,430 140,460 C138,500 140,560 145,620 C150,670 152,700 152,725 C150,760 146,790 150,830 C155,870 162,900 166,920 C160,940 152,960 154,975 C160,985 185,988 196,982 C198,960 194,935 192,920 C192,880 196,830 194,790 C192,760 190,740 190,722 C192,690 195,640 197,590 C198,560 199,540 200,528 Z';

/* ---------- generátory opakujících se tvarů ---------- */
function rrect(x, y, w, h) {
  const r = Math.min(2, w / 3, h / 3);
  return `M${x + r},${y} h${w - 2 * r} q${r},0 ${r},${r} v${h - 2 * r} q0,${r} -${r},${r} h-${w - 2 * r} q-${r},0 -${r},-${r} v-${h - 2 * r} q0,-${r} ${r},-${r} Z`;
}
function vertebrae(y0, y1, n, w) {
  const out = [], step = (y1 - y0) / n;
  for (let i = 0; i < n; i++) out.push('!p:' + rrect(200 - w / 2, +(y0 + i * step).toFixed(1), w, +(step - 1.6).toFixed(1)));
  return out;
}
const RIB_X = [157, 150, 146, 143, 142, 142, 143, 145, 148, 152];
function ribs(back) {
  const out = [];
  RIB_X.forEach((x, k) => {
    const y = back ? 188 + 11 * k : 194 + 11 * k;
    const d = back
      ? `M195,${y} C184,${y - 3} ${x + 12},${y} ${x + 3},${y + 10} C${x - 1},${y + 17} ${x - 1},${y + 26} ${x + 1},${y + 33}`
      : `M197,${y} C182,${y - 5} ${x + 10},${y - 3} ${x + 2},${y + 8} C${x - 2},${y + 16} ${x - 1},${y + 26} ${x + 2},${y + 34}`;
    out.push('s:' + d + '|4.2');
  });
  return out;
}
const CARPI = (() => {
  const out = [];
  [[507, 7], [515.5, 7]].forEach(([y, h]) => [88.5, 94.5, 100.5, 106.5].forEach(x => out.push('p:' + rrect(x, y, 5.6, h))));
  return out;
})();
const MC = [[94, 525, 91, 559], [100, 525, 98, 561], [106, 525, 105, 560], [111, 525, 111, 557]];
const METACARPI = ['s:M90,523 L84.5,546|4'].concat(MC.map(([a, b, c, d]) => `s:M${a},${b} L${c},${d}|3.6`));
const PHAL_MANUS = (() => {
  const out = ['s:M83.8,549.5 L81.6,559|3.4', 's:M81.3,561.8 L80.4,568.5|3'];
  const lens = [[14, 9, 7], [15, 10, 7], [14, 9, 7], [11, 7, 6]];
  const tips = [90, 97.5, 104.8, 111.2];
  MC.forEach(([, , c, d], i) => {
    let y = d + 2.6, x = c;
    const dx = (tips[i] - c) / 3;
    lens[i].forEach((L, j) => {
      const x2 = x + dx, w = (3.2 - j * 0.4).toFixed(1);
      out.push(`s:M${x.toFixed(1)},${y.toFixed(1)} L${x2.toFixed(1)},${(y + L).toFixed(1)}|${w}`);
      x = x2; y += L + 2.6;
    });
  });
  return out;
})();
const TARSI = ['p:M163,928 C171,924 187,924 194,928 L194,944 C187,947 171,947 163,944 Z'];
const MT = [[190, 948, 193, 966, 5], [184, 948, 186, 966, 4], [178, 948, 178, 966, 3.6], [172, 948, 170, 965, 3.4], [166, 948, 163, 964, 3.2]];
const METATARSI = MT.map(([a, b, c, d, w]) => `s:M${a},${b} L${c},${d}|${w}`);
const PHAL_PEDIS = (() => {
  const out = ['s:M193,969.5 L194,975|5', 's:M194.2,977.6 L195,982|4.4'];
  MT.slice(1).forEach(([, , c, d, w], i) => {
    const ww = (w - 0.6).toFixed(1);
    out.push(`s:M${c},${d + 3} L${c - 0.3},${d + 7}|${ww}`);
    out.push(`s:M${c - 0.4},${d + 9.4} L${c - 0.5},${d + 12 - i * 0.4}|${ww}`);
    out.push(`s:M${c - 0.6},${d + 14.3 - i * 0.4} L${c - 0.6},${d + 15.6 - i * 0.6}|${ww}`);
  });
  return out;
})();

/* ---------- sdílené tvary končetin ---------- */
const HUMERUS = ['p:M118,196 C128,192 136,198 136,208 C136,214 132,218 128,220 C126,250 120,300 116,350 C116,360 122,366 124,374 C124,384 118,388 110,386 C106,390 98,390 94,386 C90,380 94,372 98,366 C102,350 106,300 112,250 C114,232 112,222 110,214 C108,204 110,198 118,196 Z',
  'f:M100,378 C106,382 114,382 120,378'];
const RADIUS = ['p:M96,394 C100,390 106,392 106,398 C104,424 100,462 99,490 C101,496 99,504 92,507 C86,507 83,501 86,494 C90,462 93,424 96,400 Z'];
const ULNA = ['p:M110,382 C118,380 123,386 121,395 C119,430 117,470 115,498 C115,504 111,507 107,503 C105,470 106,430 108,398 C106,392 106,384 110,382 Z'];
const FEMUR = ['p:M162,478 C170,476 176,482 174,492 L168,502 C166,540 170,610 174,690 C177,698 186,702 188,712 C190,722 185,730 178,729 C175,726 170,726 166,729 C158,730 153,722 155,712 C157,704 160,698 162,690 C160,620 156,560 154,526 C152,516 148,512 144,510 C138,506 136,498 138,492 C140,486 146,484 150,488 C153,482 157,479 162,478 Z',
  'c:163,488,10'];
const TIBIA = ['p:M157,736 C165,731 184,731 192,735 C192,745 187,752 185,760 C184,800 184,860 186,900 C188,910 192,916 190,926 C184,930 177,928 175,920 C175,914 177,908 177,900 C175,860 171,800 169,764 C165,756 158,748 157,736 Z'];
const FIBULA = ['p:M156,746 C152,746 150,751 152,757 C155,800 160,860 166,904 C166,914 164,922 168,929 C174,929 176,920 174,912 C172,870 166,800 161,760 C161,753 159,748 156,746 Z'];
const SACRUM = ['!p:M184,402 L216,402 C215,416 212,430 208,442 L200,452 L192,442 C188,430 185,416 184,402 Z', '!f:M190,414 L210,414 M191,425 L209,425 M193,436 L207,436'];
const COCCYX = ['!p:M195,454 L205,454 L203,461 L200,465 L197,461 Z'];

const DELTOID = ['p:M134,188 C118,190 104,200 100,222 C98,240 100,258 106,270 C112,262 118,250 124,240 C130,226 138,212 140,200 C140,194 138,190 134,188 Z',
  'f:M122,194 C114,214 110,236 108,258 M130,196 C124,214 118,232 114,250'];
const TRACTUS = ['p:M143,478 C141,560 146,640 152,712 L157,712 C152,640 148,560 148,478 Z'];
const GASTRO_FRONT = ['p:M188,740 C194,760 196,790 194,820 L188,822 C188,800 186,770 184,742 Z'];
const SOLEUS_FRONT = ['p:M190,822 C192,842 192,862 190,882 L186,882 C186,862 186,842 186,822 Z'];

/* ---------- data ---------- */
const DATA = [
  /* ===== KOSTI – hlava a krk ===== */
  { id: 'os_frontale', l: 'k', r: 'hlava', cz: 'čelní kost', lat: 'os frontale',
    info: 'Tvoří čelo, přední část klenby lebeční a horní okraj očnic. Uvnitř je čelní dutina (sinus frontalis).',
    f: ['!p:M160,70 C158,42 176,24 200,23 C224,24 242,42 240,70 C228,64 214,63 200,65 C186,63 172,64 160,70 Z'] },
  { id: 'os_parietale', l: 'k', r: 'hlava', cz: 'temenní kost', lat: 'os parietale',
    info: 'Párová kost tvořící strop a boky lebky. Obě temenní kosti spojuje šev šípový (sutura sagittalis).',
    b: ['p:M200,24 C180,24 164,34 158,52 C156,62 158,72 162,80 C176,70 190,66 200,66 Z'] },
  { id: 'os_temporale', l: 'k', r: 'hlava', cz: 'spánková kost', lat: 'os temporale',
    info: 'Párová kost na boku lebky. Obsahuje sluchové a rovnovážné ústrojí, zevní zvukovod a bradavkový výběžek (processus mastoideus).',
    f: ['p:M158,66 C154,78 154,92 158,102 L164,98 C162,90 162,78 164,70 Z'],
    b: ['p:M158,52 C154,66 154,84 158,100 L164,96 C160,82 160,70 162,58 Z'] },
  { id: 'os_occipitale', l: 'k', r: 'hlava', cz: 'týlní kost', lat: 'os occipitale',
    info: 'Tvoří zadní část a spodinu lebky. Velkým týlním otvorem (foramen magnum) prochází prodloužená mícha.',
    b: ['!p:M162,80 C176,70 190,66 200,66 C210,66 224,70 238,80 C238,96 230,112 216,120 C210,124 205,126 200,126 C195,126 190,124 184,120 C170,112 162,96 162,80 Z',
      '!f:M186,108 C192,104 208,104 214,108'] },
  { id: 'os_zygomaticum', l: 'k', r: 'hlava', cz: 'lícní kost', lat: 'os zygomaticum',
    info: 'Párová kost tváře. S výběžkem spánkové kosti tvoří jařmový oblouk (arcus zygomaticus).',
    f: ['p:M162,82 C162,94 168,104 178,106 C184,104 186,98 184,92 C176,94 170,90 168,82 Z'] },
  { id: 'os_nasale', l: 'k', r: 'hlava', cz: 'nosní kost', lat: 'os nasale',
    info: 'Párová drobná kost tvořící kostěný hřbet nosu.',
    f: ['p:M199.5,70 L193,90 L199.5,91.5 Z'] },
  { id: 'maxilla', l: 'k', r: 'hlava', cz: 'horní čelist', lat: 'maxilla',
    info: 'Nese horní zuby, tvoří spodinu očnice a stěnu nosní dutiny. Obsahuje největší vedlejší nosní dutinu (sinus maxillaris).',
    f: ['!p:M178,96 C184,102 190,104 192,104 L200,92 L208,104 C210,104 216,102 222,96 C226,106 224,116 218,120 L182,120 C176,116 174,106 178,96 Z'] },
  { id: 'mandibula', l: 'k', r: 'hlava', cz: 'dolní čelist', lat: 'mandibula',
    info: 'Jediná pohyblivá kost lebky. S kostí spánkovou tvoří čelistní kloub (articulatio temporomandibularis).',
    f: ['!p:M164,98 C164,114 170,126 182,132 C190,136 195,137 200,137 C205,137 210,136 218,132 C230,126 236,114 236,98 L230,101 C230,112 226,120 218,124 L182,124 C174,120 170,112 170,101 Z'],
    b: ['p:M166,104 C166,116 170,126 178,132 L184,128 C178,122 174,112 172,104 Z'] },
  { id: 'vertebrae_cervicales', l: 'k', r: 'hlava', cz: 'krční obratle', lat: 'vertebrae cervicales',
    info: '7 obratlů; první je nosič (atlas, C1), druhý čepovec (axis, C2). V příčných výběžcích mají otvory pro a. vertebralis.',
    f: vertebrae(140, 182, 7, 14), b: vertebrae(128, 180, 7, 12) },

  /* ===== KOSTI – trup ===== */
  { id: 'costae', l: 'k', r: 'trup', cz: 'žebra', lat: 'costae',
    info: '12 párů: 1.–7. žebra pravá (přímo ke sternu), 8.–10. nepravá (přes chrupavku), 11.–12. volná (costae fluctuantes).',
    f: ribs(false), b: ribs(true) },
  { id: 'vertebrae_thoracicae', l: 'k', r: 'trup', cz: 'hrudní obratle', lat: 'vertebrae thoracicae',
    info: '12 obratlů kloubně spojených se žebry; mají dlouhé, šikmo dolů skloněné trnové výběžky.',
    b: vertebrae(182, 318, 12, 14) },
  { id: 'vertebrae_lumbales', l: 'k', r: 'trup', cz: 'bederní obratle', lat: 'vertebrae lumbales',
    info: '5 největších obratlů s mohutnými těly – nesou největší zátěž.',
    f: vertebrae(312, 400, 5, 22), b: vertebrae(320, 402, 5, 18) },
  { id: 'os_sacrum', l: 'k', r: 'trup', cz: 'kost křížová', lat: 'os sacrum',
    info: 'Vzniká srůstem 5 křížových obratlů. S pánevními kostmi tvoří křížokyčelní kloub (articulatio sacroiliaca).',
    f: SACRUM, b: SACRUM },
  { id: 'os_coccygis', l: 'k', r: 'trup', cz: 'kostrč', lat: 'os coccygis',
    info: 'Zbytek ocasní páteře – 3 až 5 zakrnělých, srostlých obratlů.',
    f: COCCYX, b: COCCYX },
  { id: 'sternum', l: 'k', r: 'trup', cz: 'hrudní kost', lat: 'sternum',
    info: 'Skládá se z rukojeti (manubrium), těla (corpus) a mečovitého výběžku (processus xiphoideus). Připojují se k ní klíčky a žebra.',
    f: ['!p:M190,188 C190,185 210,185 210,188 L208,205 L206,206 L206,285 L203,300 L200,308 L197,300 L194,285 L194,206 L192,205 Z',
      '!f:M193,205.5 L207,205.5'] },

  /* ===== KOSTI – horní končetina ===== */
  { id: 'clavicula', l: 'k', r: 'hk', cz: 'klíční kost', lat: 'clavicula',
    info: 'Esovitě prohnutá kost mezi hrudní kostí a lopatkou – jediné kostěné spojení horní končetiny s trupem.',
    f: ['p:M193,184 C178,180 160,186 145,184 C138,183 132,184 127,188 L128,194 C134,191 140,190 146,191 C162,193 178,188 193,192 Z'] },
  { id: 'scapula', l: 'k', r: 'hk', cz: 'lopatka', lat: 'scapula',
    info: 'Plochá trojúhelníková kost. Hřeben (spina scapulae) končí nadpažkem (acromion); kloubní jamka nese hlavici pažní kosti.',
    b: ['p:M186,200 C172,196 152,196 136,193 C129,195 127,202 133,207 C145,207 150,213 150,221 C148,242 151,264 160,292 C169,283 177,262 182,240 C185,224 187,210 186,200 Z',
      'f:M184,214 C170,210 152,205 136,200'] },
  { id: 'humerus', l: 'k', r: 'hk', cz: 'pažní kost', lat: 'humerus',
    info: 'Hlavice je v ramenním kloubu, dole kladka (trochlea) a hlavička (capitulum) tvoří loketní kloub.',
    f: HUMERUS, b: HUMERUS },
  { id: 'radius', l: 'k', r: 'hk', cz: 'vřetenní kost', lat: 'radius',
    info: 'Leží na straně palce. Při pronaci předloktí se otáčí kolem loketní kosti.',
    f: RADIUS, b: RADIUS },
  { id: 'ulna', l: 'k', r: 'hk', cz: 'loketní kost', lat: 'ulna',
    info: 'Leží na straně malíku. Nahoře výběžek okovec (olecranon) – „špička lokte“.',
    f: ULNA, b: ULNA },
  { id: 'ossa_carpi', l: 'k', r: 'hk', cz: 'zápěstní kosti', lat: 'ossa carpi',
    info: '8 kostí ve dvou řadách, např. kost loďkovitá (os scaphoideum), poloměsíčitá (os lunatum), hrášková (os pisiforme), hákovitá (os hamatum).',
    f: CARPI, b: CARPI },
  { id: 'ossa_metacarpi', l: 'k', r: 'hk', cz: 'záprstní kosti', lat: 'ossa metacarpi', alt: ['ossa metacarpalia'],
    info: '5 dlouhých kostí dlaně; číslují se od palce (I) k malíku (V).',
    f: METACARPI, b: METACARPI },
  { id: 'phalanges_manus', l: 'k', r: 'hk', cz: 'články prstů ruky', lat: 'phalanges manus', alt: ['ossa digitorum manus'],
    info: 'Palec má 2 články, ostatní prsty 3 (proximální, střední a distální).',
    f: PHAL_MANUS, b: PHAL_MANUS },

  /* ===== KOSTI – dolní končetina ===== */
  { id: 'os_coxae', l: 'k', r: 'dk', cz: 'pánevní kost', lat: 'os coxae',
    info: 'Vzniká srůstem kosti kyčelní (os ilium), sedací (os ischii) a stydké (os pubis) v jamce kyčelního kloubu (acetabulum).',
    f: ['p:M187,405 C178,392 162,388 150,394 C141,400 139,412 145,427 C149,438 153,452 156,466 C150,474 148,486 152,496 C155,506 162,514 170,520 C176,526 184,528 190,524 C194,520 197,516 198,512 L198,500 C192,496 186,490 182,482 C186,470 188,452 190,436 C190,424 189,414 187,405 Z M171,494 C165,500 167,510 175,513 C182,515 187,509 185,502 C183,496 177,490 171,494 Z'],
    b: ['p:M190,406 C180,394 160,390 150,396 C141,402 139,414 145,428 C150,446 156,470 160,490 C164,508 170,520 178,526 C186,528 192,522 192,514 C188,500 184,488 184,472 C186,450 190,428 190,406 Z',
      'f:M184,420 C176,440 170,460 168,478'] },
  { id: 'femur', l: 'k', r: 'dk', cz: 'stehenní kost', lat: 'femur',
    info: 'Nejdelší a nejsilnější kost těla. Hlavice je v kyčelním kloubu; na velký chocholík (trochanter major) se upínají hýžďové svaly.',
    f: FEMUR, b: FEMUR },
  { id: 'patella', l: 'k', r: 'dk', cz: 'čéška', lat: 'patella',
    info: 'Největší sezamská kost těla, uložená ve šlaše čtyřhlavého svalu stehenního.',
    f: ['e:172,712,9,11'] },
  { id: 'tibia', l: 'k', r: 'dk', cz: 'kost holenní', lat: 'tibia',
    info: 'Hlavní nosná kost bérce na vnitřní straně; dole tvoří vnitřní kotník (malleolus medialis).',
    f: TIBIA, b: TIBIA },
  { id: 'fibula', l: 'k', r: 'dk', cz: 'kost lýtková', lat: 'fibula',
    info: 'Tenká kost na zevní straně bérce; dole tvoří zevní kotník (malleolus lateralis).',
    f: FIBULA, b: FIBULA },
  { id: 'ossa_tarsi', l: 'k', r: 'dk', cz: 'zánártní kosti', lat: 'ossa tarsi',
    info: '7 kostí: hlezenní (talus), patní (calcaneus), loďkovitá (os naviculare), krychlová (os cuboideum) a 3 klínové (ossa cuneiformia).',
    f: TARSI },
  { id: 'calcaneus', l: 'k', r: 'dk', cz: 'patní kost', lat: 'calcaneus',
    info: 'Největší kost nohy, tvoří patu. Upíná se na ni Achillova šlacha.',
    b: ['p:M170,926 C167,944 171,958 181,962 C191,958 194,944 191,926 Z'] },
  { id: 'ossa_metatarsi', l: 'k', r: 'dk', cz: 'nártní kosti', lat: 'ossa metatarsi', alt: ['ossa metatarsalia'],
    info: '5 dlouhých kostí nártu; číslují se od palce (I) k malíku (V).',
    f: METATARSI },
  { id: 'phalanges_pedis', l: 'k', r: 'dk', cz: 'články prstů nohy', lat: 'phalanges pedis', alt: ['ossa digitorum pedis'],
    info: 'Palec má 2 články, ostatní prsty 3.',
    f: PHAL_PEDIS },

  /* ===== SVALY – hlava a krk ===== */
  { id: 'm_frontalis', l: 's', r: 'hlava', cz: 'čelní sval', lat: 'm. frontalis', alt: ['venter frontalis', 'm. occipitofrontalis'],
    info: 'Přední bříško svalu m. occipitofrontalis. Zvedá obočí a vrásní čelo.',
    f: ['p:M200,30 C186,30 172,38 166,50 C164,58 164,64 166,70 C176,66 188,66 200,68 Z',
      'f:M172,46 L174,64 M182,38 L183,64 M191,34 L192,64'] },
  { id: 'm_temporalis', l: 's', r: 'hlava', cz: 'spánkový sval', lat: 'm. temporalis',
    info: 'Ze spánkové jámy na processus coronoideus dolní čelisti. Žvýkací sval – zavírá ústa.',
    f: ['p:M164,48 C156,56 154,70 158,84 L164,80 C162,70 164,60 168,52 Z'] },
  { id: 'm_orbicularis_oculi', l: 's', r: 'hlava', cz: 'kruhový sval oční', lat: 'm. orbicularis oculi',
    info: 'Mimický sval kolem oka; zavírá víčka (mrkání i pevné semknutí).',
    f: ['p:M170,80 a14,11 0 1,0 28,0 a14,11 0 1,0 -28,0 Z M177,80 a7,5 0 1,1 14,0 a7,5 0 1,1 -14,0 Z'] },
  { id: 'm_orbicularis_oris', l: 's', r: 'hlava', cz: 'kruhový sval ústní', lat: 'm. orbicularis oris',
    info: 'Obkružuje ústa; svírá a našpuluje rty.',
    f: ['!p:M186,116 a14,8 0 1,0 28,0 a14,8 0 1,0 -28,0 Z M193,116 a7,2.6 0 1,1 14,0 a7,2.6 0 1,1 -14,0 Z'] },
  { id: 'm_masseter', l: 's', r: 'hlava', cz: 'žvýkací sval', lat: 'm. masseter',
    info: 'Od jařmového oblouku na úhel dolní čelisti; nejsilnější zavírač úst.',
    f: ['p:M166,96 C164,108 166,122 172,130 L180,126 C178,114 176,104 174,96 Z', 'f:M169,100 L175,126'] },
  { id: 'm_sternocleidomastoideus', l: 's', r: 'hlava', cz: 'zdvihač hlavy (kývač)', lat: 'm. sternocleidomastoideus',
    info: 'Od hrudní kosti a klíčku na bradavkový výběžek. Jednostranně otáčí hlavu na opačnou stranu, oboustranně ji předklání.',
    f: ['p:M166,100 C170,98 174,102 176,108 C182,130 190,160 197,184 L188,186 C182,160 172,130 166,100 Z'] },

  /* ===== SVALY – trup ===== */
  { id: 'm_trapezius', l: 's', r: 'trup', cz: 'trapézový sval (kápový)', lat: 'm. trapezius',
    info: 'Od týlní kosti a trnů obratlů C7–Th12 na klíček, nadpažek a hřeben lopatky. Zvedá, přitahuje a otáčí lopatku.',
    f: ['p:M183,150 C178,168 160,178 134,186 L132,192 C150,190 170,186 186,182 Z'],
    b: ['p:M200,108 C194,112 190,124 188,140 C182,160 160,176 132,188 C140,200 156,212 170,226 C182,250 192,290 200,322 Z',
      'f:M190,150 C175,168 156,180 140,188 M196,200 C186,212 176,220 168,226'] },
  { id: 'm_pectoralis_major', l: 's', r: 'trup', cz: 'velký prsní sval', lat: 'm. pectoralis major',
    info: 'Od klíčku, hrudní kosti a žeber na pažní kost (crista tuberculi majoris). Přitahuje paži a rotuje ji dovnitř.',
    f: ['p:M197,192 C180,188 160,190 142,196 C136,210 132,228 132,244 C140,252 150,258 162,264 C176,270 190,268 197,262 Z',
      'f:M192,200 C172,206 152,220 136,236 M194,230 C174,236 154,240 136,242 M192,256 C172,254 152,248 138,244'] },
  { id: 'm_serratus_anterior', l: 's', r: 'trup', cz: 'pilovitý sval přední', lat: 'm. serratus anterior',
    info: 'Zubovitě od 1.–9. žebra na vnitřní okraj lopatky. Tahne lopatku dopředu a umožňuje vzpažení.',
    f: ['p:M138,262 L151,264 L144,272 L155,276 L146,284 L157,290 L148,298 L157,304 C151,312 147,318 146,318 C142,300 140,280 138,262 Z'] },
  { id: 'm_rectus_abdominis', l: 's', r: 'trup', cz: 'přímý sval břišní', lat: 'm. rectus abdominis',
    info: 'Od stydké kosti na chrupavky 5.–7. žebra. Šlašité přepážky tvoří „pekáč buchet“; ohýbá trup.',
    f: ['p:M199,272 L180,272 C178,320 180,400 184,460 C188,490 194,505 199,508 Z',
      'f:M180,310 L199,312 M180,346 L199,348 M181,382 L199,384'] },
  { id: 'm_obliquus_externus', l: 's', r: 'trup', cz: 'zevní šikmý sval břišní', lat: 'm. obliquus externus abdominis', alt: ['m. obliquus externus'],
    info: 'Od 5.–12. žebra šikmo dolů a dopředu do bílé čáry a na pánev. Rotuje a ohýbá trup, stlačuje břicho.',
    f: ['p:M180,280 C170,280 160,300 154,320 C150,345 150,370 152,392 C156,410 162,430 172,452 C178,470 182,480 184,480 C180,440 178,380 178,330 C178,310 180,295 180,280 Z',
      'f:M160,310 L178,340 M154,340 L178,372 M154,372 L178,404'] },
  { id: 'm_latissimus_dorsi', l: 's', r: 'trup', cz: 'široký sval zádový', lat: 'm. latissimus dorsi',
    info: 'Od trnů dolních hrudních a bederních obratlů a hřebene kyčelní kosti na pažní kost. Připažuje, zapažuje a rotuje paži dovnitř (šplh).',
    b: ['p:M198,300 C186,300 170,296 156,290 C146,282 138,272 136,262 C136,290 140,330 146,360 C152,390 166,406 182,410 C190,410 196,404 198,400 Z',
      'f:M190,320 C170,310 152,298 140,276 M192,370 C172,350 154,320 142,290'] },
  { id: 'm_rhomboideus_major', l: 's', r: 'trup', cz: 'velký rombický sval', lat: 'm. rhomboideus major',
    info: 'Od trnů obratlů Th2–Th5 na vnitřní okraj lopatky. Přitahuje lopatku k páteři.',
    b: ['p:M196,204 L185,214 L183,280 L196,298 Z', 'f:M195,220 L184,236 M195,250 L184,264'] },
  { id: 'm_erector_spinae', l: 's', r: 'trup', cz: 'vzpřimovač páteře', lat: 'm. erector spinae',
    info: 'Soubor dlouhých zádových svalů podél páteře (m. iliocostalis, m. longissimus, m. spinalis). Vzpřimuje a záklání trup.',
    b: ['p:M198,332 L187,332 C185,362 185,392 187,422 L198,422 Z', 'f:M192,336 L192,418'] },

  /* ===== SVALY – horní končetina ===== */
  { id: 'm_deltoideus', l: 's', r: 'hk', cz: 'deltový sval', lat: 'm. deltoideus',
    info: 'Od klíčku, nadpažku a hřebene lopatky na drsnatinu pažní kosti (tuberositas deltoidea). Hlavní odtahovač (abduktor) paže.',
    f: DELTOID, b: DELTOID },
  { id: 'm_biceps_brachii', l: 's', r: 'hk', cz: 'dvojhlavý sval pažní', lat: 'm. biceps brachii',
    info: 'Dvě hlavy z lopatky, úpon na drsnatinu vřetenní kosti (tuberositas radii). Ohýbá loket a otáčí předloktí dlaní nahoru (supinace).',
    f: ['p:M128,230 C120,240 112,270 110,300 C108,330 110,355 116,372 C120,362 124,340 126,315 C130,280 132,250 128,230 Z',
      'f:M119,250 C116,290 115,330 117,362'] },
  { id: 'm_brachialis', l: 's', r: 'hk', cz: 'sval pažní', lat: 'm. brachialis',
    info: 'Leží pod bicepsem, od pažní kosti na loketní kost. Nejsilnější ohybač lokte.',
    f: ['p:M104,320 C100,340 100,360 104,376 L112,374 C110,356 108,338 108,320 Z'] },
  { id: 'm_brachioradialis', l: 's', r: 'hk', cz: 'sval vřetenní', lat: 'm. brachioradialis',
    info: 'Od pažní kosti na bodcovitý výběžek vřetenní kosti. Ohýbá loket v poloze „mezi“ (jako při držení hrnku).',
    f: ['p:M98,340 C94,360 92,380 92,400 C92,430 94,460 98,490 L102,490 C102,460 102,430 104,400 C104,380 104,360 104,342 Z'] },
  { id: 'mm_flexores_antebrachii', l: 's', r: 'hk', cz: 'ohybače předloktí', lat: 'mm. flexores antebrachii', alt: ['flexores antebrachii'],
    info: 'Skupina svalů od vnitřního epikondylu pažní kosti (např. m. flexor carpi radialis, m. palmaris longus). Ohýbají zápěstí a prsty.',
    f: ['p:M106,392 C106,420 106,460 108,496 L114,496 C116,460 118,430 120,396 C118,390 110,388 106,392 Z',
      'f:M110,396 L111,494 M115,398 L113,492'] },
  { id: 'm_infraspinatus', l: 's', r: 'hk', cz: 'podhřebenový sval', lat: 'm. infraspinatus',
    info: 'Z lopatky pod jejím hřebenem na velký hrbolek pažní kosti. Zevní rotace paže (rotátorová manžeta).',
    b: ['p:M180,214 C166,212 154,214 148,222 C150,240 154,260 160,284 C168,272 176,250 180,230 Z',
      'f:M176,222 C166,226 156,226 150,226 M174,240 C164,240 156,236 152,232'] },
  { id: 'm_teres_minor', l: 's', r: 'hk', cz: 'malý oblý sval', lat: 'm. teres minor',
    info: 'Od zevního okraje lopatky na velký hrbolek pažní kosti. Zevní rotace paže (rotátorová manžeta).',
    b: ['p:M150,226 C144,231 140,238 138,246 L146,249 C148,241 150,234 153,229 Z'] },
  { id: 'm_teres_major', l: 's', r: 'hk', cz: 'velký oblý sval', lat: 'm. teres major',
    info: 'Od dolního úhlu lopatky na pažní kost. Připažuje a rotuje paži dovnitř.',
    b: ['p:M157,280 C150,268 143,259 137,253 L135,262 C142,270 150,280 156,290 Z'] },
  { id: 'm_triceps_brachii', l: 's', r: 'hk', cz: 'trojhlavý sval pažní', lat: 'm. triceps brachii',
    info: 'Tři hlavy (z lopatky a pažní kosti), úpon na okovec loketní kosti. Jediný natahovač lokte.',
    b: ['p:M130,236 C120,240 108,262 102,290 C98,320 98,350 104,374 C110,376 118,374 122,370 C126,340 130,300 132,262 C132,250 132,242 130,236 Z',
      'f:M116,252 C112,290 110,330 112,368 M106,300 C108,330 110,350 112,368'] },
  { id: 'mm_extensores_antebrachii', l: 's', r: 'hk', cz: 'natahovače předloktí', lat: 'mm. extensores antebrachii', alt: ['extensores antebrachii'],
    info: 'Skupina svalů od zevního epikondylu pažní kosti (např. m. extensor digitorum). Natahují zápěstí a prsty.',
    b: ['p:M94,392 C92,420 92,460 96,494 L112,496 C114,460 116,430 118,394 C110,388 100,388 94,392 Z',
      'f:M100,394 L101,494 M106,393 L106,494 M112,394 L110,494'] },

  /* ===== SVALY – dolní končetina ===== */
  { id: 'm_iliopsoas', l: 's', r: 'dk', cz: 'bedrokyčlostehenní sval', lat: 'm. iliopsoas',
    info: 'Spojení m. psoas major a m. iliacus, úpon na malý chocholík stehenní kosti. Nejsilnější ohybač kyčle.',
    f: ['p:M168,470 C172,486 176,500 180,514 L188,506 C184,494 178,480 172,466 Z'] },
  { id: 'm_tensor_fasciae_latae', l: 's', r: 'dk', cz: 'napínač stehenní povázky', lat: 'm. tensor fasciae latae',
    info: 'Od předního horního trnu kyčelní kosti do kyčelně-holenního pruhu. Napíná povázku, ohýbá a odtahuje kyčel.',
    f: ['p:M146,428 C142,440 140,460 142,480 C146,478 150,470 152,460 C154,448 152,438 146,428 Z'] },
  { id: 'tractus_iliotibialis', l: 's', r: 'dk', cz: 'kyčelně-holenní pruh', lat: 'tractus iliotibialis',
    info: 'Šlašitý pruh – zesílená část stehenní povázky (fascia lata) od kyčelní kosti na zevní kondyl holenní kosti. Stabilizuje koleno a kyčel.',
    f: TRACTUS, b: ['p:M144,500 C144,570 148,640 154,712 L160,712 C154,640 150,570 150,500 Z'] },
  { id: 'm_sartorius', l: 's', r: 'dk', cz: 'krejčovský sval', lat: 'm. sartorius',
    info: 'Nejdelší sval těla; od předního horního trnu kyčelní kosti šikmo na vnitřní stranu holenní kosti (pes anserinus). Ohýbá kyčel i koleno.',
    f: ['p:M150,428 C156,440 162,470 168,510 C174,560 182,640 186,700 C188,712 190,722 190,732 L184,732 C182,720 180,706 178,696 C172,640 164,560 158,510 C154,480 150,452 146,432 Z'] },
  { id: 'm_rectus_femoris', l: 's', r: 'dk', cz: 'přímý sval stehenní', lat: 'm. rectus femoris',
    info: 'Hlava čtyřhlavého svalu stehenního (m. quadriceps femoris); jediná jde přes kyčel – ohýbá kyčel a natahuje koleno.',
    f: ['p:M162,500 C158,540 158,600 162,650 C164,680 168,700 172,704 C176,700 178,680 178,650 C180,600 176,540 170,500 Z',
      'f:M166,510 L172,560 L166,610 L172,660 L168,700'] },
  { id: 'm_vastus_lateralis', l: 's', r: 'dk', cz: 'zevní hlava čtyřhlavého svalu', lat: 'm. vastus lateralis',
    info: 'Největší hlava čtyřhlavého svalu stehenního, na zevní straně stehna. Natahuje koleno.',
    f: ['p:M150,500 C146,540 146,600 150,660 C152,690 156,704 164,710 C162,690 160,660 158,620 C156,580 156,540 158,500 Z'] },
  { id: 'm_vastus_medialis', l: 's', r: 'dk', cz: 'vnitřní hlava čtyřhlavého svalu', lat: 'm. vastus medialis',
    info: 'Kapkovitý sval nad vnitřní stranou čéšky. Natahuje koleno a stabilizuje čéšku.',
    f: ['p:M182,620 C188,640 190,670 190,696 C186,708 180,712 176,706 C178,690 178,660 178,640 Z'] },
  { id: 'm_pectineus', l: 's', r: 'dk', cz: 'hřebenový sval', lat: 'm. pectineus',
    info: 'Od hřebene stydké kosti na stehenní kost. Přitahuje a ohýbá stehno.',
    f: ['p:M190,500 C186,505 182,512 180,520 L188,524 C192,516 196,510 197,506 Z'] },
  { id: 'm_adductor_longus', l: 's', r: 'dk', cz: 'dlouhý přitahovač', lat: 'm. adductor longus',
    info: 'Od stydké kosti na zadní plochu stehenní kosti. Přitahuje stehno.',
    f: ['p:M197,514 C194,540 188,580 182,620 L178,610 C182,580 186,546 190,516 Z'] },
  { id: 'm_gracilis', l: 's', r: 'dk', cz: 'štíhlý sval', lat: 'm. gracilis',
    info: 'Tenký sval na vnitřní straně stehna (pes anserinus). Přitahuje stehno a ohýbá koleno.',
    f: ['p:M198,526 C197,580 194,640 190,700 L186,700 C188,640 191,580 194,526 Z'] },
  { id: 'm_adductor_magnus', l: 's', r: 'dk', cz: 'velký přitahovač', lat: 'm. adductor magnus',
    info: 'Největší přitahovač stehna; od stydké a sedací kosti po celé délce stehenní kosti.',
    b: ['p:M197,528 C194,560 192,590 192,620 L186,600 C186,570 188,546 190,530 Z'] },
  { id: 'm_gluteus_medius', l: 's', r: 'dk', cz: 'střední sval hýžďový', lat: 'm. gluteus medius',
    info: 'Od lopaty kyčelní kosti na velký chocholík. Odtahuje stehno a při chůzi drží pánev v rovině.',
    b: ['p:M190,410 C176,404 156,406 146,418 C142,434 142,450 146,462 C158,452 174,444 190,440 Z'] },
  { id: 'm_gluteus_maximus', l: 's', r: 'dk', cz: 'velký sval hýžďový', lat: 'm. gluteus maximus',
    info: 'Od kosti křížové a kyčelní na stehenní kost a kyčelně-holenní pruh. Natahuje kyčel (vstávání, chůze do schodů).',
    b: ['p:M196,432 C180,432 162,440 150,456 C142,472 142,494 150,512 C162,526 182,530 198,526 Z',
      'f:M192,444 C176,458 162,474 152,494 M196,476 C182,488 168,500 156,510'] },
  { id: 'm_biceps_femoris', l: 's', r: 'dk', cz: 'dvojhlavý sval stehenní', lat: 'm. biceps femoris',
    info: 'Zevní hamstring; od sedacího hrbolu a stehenní kosti na hlavici lýtkové kosti. Ohýbá koleno, natahuje kyčel.',
    b: ['p:M156,528 C152,580 154,640 160,700 L170,706 C170,650 168,590 168,530 Z'] },
  { id: 'm_semitendinosus', l: 's', r: 'dk', cz: 'pološlašitý sval', lat: 'm. semitendinosus',
    info: 'Vnitřní hamstring s dlouhou šlachou (pes anserinus). Ohýbá koleno, natahuje kyčel.',
    b: ['p:M170,530 C172,590 176,650 182,700 L188,700 C186,650 182,590 180,530 Z'] },
  { id: 'm_semimembranosus', l: 's', r: 'dk', cz: 'poloblanitý sval', lat: 'm. semimembranosus',
    info: 'Nejhlouběji uložený vnitřní hamstring, úpon na vnitřní kondyl holenní kosti. Ohýbá koleno, natahuje kyčel.',
    b: ['p:M182,540 C186,590 190,650 192,700 L196,698 C196,650 194,590 192,540 Z'] },
  { id: 'm_tibialis_anterior', l: 's', r: 'dk', cz: 'přední sval holenní', lat: 'm. tibialis anterior',
    info: 'Vedle hrany holenní kosti. Zvedá špičku nohy (dorzální flexe) a vytáčí chodidlo dovnitř.',
    f: ['p:M170,748 C166,780 166,830 170,880 C172,896 176,906 182,912 C182,896 180,880 178,860 C176,820 176,780 176,750 Z'] },
  { id: 'm_fibularis_longus', l: 's', r: 'dk', cz: 'dlouhý sval lýtkový', lat: 'm. fibularis longus', alt: ['m. peroneus longus'],
    info: 'Na zevní straně bérce; šlacha vede za zevním kotníkem pod chodidlo. Vytáčí chodidlo zevně (everze) a podpírá klenbu.',
    f: ['p:M156,750 C152,780 152,830 156,870 L162,870 C160,830 160,790 162,752 Z'] },
  { id: 'm_soleus', l: 's', r: 'dk', cz: 'šikmý sval lýtkový', lat: 'm. soleus',
    info: 'Leží pod dvojhlavým svalem lýtkovým, od holenní a lýtkové kosti. Spolu s ním tvoří trojhlavý sval lýtkový (m. triceps surae); plantární flexe.',
    f: SOLEUS_FRONT, b: ['p:M152,790 C150,830 156,862 168,880 L190,880 C196,860 198,830 196,790 Z'] },
  { id: 'm_gastrocnemius', l: 's', r: 'dk', cz: 'dvojhlavý sval lýtkový', lat: 'm. gastrocnemius',
    info: 'Dvě hlavy z kondylů stehenní kosti, Achillovou šlachou na patní kost. Stoj na špičkách (plantární flexe), pomáhá ohýbat koleno.',
    f: GASTRO_FRONT,
    b: ['p:M154,736 C148,760 148,790 156,820 C162,830 168,834 176,832 C178,810 178,770 176,736 Z',
      'p:M178,736 C178,770 178,810 180,832 C188,834 194,826 196,812 C196,780 194,756 188,736 Z'] },
  { id: 'tendo_calcanei', l: 's', r: 'dk', cz: 'Achillova šlacha', lat: 'tendo calcanei', alt: ['tendo achillis', 'tendo achillei'],
    info: 'Nejsilnější šlacha těla; spojuje trojhlavý sval lýtkový s patní kostí.',
    b: ['p:M172,878 L186,878 L184,925 L176,925 Z'] }
];

/* Neklikací dekorace (očnice, nos, zuby…) – kreslí se nad strukturami. */
const DECOR = {
  k: {
    front: ['d:M174,79 a10,8.5 0 1,0 20,0 a10,8.5 0 1,0 -20,0 Z', '!d:M200,91 L193,104 L207,104 Z',
      '!f:M184,121.5 L216,121.5 M188,118 L188,125 M192,118 L192,125 M196,118 L196,125 M200,118 L200,125 M204,118 L204,125 M208,118 L208,125 M212,118 L212,125'],
    back: []
  },
  s: {
    front: ['d:M178,80 a6,4 0 1,0 12,0 a6,4 0 1,0 -12,0 Z', '!f:M200,84 L196,100 L204,101'],
    back: []
  }
};
/* Neklikací podklad (kreslí se pod strukturami). */
const UNDER = {
  k: { front: ['!b:M200,23 C226,23 242,44 241,72 C241,88 238,100 236,108 L164,108 C162,100 159,88 159,72 C158,44 174,23 200,23 Z'], back: [] },
  s: { front: [], back: [] }
};
