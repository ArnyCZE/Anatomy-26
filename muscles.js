/* Rozpoznání svalů podle anglického/latinského názvu z modelu (FMA/BodyParts3D, Z-Anatomy)
   → český název, latinský název, oblast, krátké info. Specifičtější vzory dřív. */
(function (root) {
  // [klíč, regex, česky, latinsky, oblast, info]
  const T = [
    // --- hlava: mimické a žvýkací ---
    ['frontalis', /frontalis|occipitofrontalis.*front|frontal belly/, 'čelní sval', 'm. occipitofrontalis (venter frontalis)', 'hlava', 'Zvedá obočí a vrásní čelo.'],
    ['occipitalis', /occipitalis|occipital belly/, 'týlní sval', 'm. occipitofrontalis (venter occipitalis)', 'hlava', 'Napíná kůži temene dozadu.'],
    ['orb_oculi', /orbicularis oculi/, 'kruhový sval oční', 'm. orbicularis oculi', 'hlava', 'Zavírá víčka.'],
    ['orb_oris', /orbicularis oris/, 'kruhový sval ústní', 'm. orbicularis oris', 'hlava', 'Svírá a špulí rty.'],
    ['zyg_maj', /zygomaticus major/, 'velký sval lícní', 'm. zygomaticus major', 'hlava', 'Táhne ústní koutek nahoru a do strany – úsměv.'],
    ['zyg_min', /zygomaticus minor/, 'malý sval lícní', 'm. zygomaticus minor', 'hlava', 'Zvedá horní ret.'],
    ['lev_lab_al', /levator labii superioris alaeque|alaeque nasi/, 'zdvihač horního rtu a nosního křídla', 'm. levator labii superioris alaeque nasi', 'hlava', ''],
    ['lev_lab', /levator labii superioris/, 'zdvihač horního rtu', 'm. levator labii superioris', 'hlava', ''],
    ['lev_ang', /levator anguli oris/, 'zdvihač ústního koutku', 'm. levator anguli oris', 'hlava', ''],
    ['dep_ang', /depressor anguli oris/, 'stlačovač ústního koutku', 'm. depressor anguli oris', 'hlava', ''],
    ['dep_lab', /depressor labii inferioris/, 'stlačovač dolního rtu', 'm. depressor labii inferioris', 'hlava', ''],
    ['mentalis', /mentalis/, 'bradový sval', 'm. mentalis', 'hlava', ''],
    ['buccinator', /buccinator/, 'tvářový sval', 'm. buccinator', 'hlava', 'Tiskne tvář k zubům (foukání, žvýkání).'],
    ['risorius', /risorius/, 'smějový sval', 'm. risorius', 'hlava', ''],
    ['nasalis', /nasalis/, 'nosní sval', 'm. nasalis', 'hlava', ''],
    ['procerus', /procerus/, 'sval kořene nosu', 'm. procerus', 'hlava', ''],
    ['corrugator', /corrugator/, 'svraštovač obočí', 'm. corrugator supercilii', 'hlava', ''],
    ['dep_supercil', /depressor supercilii/, 'stlačovač obočí', 'm. depressor supercilii', 'hlava', ''],
    ['auricularis', /auricular/, 'ušní sval', 'm. auricularis', 'hlava', ''],
    ['lev_palp', /levator palpebrae/, 'zdvihač horního víčka', 'm. levator palpebrae superioris', 'hlava', ''],
    ['rect_oc_sup', /superior rectus|rectus superior/, 'horní přímý sval oka', 'm. rectus superior', 'hlava', ''],
    ['rect_oc_inf', /inferior rectus|rectus inferior/, 'dolní přímý sval oka', 'm. rectus inferior', 'hlava', ''],
    ['rect_oc_med', /medial rectus|rectus medialis/, 'vnitřní přímý sval oka', 'm. rectus medialis', 'hlava', ''],
    ['rect_oc_lat', /lateral rectus|rectus lateralis/, 'zevní přímý sval oka', 'm. rectus lateralis', 'hlava', ''],
    ['obl_oc_sup', /superior oblique|obliquus superior/, 'horní šikmý sval oka', 'm. obliquus superior', 'hlava', ''],
    ['obl_oc_inf', /inferior oblique|obliquus inferior/, 'dolní šikmý sval oka', 'm. obliquus inferior', 'hlava', ''],
    ['masseter', /masseter/, 'žvýkací sval', 'm. masseter', 'hlava', 'Od jařmového oblouku na úhel dolní čelisti; nejsilnější zavírač úst.'],
    ['temporalis', /temporalis|temporal muscle/, 'spánkový sval', 'm. temporalis', 'hlava', 'Ze spánkové jámy na processus coronoideus; zavírá ústa.'],
    ['pteryg_lat', /lateral pterygoid|pterygoideus lateralis/, 'zevní sval křídlový', 'm. pterygoideus lateralis', 'hlava', 'Předsouvá dolní čelist, otevírá ústa.'],
    ['pteryg_med', /medial pterygoid|pterygoideus medialis/, 'vnitřní sval křídlový', 'm. pterygoideus medialis', 'hlava', 'Zavírá ústa, pohyby do stran.'],
    // --- krk ---
    ['platysma', /platysma/, 'podkožní sval krku', 'platysma', 'hlava', ''],
    ['scm', /sternocleidomastoid/, 'zdvihač hlavy (kývač)', 'm. sternocleidomastoideus', 'hlava', 'Jednostranně otáčí hlavu na opačnou stranu, oboustranně ji předklání.'],
    ['scal_ant', /scalenus anterior|anterior scalene/, 'přední sval kloněný', 'm. scalenus anterior', 'hlava', 'Zvedá 1. žebro, uklání krk; mezi ním a středním prochází plexus brachialis.'],
    ['scal_med', /scalenus medius|middle scalene/, 'střední sval kloněný', 'm. scalenus medius', 'hlava', ''],
    ['scal_post', /scalenus posterior|posterior scalene/, 'zadní sval kloněný', 'm. scalenus posterior', 'hlava', ''],
    ['digastric', /digastric/, 'dvojbříškatý sval', 'm. digastricus', 'hlava', 'Nadjazylkový sval, stahuje dolní čelist.'],
    ['mylohyoid', /mylohyoid/, 'čelistně-jazylkový sval', 'm. mylohyoideus', 'hlava', 'Tvoří spodinu dutiny ústní.'],
    ['geniohyoid', /geniohyoid/, 'bradově-jazylkový sval', 'm. geniohyoideus', 'hlava', ''],
    ['stylohyoid', /stylohyoid/, 'bodcovito-jazylkový sval', 'm. stylohyoideus', 'hlava', ''],
    ['sternohyoid', /sternohyoid/, 'hrudně-jazylkový sval', 'm. sternohyoideus', 'hlava', 'Podjazylkový sval, stahuje jazylku.'],
    ['sternothyroid', /sternothyroid/, 'hrudně-štítný sval', 'm. sternothyroideus', 'hlava', ''],
    ['thyrohyoid', /thyrohyoid/, 'štítně-jazylkový sval', 'm. thyrohyoideus', 'hlava', ''],
    ['omohyoid', /omohyoid/, 'lopatkovo-jazylkový sval', 'm. omohyoideus', 'hlava', ''],
    ['longus_colli', /longus colli/, 'dlouhý sval krku', 'm. longus colli', 'hlava', ''],
    ['longus_capitis', /longus capitis/, 'dlouhý sval hlavy', 'm. longus capitis', 'hlava', ''],
    ['splen_cap', /splenius capitis/, 'řemenový sval hlavy', 'm. splenius capitis', 'hlava', 'Záklání a otáčí hlavu.'],
    ['splen_cerv', /splenius cervicis/, 'řemenový sval krku', 'm. splenius cervicis', 'hlava', ''],
    ['semisp_cap', /semispinalis capitis/, 'poloostnatý sval hlavy', 'm. semispinalis capitis', 'hlava', ''],
    ['semisp', /semispinalis/, 'poloostnatý sval', 'm. semispinalis', 'trup', ''],
    ['lev_scap', /levator scapulae/, 'zdvihač lopatky', 'm. levator scapulae', 'hlava', 'Od příčných výběžků C1–C4 na horní úhel lopatky.'],
    ['rect_cap', /rectus capitis/, 'přímý sval hlavy', 'm. rectus capitis', 'hlava', 'Krátké svaly mezi týlní kostí a horními obratli.'],
    ['obl_cap', /obliquus capitis/, 'šikmý sval hlavy', 'm. obliquus capitis', 'hlava', ''],
    // --- trup ---
    ['trapezius', /trapezius/, 'trapézový sval (kápový)', 'm. trapezius', 'trup', 'Od týlní kosti a trnů C7–Th12 na klíček, nadpažek a hřeben lopatky. Zvedá, přitahuje a otáčí lopatku.'],
    ['latissimus', /latissimus/, 'široký sval zádový', 'm. latissimus dorsi', 'trup', 'Od trnů dolních obratlů, kosti křížové a kyčelní na pažní kost. Připažuje, zapažuje, rotuje paži dovnitř.'],
    ['rhomb_maj', /rhomboid major|rhomboideus major/, 'velký rombický sval', 'm. rhomboideus major', 'trup', 'Od trnů Th2–Th5 na vnitřní okraj lopatky; přitahuje lopatku k páteři.'],
    ['rhomb_min', /rhomboid minor|rhomboideus minor/, 'malý rombický sval', 'm. rhomboideus minor', 'trup', ''],
    ['serr_ant', /serratus anterior/, 'přední sval pilovitý', 'm. serratus anterior', 'trup', 'Od 1.–9. žebra na vnitřní okraj lopatky; tahne lopatku dopředu („křídlatá lopatka“ při obrně).'],
    ['serr_ps', /serratus posterior superior/, 'horní zadní sval pilovitý', 'm. serratus posterior superior', 'trup', ''],
    ['serr_pi', /serratus posterior inferior/, 'dolní zadní sval pilovitý', 'm. serratus posterior inferior', 'trup', ''],
    ['iliocostalis', /iliocostalis/, 'kyčlo-žeberní sval', 'm. iliocostalis', 'trup', 'Nejzevnější část vzpřimovače páteře.'],
    ['longissimus', /longissimus/, 'nejdelší sval zádový', 'm. longissimus', 'trup', 'Prostřední část vzpřimovače páteře.'],
    ['spinalis', /spinalis/, 'trnový sval', 'm. spinalis', 'trup', 'Nejvnitřnější část vzpřimovače páteře.'],
    ['erector', /erector spinae/, 'vzpřimovač páteře', 'm. erector spinae', 'trup', ''],
    ['multifidus', /multifid/, 'mnohoklanný sval', 'mm. multifidi', 'trup', ''],
    ['rotatores', /rotator(es)? (brev|long|thor|lumb|cerv)|rotatores/, 'rotátory páteře', 'mm. rotatores', 'trup', ''],
    ['interspin', /interspinal/, 'meziotrnové svaly', 'mm. interspinales', 'trup', ''],
    ['intertrans', /intertransvers/, 'mezipříčné svaly', 'mm. intertransversarii', 'trup', ''],
    ['levat_cost', /levator(es)? costarum/, 'zdvihače žeber', 'mm. levatores costarum', 'trup', ''],
    ['ql', /quadratus lumborum/, 'čtyřhranný sval bederní', 'm. quadratus lumborum', 'trup', ''],
    ['tlf', /thoracolumbar fascia/, 'hrudně-bederní povázka', 'fascia thoracolumbalis', 'trup', ''],
    ['pec_maj', /pectoralis major/, 'velký sval prsní', 'm. pectoralis major', 'trup', 'Od klíčku, hrudní kosti a žeber na pažní kost; přitahuje paži a rotuje ji dovnitř.'],
    ['pec_min', /pectoralis minor/, 'malý sval prsní', 'm. pectoralis minor', 'trup', 'Od 3.–5. žebra na processus coracoideus lopatky.'],
    ['subclavius', /subclavius/, 'podklíčkový sval', 'm. subclavius', 'trup', ''],
    ['ic_ext', /external intercostal|intercostales externi|intercostalis externus/, 'zevní mezižeberní svaly', 'mm. intercostales externi', 'trup', 'Nádechové svaly.'],
    ['ic_int', /internal intercostal|intercostales interni|intercostalis internus/, 'vnitřní mezižeberní svaly', 'mm. intercostales interni', 'trup', 'Výdechové svaly.'],
    ['ic_intim', /innermost intercostal|intercostales intimi/, 'nejvnitřnější mezižeberní svaly', 'mm. intercostales intimi', 'trup', ''],
    ['subcostal', /subcostal/, 'podžeberní svaly', 'mm. subcostales', 'trup', ''],
    ['transv_thor', /transversus thoracis/, 'příčný sval hrudní', 'm. transversus thoracis', 'trup', ''],
    ['diaphragm', /diaphragm/, 'bránice', 'diaphragma', 'trup', 'Hlavní nádechový sval; odděluje hrudní a břišní dutinu.'],
    ['rect_abd', /rectus abdominis/, 'přímý sval břišní', 'm. rectus abdominis', 'trup', 'Od stydké kosti na chrupavky 5.–7. žeber; šlašité přepážky tvoří „pekáč buchet“. Ohýbá trup.'],
    ['obl_ext', /external oblique|obliquus externus/, 'zevní šikmý sval břišní', 'm. obliquus externus abdominis', 'trup', 'Vlákna jdou šikmo dolů a dopředu („ruce v kapsách“). Rotuje a ohýbá trup.'],
    ['obl_int', /internal oblique|obliquus internus/, 'vnitřní šikmý sval břišní', 'm. obliquus internus abdominis', 'trup', 'Vlákna jdou kolmo na zevní šikmý sval.'],
    ['transv_abd', /transversus abdominis|transverse abdominal/, 'příčný sval břišní', 'm. transversus abdominis', 'trup', 'Nejhlubší sval břišní stěny – „přirozený korzet“.'],
    ['pyramidalis', /pyramidalis/, 'jehlancový sval', 'm. pyramidalis', 'trup', ''],
    ['cremaster', /cremaster/, 'sval zdvihač varlete', 'm. cremaster', 'trup', ''],
    ['lev_ani', /levator ani|puborectalis|pubococcygeus|iliococcygeus/, 'zdvihač řitě', 'm. levator ani', 'trup', 'Hlavní sval pánevního dna.'],
    ['coccygeus', /coccygeus|ischiococcygeus/, 'kostrční sval', 'm. coccygeus', 'trup', ''],
    ['sphinct_ani', /sphincter ani/, 'zevní svěrač řitní', 'm. sphincter ani externus', 'trup', ''],
    ['transv_per', /transvers(us|e) perine/, 'příčný sval hrázový', 'm. transversus perinei', 'trup', ''],
    ['bulbospong', /bulbospongios/, 'sval cibulovitě-houbovitý', 'm. bulbospongiosus', 'trup', ''],
    ['ischiocav', /ischiocavernos/, 'sval sedacím-topořivý', 'm. ischiocavernosus', 'trup', ''],
    // --- rameno a paže ---
    ['deltoid', /deltoid/, 'deltový sval', 'm. deltoideus', 'hk', 'Od klíčku, nadpažku a hřebene lopatky na tuberositas deltoidea pažní kosti; hlavní odtahovač paže.'],
    ['supraspin', /supraspinatus/, 'nadhřebenový sval', 'm. supraspinatus', 'hk', 'Rotátorová manžeta; zahajuje odtažení paže.'],
    ['infraspin', /infraspinatus/, 'podhřebenový sval', 'm. infraspinatus', 'hk', 'Rotátorová manžeta; zevní rotace paže.'],
    ['teres_min', /teres minor/, 'malý oblý sval', 'm. teres minor', 'hk', 'Rotátorová manžeta; zevní rotace paže.'],
    ['teres_maj', /teres major/, 'velký oblý sval', 'm. teres major', 'hk', 'Od dolního úhlu lopatky na pažní kost; připažuje, rotuje dovnitř.'],
    ['subscap', /subscapularis/, 'podlopatkový sval', 'm. subscapularis', 'hk', 'Rotátorová manžeta; vnitřní rotace paže.'],
    ['coracobr', /coracobrachialis/, 'zobcovo-pažní sval', 'm. coracobrachialis', 'hk', ''],
    ['biceps_br', /biceps brachii/, 'dvojhlavý sval pažní', 'm. biceps brachii', 'hk', 'Dvě hlavy z lopatky, úpon na tuberositas radii; ohýbá loket a supinuje předloktí.'],
    ['brachialis', /brachialis(?! anticus)/, 'sval pažní', 'm. brachialis', 'hk', 'Pod bicepsem; nejsilnější ohybač lokte.'],
    ['triceps_br', /triceps brachii/, 'trojhlavý sval pažní', 'm. triceps brachii', 'hk', 'Tři hlavy, úpon na okovec (olecranon); natahuje loket.'],
    ['anconeus', /anconeus/, 'loketní sval', 'm. anconeus', 'hk', ''],
    // --- předloktí ---
    ['brachiorad', /brachioradialis/, 'sval vřetenní (pažně-vřetenní)', 'm. brachioradialis', 'hk', 'Ohýbá loket v poloze mezi pronací a supinací.'],
    ['pron_teres', /pronator teres/, 'oblý sval pronační', 'm. pronator teres', 'hk', ''],
    ['pron_quad', /pronator quadratus/, 'čtyřhranný sval pronační', 'm. pronator quadratus', 'hk', ''],
    ['supinator', /supinator/, 'sval supinační', 'm. supinator', 'hk', ''],
    ['fcr', /flexor carpi radialis/, 'vřetenní ohýbač zápěstí', 'm. flexor carpi radialis', 'hk', ''],
    ['fcu', /flexor carpi ulnaris/, 'loketní ohýbač zápěstí', 'm. flexor carpi ulnaris', 'hk', ''],
    ['pl_longus', /palmaris longus/, 'dlouhý sval dlaňový', 'm. palmaris longus', 'hk', 'U části lidí chybí.'],
    ['pl_brevis', /palmaris brevis/, 'krátký sval dlaňový', 'm. palmaris brevis', 'ruka', ''],
    ['fds', /flexor digitorum superficialis/, 'povrchový ohýbač prstů', 'm. flexor digitorum superficialis', 'hk', 'Ohýbá střední články prstů.'],
    ['fdp', /flexor digitorum profundus/, 'hluboký ohýbač prstů', 'm. flexor digitorum profundus', 'hk', 'Ohýbá koncové články prstů.'],
    ['fpl', /flexor pollicis longus/, 'dlouhý ohýbač palce', 'm. flexor pollicis longus', 'hk', ''],
    ['fpb', /flexor pollicis brevis/, 'krátký ohýbač palce', 'm. flexor pollicis brevis', 'ruka', ''],
    ['ecrl', /extensor carpi radialis longus/, 'dlouhý vřetenní natahovač zápěstí', 'm. extensor carpi radialis longus', 'hk', ''],
    ['ecrb', /extensor carpi radialis brevis/, 'krátký vřetenní natahovač zápěstí', 'm. extensor carpi radialis brevis', 'hk', ''],
    ['ecu', /extensor carpi ulnaris/, 'loketní natahovač zápěstí', 'm. extensor carpi ulnaris', 'hk', ''],
    ['edm', /extensor digiti minimi/, 'natahovač malíku', 'm. extensor digiti minimi', 'hk', ''],
    ['ext_ind', /extensor indicis/, 'natahovač ukazováku', 'm. extensor indicis', 'hk', ''],
    ['epl', /extensor pollicis longus/, 'dlouhý natahovač palce', 'm. extensor pollicis longus', 'hk', ''],
    ['epb', /extensor pollicis brevis/, 'krátký natahovač palce', 'm. extensor pollicis brevis', 'hk', ''],
    ['apl', /abductor pollicis longus/, 'dlouhý odtahovač palce', 'm. abductor pollicis longus', 'hk', ''],
    ['apb', /abductor pollicis brevis/, 'krátký odtahovač palce', 'm. abductor pollicis brevis', 'ruka', ''],
    ['add_poll', /adductor pollicis/, 'přitahovač palce', 'm. adductor pollicis', 'ruka', ''],
    ['opp_poll', /opponens pollicis/, 'protistavěč palce', 'm. opponens pollicis', 'ruka', ''],
    ['opp_dm', /opponens digiti minimi/, 'protistavěč malíku', 'm. opponens digiti minimi', 'ruka', ''],
    // --- kyčel a stehno ---
    ['iliacus', /iliacus/, 'kyčelní sval', 'm. iliacus', 'dk', 'Část m. iliopsoas; ohýbá kyčel.'],
    ['psoas_maj', /psoas major/, 'velký sval bederní', 'm. psoas major', 'dk', 'Od bederních obratlů na malý chocholík; s m. iliacus tvoří m. iliopsoas – nejsilnější ohybač kyčle.'],
    ['psoas_min', /psoas minor/, 'malý sval bederní', 'm. psoas minor', 'dk', 'U části lidí chybí.'],
    ['iliopsoas', /iliopsoas/, 'bedrokyčlostehenní sval', 'm. iliopsoas', 'dk', ''],
    ['glut_max', /gluteus maximus/, 'velký sval hýžďový', 'm. gluteus maximus', 'dk', 'Natahuje kyčel (vstávání, chůze do schodů).'],
    ['glut_med', /gluteus medius/, 'střední sval hýžďový', 'm. gluteus medius', 'dk', 'Odtahuje stehno; při chůzi drží pánev v rovině (Trendelenburgův příznak).'],
    ['glut_min', /gluteus minimus/, 'malý sval hýžďový', 'm. gluteus minimus', 'dk', ''],
    ['tfl', /tensor fasciae latae|tensor of fascia lata/, 'napínač stehenní povázky', 'm. tensor fasciae latae', 'dk', ''],
    ['piriformis', /piriformis/, 'hruškovitý sval', 'm. piriformis', 'dk', 'Pod ním vystupuje n. ischiadicus.'],
    ['obt_int', /obturator internus|internal obturator/, 'vnitřní ucpávač', 'm. obturatorius internus', 'dk', ''],
    ['obt_ext', /obturator externus|external obturator/, 'zevní ucpávač', 'm. obturatorius externus', 'dk', ''],
    ['gem_sup', /(superior gemellus|gemellus superior)/, 'horní sval dvojčitý', 'm. gemellus superior', 'dk', ''],
    ['gem_inf', /(inferior gemellus|gemellus inferior)/, 'dolní sval dvojčitý', 'm. gemellus inferior', 'dk', ''],
    ['quad_fem', /quadratus femoris/, 'čtyřhranný sval stehenní', 'm. quadratus femoris', 'dk', ''],
    ['sartorius', /sartorius/, 'krejčovský sval', 'm. sartorius', 'dk', 'Nejdelší sval těla; ohýbá kyčel i koleno.'],
    ['rect_fem', /rectus femoris/, 'přímý sval stehenní', 'm. rectus femoris', 'dk', 'Hlava čtyřhlavého svalu; jediná jde přes kyčel.'],
    ['vast_lat', /vastus lateralis/, 'zevní hlava čtyřhlavého svalu', 'm. vastus lateralis', 'dk', 'Natahuje koleno.'],
    ['vast_med', /vastus medialis/, 'vnitřní hlava čtyřhlavého svalu', 'm. vastus medialis', 'dk', 'Natahuje koleno, stabilizuje čéšku.'],
    ['vast_int', /vastus intermedius/, 'prostřední hlava čtyřhlavého svalu', 'm. vastus intermedius', 'dk', 'Leží pod přímým svalem stehenním.'],
    ['art_genus', /articularis genus/, 'kloubní sval kolenní', 'm. articularis genus', 'dk', ''],
    ['pectineus', /pectineus/, 'hřebenový sval', 'm. pectineus', 'dk', ''],
    ['add_long', /adductor longus/, 'dlouhý přitahovač', 'm. adductor longus', 'dk', ''],
    ['add_brev', /adductor brevis/, 'krátký přitahovač', 'm. adductor brevis', 'dk', ''],
    ['add_mag', /adductor magnus|adductor minimus/, 'velký přitahovač', 'm. adductor magnus', 'dk', ''],
    ['gracilis', /gracilis/, 'štíhlý sval', 'm. gracilis', 'dk', ''],
    ['biceps_fem', /biceps femoris/, 'dvojhlavý sval stehenní', 'm. biceps femoris', 'dk', 'Zevní hamstring; úpon na hlavici lýtkové kosti.'],
    ['semitend', /semitendinosus/, 'pološlašitý sval', 'm. semitendinosus', 'dk', 'Vnitřní hamstring (pes anserinus).'],
    ['semimemb', /semimembranosus/, 'poloblanitý sval', 'm. semimembranosus', 'dk', 'Vnitřní hamstring, hlouběji.'],
    // --- bérec ---
    ['popliteus', /popliteus/, 'zákolenní sval', 'm. popliteus', 'dk', '„Odemyká“ natažené koleno.'],
    ['tib_ant', /tibialis anterior/, 'přední sval holenní', 'm. tibialis anterior', 'dk', 'Zvedá špičku nohy (dorzální flexe), supinuje chodidlo.'],
    ['tib_post', /tibialis posterior/, 'zadní sval holenní', 'm. tibialis posterior', 'dk', ''],
    ['edl', /extensor digitorum longus/, 'dlouhý natahovač prstů', 'm. extensor digitorum longus', 'dk', ''],
    ['ehl', /extensor hallucis longus/, 'dlouhý natahovač palce nohy', 'm. extensor hallucis longus', 'dk', ''],
    ['fib_long', /(fibularis|peroneus) longus/, 'dlouhý sval lýtkový', 'm. fibularis longus', 'dk', 'Vytáčí chodidlo zevně (everze), podpírá klenbu.'],
    ['fib_brev', /(fibularis|peroneus) brevis/, 'krátký sval lýtkový', 'm. fibularis brevis', 'dk', ''],
    ['fib_tert', /(fibularis|peroneus) tertius/, 'třetí sval lýtkový', 'm. fibularis tertius', 'dk', ''],
    ['gastrocn', /gastrocnemius/, 'dvojhlavý sval lýtkový', 'm. gastrocnemius', 'dk', 'S m. soleus tvoří m. triceps surae; stoj na špičkách.'],
    ['soleus', /soleus/, 'šikmý sval lýtkový', 'm. soleus', 'dk', 'Pod dvojhlavým svalem lýtkovým; plantární flexe.'],
    ['plantaris', /plantaris(?! longus)/, 'sval chodidlový', 'm. plantaris', 'dk', 'Drobný sval s dlouhou šlachou.'],
    ['fdl', /flexor digitorum longus/, 'dlouhý ohýbač prstů nohy', 'm. flexor digitorum longus', 'dk', ''],
    ['fhl', /flexor hallucis longus/, 'dlouhý ohýbač palce nohy', 'm. flexor hallucis longus', 'dk', ''],
    ['achilles', /calcaneal tendon|tendo calcane|achilles/, 'Achillova šlacha', 'tendo calcaneus', 'dk', 'Nejsilnější šlacha těla.'],
    // --- noha ---
    ['edb', /extensor digitorum brevis/, 'krátký natahovač prstů nohy', 'm. extensor digitorum brevis', 'noha', ''],
    ['ehb', /extensor hallucis brevis/, 'krátký natahovač palce nohy', 'm. extensor hallucis brevis', 'noha', ''],
    ['abd_hal', /abductor hallucis/, 'odtahovač palce nohy', 'm. abductor hallucis', 'noha', ''],
    ['add_hal', /adductor hallucis/, 'přitahovač palce nohy', 'm. adductor hallucis', 'noha', ''],
    ['fhb', /flexor hallucis brevis/, 'krátký ohýbač palce nohy', 'm. flexor hallucis brevis', 'noha', ''],
    ['fdb', /flexor digitorum brevis/, 'krátký ohýbač prstů nohy', 'm. flexor digitorum brevis', 'noha', ''],
    ['quad_pl', /quadratus plantae|flexor accessorius/, 'čtyřhranný sval chodidlový', 'm. quadratus plantae', 'noha', '']
  ];
  // svaly, které jsou na ruce i na noze – rozliší poloha
  const DUAL = [
    [/abductor digiti minimi/, ['odtahovač malíku', 'm. abductor digiti minimi'], ['odtahovač malíku nohy', 'm. abductor digiti minimi pedis']],
    [/flexor digiti minimi/, ['krátký ohýbač malíku', 'm. flexor digiti minimi brevis'], ['krátký ohýbač malíku nohy', 'm. flexor digiti minimi brevis pedis']],
    [/lumbrical/, ['červovité svaly ruky', 'mm. lumbricales manus'], ['červovité svaly nohy', 'mm. lumbricales pedis']],
    [/dorsal interosse|interossei dorsales|dorsal interosseous/, ['hřbetní mezikostní svaly ruky', 'mm. interossei dorsales manus'], ['hřbetní mezikostní svaly nohy', 'mm. interossei dorsales pedis']],
    [/palmar interosse|interossei palmares/, ['dlaňové mezikostní svaly', 'mm. interossei palmares'], null],
    [/plantar interosse|interossei plantares/, null, ['chodidlové mezikostní svaly', 'mm. interossei plantares']]
  ];

  function norm(name) {
    return String(name || '').toLowerCase()
      .replace(/\(\d+\)/g, ' ')
      .replace(/[_.\-()]+/g, ' ')
      .replace(/\b(left|right|of the|muscle|muscles|musculus|part of|head of)\b/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function classify(name, pos) {
    const n = norm(name);
    pos = pos || {};
    for (const [re, hand, foot] of DUAL) {
      if (!re.test(n)) continue;
      const isFoot = /pedis|foot|toe|plantar/.test(n) ? true : /manus|hand|finger|palmar/.test(n) ? false : !!pos.foot;
      const v = isFoot ? (foot || hand) : (hand || foot);
      return { key: 'm_' + v[1].replace(/\W+/g, '_'), cz: v[0], lat: v[1], r: isFoot ? 'noha' : 'ruka', info: '' };
    }
    for (const [key, re, cz, lat, r, info] of T) {
      if (!re.test(n)) continue;
      let reg = r;
      if (r === 'hk' && pos.hand) reg = 'ruka';
      return { key: 'm_' + key, cz, lat, r: reg, info };
    }
    const raw = String(name || '').replace(/\(\d+\)/g, '').replace(/\b(left|right)\b/ig, '').replace(/\s+/g, ' ').trim();
    let r = 'trup';
    if (pos.frac > 0.84) r = 'hlava';
    else if (pos.foot) r = 'noha';
    else if (pos.hand) r = 'ruka';
    else if (pos.side > 0.11 && pos.frac > 0.5) r = 'hk';
    else if (pos.frac < 0.5) r = 'dk';
    return { key: 'mx_' + n.replace(/\s+/g, '_'), cz: raw, lat: raw, r, info: '', unknown: true };
  }
  const api = { classify, norm, TABLE: T };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MUSCLES = api;
})(this);
