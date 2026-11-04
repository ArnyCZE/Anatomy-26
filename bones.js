/* Rozpoznání kostí podle jména meshe ve 3D modelu (anglicky nebo latinsky)
   → český název, latinský název (Terminologia Anatomica), oblast, krátké info.
   Pořadí je důležité: specifičtější vzory dřív. */
(function (root) {
  const REG = { hlava: 'Hlava a krk', trup: 'Trup', hk: 'Paže a rameno', ruka: 'Ruka', dk: 'Pánev a noha', noha: 'Chodidlo' };

  // [klíč, regex, česky, latinsky, oblast, info]
  const T = [
    ['malleus', /malleus|hammer/, 'kladívko', 'malleus', 'hlava', 'Sluchová kůstka spojená s bubínkem.'],
    ['incus', /incus|anvil/, 'kovadlinka', 'incus', 'hlava', 'Prostřední sluchová kůstka.'],
    ['stapes', /stapes|stirrup/, 'třmínek', 'stapes', 'hlava', 'Nejmenší kost těla; ploténkou dosedá do oválného okénka.'],
    ['hyoid', /hyoid/, 'jazylka', 'os hyoideum', 'hlava', 'Kost na krku pod dolní čelistí, nekloubí se s žádnou jinou kostí.'],
    ['concha', /concha|turbinate/, 'dolní skořepa nosní', 'concha nasalis inferior', 'hlava', 'Samostatná kost na boční stěně nosní dutiny.'],
    ['frontal', /frontal/, 'čelní kost', 'os frontale', 'hlava', 'Tvoří čelo a horní okraj očnic; uvnitř je čelní dutina.'],
    ['parietal', /parietal/, 'temenní kost', 'os parietale', 'hlava', 'Párová kost klenby lební; obě spojuje šev šípový.'],
    ['temporal', /temporal/, 'spánková kost', 'os temporale', 'hlava', 'Obsahuje sluchové a rovnovážné ústrojí a bradavkový výběžek.'],
    ['occipital', /occipit/, 'týlní kost', 'os occipitale', 'hlava', 'Zadní část a spodina lebky s velkým týlním otvorem.'],
    ['sphenoid', /sphenoid/, 'klínová kost', 'os sphenoidale', 'hlava', 'Kost uprostřed spodiny lební; v tureckém sedle leží hypofýza.'],
    ['ethmoid', /ethmoid/, 'čichová kost', 'os ethmoidale', 'hlava', 'Mezi očnicemi; dírkovanou ploténkou procházejí čichová vlákna.'],
    ['zygomatic', /zygomat|malar/, 'lícní kost', 'os zygomaticum', 'hlava', 'Kost tváře; tvoří část jařmového oblouku.'],
    ['maxilla', /maxill/, 'horní čelist', 'maxilla', 'hlava', 'Nese horní zuby, obsahuje čelistní dutinu.'],
    ['mandible', /mandib|lower jaw/, 'dolní čelist', 'mandibula', 'hlava', 'Jediná pohyblivá kost lebky (čelistní kloub).'],
    ['lacrimal', /lacrimal|lachrymal/, 'slzní kost', 'os lacrimale', 'hlava', 'Nejmenší kost obličeje, v přední vnitřní stěně očnice.'],
    ['palatine', /palatin/, 'patrová kost', 'os palatinum', 'hlava', 'Tvoří zadní část tvrdého patra.'],
    ['vomer', /vomer/, 'radličná kost', 'vomer', 'hlava', 'Tvoří zadní část nosní přepážky.'],
    ['nasal', /nasal/, 'nosní kost', 'os nasale', 'hlava', 'Párová kost hřbetu nosu.'],
    ['tooth', /tooth|teeth|\bdens\b|dentes|molar|incisor|canine|premolar/, 'zub', 'dens', 'hlava', 'Zuby nejsou kosti v pravém slova smyslu.'],
    ['atlas', /\batlas\b|\bc ?1\b|first cervical/, 'nosič (atlas)', 'atlas', 'hlava', '1. krční obratel; nemá tělo, nese lebku.'],
    ['axis', /\baxis\b|\bc ?2\b|second cervical/, 'čepovec (axis)', 'axis', 'hlava', '2. krční obratel se zubem (dens axis), kolem kterého se otáčí atlas.'],
    ['cervical', /cervical|\bc ?[3-7]\b/, 'krční obratel', 'vertebra cervicalis', 'hlava', 'Krční obratle C3–C7 mají v příčných výběžcích otvor pro tepnu.'],
    ['thoracic', /thoracic|thoracica|\bth? ?(1[0-2]|[1-9])\b/, 'hrudní obratel', 'vertebra thoracica', 'trup', '12 obratlů kloubně spojených se žebry.'],
    ['lumbar', /lumbar|lumbalis|\bl ?[1-5]\b/, 'bederní obratel', 'vertebra lumbalis', 'trup', '5 největších obratlů s mohutnými těly.'],
    ['sacrum', /sacr/, 'kost křížová', 'os sacrum', 'trup', 'Srůst 5 křížových obratlů; s pánví tvoří křížokyčelní kloub.'],
    ['coccyx', /cocc/, 'kostrč', 'os coccygis', 'trup', 'Zbytek ocasní páteře – 3 až 5 srostlých obratlů.'],
    ['manubrium', /manubri/, 'rukojeť hrudní kosti', 'manubrium sterni', 'trup', 'Horní část hrudní kosti, kloubí se s klíčky.'],
    ['xiphoid', /xiph/, 'mečovitý výběžek', 'processus xiphoideus', 'trup', 'Dolní, často chrupavčitý konec hrudní kosti.'],
    ['sternum', /stern/, 'hrudní kost', 'sternum', 'trup', 'Rukojeť, tělo a mečovitý výběžek; připojují se k ní žebra.'],
    ['costcart', /costal cartilage|cartilago costalis/, 'žeberní chrupavka', 'cartilago costalis', 'trup', 'Spojuje přední konce žeber s hrudní kostí.'],
    ['rib', /\brib|costa\b|costae/, 'žebro', 'costa', 'trup', '12 párů; 1.–7. pravá, 8.–10. nepravá, 11.–12. volná.'],
    ['clavicle', /clavic|collar/, 'klíční kost', 'clavicula', 'hk', 'Esovitá kost – jediné kostěné spojení paže s trupem.'],
    ['scapula', /scapul|shoulder blade/, 'lopatka', 'scapula', 'hk', 'Plochá kost s hřebenem a nadpažkem (acromion).'],
    ['humerus', /humer/, 'pažní kost', 'humerus', 'hk', 'Hlavice v ramenním kloubu, dole kladka a hlavička pro loket.'],
    ['radius', /\bradius|radial bone/, 'vřetenní kost', 'radius', 'hk', 'Na straně palce; při pronaci se otáčí kolem ulny.'],
    ['ulna', /\bulna/, 'loketní kost', 'ulna', 'hk', 'Na straně malíku; nahoře okovec (olecranon).'],
    ['scaphoid', /scaphoid/, 'kost loďkovitá', 'os scaphoideum', 'ruka', 'Nejčastěji zlomená zápěstní kost (pád na dlaň).'],
    ['lunate', /lunat/, 'kost poloměsíčitá', 'os lunatum', 'ruka', 'Zápěstní kost uprostřed proximální řady.'],
    ['triquetrum', /triquet|triangular/, 'kost trojhranná', 'os triquetrum', 'ruka', 'Zápěstní kost na straně malíku, nese kost hráškovou.'],
    ['pisiform', /pisiform/, 'kost hrášková', 'os pisiforme', 'ruka', 'Sezamská kost ve šlaše m. flexor carpi ulnaris.'],
    ['trapezoid', /trapezoid/, 'kost mnohohranná menší', 'os trapezoideum', 'ruka', 'Distální řada zápěstí, kloubí se s 2. záprstní kostí.'],
    ['trapezium', /trapezium|greater multangular/, 'kost mnohohranná větší', 'os trapezium', 'ruka', 'Kloubí se s palcem (sedlový kloub).'],
    ['capitate', /capitat/, 'kost hlavatá', 'os capitatum', 'ruka', 'Největší zápěstní kost.'],
    ['hamate', /hamat|unciform/, 'kost hákovitá', 'os hamatum', 'ruka', 'Zápěstní kost s háčkem (hamulus).'],
    ['metacarpal', /metacarp/, 'záprstní kost', 'os metacarpi', 'ruka', '5 kostí dlaně, číslují se od palce (I) k malíku (V).'],
    ['hip', /hip bone|coxal|coxae|innominat|pelvic bone|pelvis/, 'pánevní kost', 'os coxae', 'dk', 'Srůst kosti kyčelní, sedací a stydké v jamce kyčelního kloubu.'],
    ['ilium', /ilium|iliac|\bilii\b/, 'kost kyčelní', 'os ilium', 'dk', 'Horní lopatovitá část pánevní kosti.'],
    ['ischium', /ischi/, 'kost sedací', 'os ischii', 'dk', 'Dolní zadní část pánevní kosti se sedacím hrbolem.'],
    ['pubis', /pubi/, 'kost stydká', 'os pubis', 'dk', 'Přední část pánevní kosti; obě spojuje spona stydká.'],
    ['femur', /femur|femoris|thigh/, 'stehenní kost', 'femur', 'dk', 'Nejdelší a nejsilnější kost těla.'],
    ['patella', /patell|knee ?cap/, 'čéška', 'patella', 'dk', 'Největší sezamská kost, ve šlaše čtyřhlavého svalu.'],
    ['tibia', /tibia|shin/, 'kost holenní', 'tibia', 'dk', 'Hlavní nosná kost bérce, dole vnitřní kotník.'],
    ['fibula', /fibul/, 'kost lýtková', 'fibula', 'dk', 'Tenká kost na zevní straně bérce, dole zevní kotník.'],
    ['talus', /talus|astragal/, 'kost hlezenní', 'talus', 'noha', 'Přenáší váhu z bérce na nohu (hlezenní kloub).'],
    ['calcaneus', /calcane|heel/, 'kost patní', 'calcaneus', 'noha', 'Největší kost nohy; upíná se na ni Achillova šlacha.'],
    ['navicular', /navicul/, 'kost loďkovitá (nohy)', 'os naviculare', 'noha', 'Na vnitřní straně nohy mezi hlezenní a klínovými kostmi.'],
    ['cuboid', /cuboid/, 'kost krychlová', 'os cuboideum', 'noha', 'Na zevní straně nohy před patní kostí.'],
    ['cun_med', /cuneiform.*(medial|first|\bi\b|1)|(medial|first).*cuneiform|cuneiforme mediale/, 'kost klínová vnitřní', 'os cuneiforme mediale', 'noha', 'Největší z klínových kostí, kloubí se s palcem.'],
    ['cun_int', /cuneiform.*(intermed|middle|second|\bii\b|2)|(intermed|middle|second).*cuneiform|cuneiforme intermedium/, 'kost klínová střední', 'os cuneiforme intermedium', 'noha', 'Nejmenší klínová kost.'],
    ['cun_lat', /cuneiform.*(lateral|third|\biii\b|3)|(lateral|third).*cuneiform|cuneiforme laterale/, 'kost klínová zevní', 'os cuneiforme laterale', 'noha', 'Klínová kost u kosti krychlové.'],
    ['cuneiform', /cuneiform/, 'kost klínová', 'os cuneiforme', 'noha', 'Tři klínové kosti – vnitřní, střední a zevní.'],
    ['metatarsal', /metatars/, 'nártní kost', 'os metatarsi', 'noha', '5 kostí nártu, číslují se od palce (I) k malíku (V).'],
    ['sesamoid', /sesam/, 'sezamská kost', 'os sesamoideum', 'noha', 'Drobná kost ve šlaše, nejčastěji pod palcem.'],
    ['skull', /skull|cranium|calvaria/, 'lebka', 'cranium', 'hlava', 'Kosti lebky.']
  ];
  const PHAL = { proximal: ['proximální článek', 'phalanx proximalis'], middle: ['střední článek', 'phalanx media'], distal: ['distální článek', 'phalanx distalis'], any: ['článek prstu', 'phalanx'] };

  function norm(name) {
    return String(name || '').toLowerCase()
      .replace(/[_.\-()]+/g, ' ')
      .replace(/\b(left|right|sinister|sinistra|dexter|dextra|sin|dx|lt|rt)\b/g, ' ')
      .replace(/(^|\s)(l|r)(?=\s|$)/g, ' ')
      .replace(/\b0\d\d\b/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  /* pos = { frac: výška 0–1, side: vzdálenost od osy / výška, hand: bool, foot: bool } */
  function classify(name, pos) {
    const n = norm(name);
    pos = pos || {};
    if (/phalan|phalanx|phalang|finger|\btoe|digit|pollex|hallux/.test(n)) {
      const isFoot = /\btoe|foot|pedis|hallux|\bpes\b/.test(n) ? true : /finger|hand|manus|pollex|thumb/.test(n) ? false : !!pos.foot;
      const kind = /proximal/.test(n) ? 'proximal' : /middle|media|intermed/.test(n) ? 'middle' : /distal|ungual/.test(n) ? 'distal' : 'any';
      const [cz, lat] = PHAL[kind];
      return { key: (isFoot ? 'phal_p_' : 'phal_m_') + kind, cz: cz + (isFoot ? ' prstu nohy' : ' prstu ruky'),
        lat: lat + (isFoot ? ' pedis' : ' manus'), r: isFoot ? 'noha' : 'ruka',
        info: isFoot ? 'Palec nohy (hallux) má 2 články, ostatní prsty 3.' : 'Palec ruky (pollex) má 2 články, ostatní prsty 3.' };
    }
    for (const [key, re, cz, lat, r, info] of T) {
      if (!re.test(n)) continue;
      if (key === 'scaphoid' && pos.foot) return pack('navicular');
      return { key, cz, lat, r, info };
    }
    // neznámé jméno – nech původní, oblast odhadni podle polohy
    const raw = String(name || '').replace(/[_.]+/g, ' ').replace(/\s+(l|r|left|right)$/i, '').trim();
    let r = 'trup';
    if (pos.frac > 0.86) r = 'hlava';
    else if (pos.foot) r = 'noha';
    else if (pos.hand) r = 'ruka';
    else if (pos.side > 0.11 && pos.frac > 0.5) r = 'hk';
    else if (pos.frac < 0.5) r = 'dk';
    return { key: 'x_' + n.replace(/\s+/g, '_'), cz: raw, lat: raw, r, info: '', unknown: true };
  }
  function pack(key) { const t = T.find(x => x[0] === key); return { key, cz: t[2], lat: t[3], r: t[4], info: t[5] }; }

  const api = { REG, classify, norm, TABLE: T };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BONES = api;
})(this);
