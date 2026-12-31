// Home page: pointing at a year or a country changes the large numbers.
(function () {
  function all(q, root) { return Array.prototype.slice.call(root.querySelectorAll(q)); }
  var box = document.getElementById('hm-stats'), tiles = {};
  all('[data-stat]', box).forEach(function (el) {
    var num = el.querySelector('.hm-num'), label = el.querySelector('.hm-label');
    tiles[el.dataset.stat] = { num: num, label: label, chart: el.querySelector('.hm-chart'), total: Number(num.textContent), name: label.textContent };
  });
  function put(t, n, text, on) {
    t.num.textContent = Number(n).toLocaleString('en-US'); t.label.textContent = text;
    t.chart.classList.toggle('hm-busy', !!on);
    all('[data-n]', t.chart).forEach(function (x) { x.classList.toggle('on', on ? on(x) : false); });
  }
  function rest() { Object.keys(tiles).forEach(function (k) { put(tiles[k], tiles[k].total, tiles[k].name); }); }
  function showYear(year) {
    [['publications', 'publication'], ['citations', 'citation']].forEach(function (s) {
      var n = Number(tiles[s[0]].chart.querySelector('[data-year="' + year + '"]').dataset.n);
      put(tiles[s[0]], n, s[1] + (n === 1 ? '' : 's') + ' in ' + year, function (x) { return x.dataset.year === year; });
    });
  }
  function showCountry(el) {
    var name = el.dataset.country;
    put(tiles.countries, el.dataset.n, 'joint papers with ' + (/^United/.test(name) ? 'the ' : '') + name, function (x) { return x === el; });
  }
  Object.keys(tiles).forEach(function (k) {
    tiles[k].chart.addEventListener('pointerover', function (e) {
      var x = e.target.closest('[data-n]');
      if (x) { if (x.dataset.year) showYear(x.dataset.year); else showCountry(x); }
    });
    tiles[k].chart.addEventListener('pointerleave', rest);
  });
  rest();
})();
