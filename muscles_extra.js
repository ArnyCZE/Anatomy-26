/* Doplňky k muscles.js. */
(function (root) {
  const MU = (typeof module !== 'undefined' && module.exports) ? require('./muscles.js') : root.MUSCLES;
  MU.TABLE.unshift(['extensor_digitorum', /extensor digitorum(?! (longus|brevis))/, 'natahovač prstů', 'm. extensor digitorum', 'hk', 'Natahuje prsty II–V a zápěstí.']);
  if (typeof module !== 'undefined' && module.exports) module.exports = MU;
})(this);
