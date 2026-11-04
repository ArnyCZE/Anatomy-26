/* Doplňky k bones.js pro struktury, které nejsou kosti (ploténky, chrupavky, oko, ucho).
   Vkládají se na začátek tabulky, aby měly přednost. */
(function (root) {
  const B = (typeof module !== 'undefined' && module.exports) ? require('./bones.js') : root.BONES;
  const EXTRA = [
    ['disc', /intervertebral dis[ck]/, 'meziobratlová ploténka', 'discus intervertebralis', 'trup', 'Vazivově-chrupavčitá ploténka mezi těly obratlů.'],
    ['nascart', /nasal cartilage|alar cartilage|septal cartilage/, 'nosní chrupavka', 'cartilago nasi', 'hlava', ''],
    ['ear', /external ear|auricle|auricular cartilage/, 'boltec', 'auricula', 'hlava', ''],
    ['eye', /cornea|sclera|eyeball|bulbus oculi/, 'oční koule', 'bulbus oculi', 'hlava', '']
  ];
  EXTRA.reverse().forEach(e => B.TABLE.unshift(e));
  if (typeof module !== 'undefined' && module.exports) module.exports = B;
})(this);
